// Plantilla del blog (Fase 1 del motor SEO). Sin dependencias.
// Fuente: content/blog/<slug>.md  →  Salida: blog/<slug>/index.html y blog/index.html
//
// Solo los artículos APROBADOS generan salida pública. Un borrador (draft / in_review)
// no produce ningún HTML en blog/. review_status "approved" solo declara la intención: la aprobación
// real es un registro firmado con la clave del responsable para el SHA-256 del contenido actual
// (seo-engine/approval-signature.mjs, verificado en CI). Modo opcional "pr-review": ver
// seo-engine/verify-approval.mjs. Detalles en docs/blog-approval.md.
//
// Formato de la fuente: un bloque JSON entre dos líneas `---` y, debajo, el cuerpo
// en un subconjunto de Markdown (##, ###, párrafos, listas con "- ", **negrita**,
// *cursiva* y [texto](https://… o /ruta)). Todo el texto se escapa.
//
// Uso:  node seo-engine/blog-render.mjs          escribe blog/
//       node seo-engine/blog-render.mjs --check  falla si blog/ no coincide con la fuente
//       node seo-engine/blog-render.mjs --hash content/blog/<slug>.md   hash de contenido
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { attachmentPath, attachmentType, validateAttachments } from "./blog-attachments.mjs";
import { publicationMetadata } from "./blog-publication.mjs";

export const BASE = "https://legalprevent.com";
export const AUTHOR = "Equipo editorial de LegalPrevent";
export const REVIEWER = { name: "Luis Martín Grecco", title: "Abogado" };
const STATUSES = ["draft", "in_review", "approved"];
const SOURCE_STATUSES = { vigente: "Vigente", proyecto: "Proyecto (no vigente)", derogada: "Derogada" };
// Campos que cambian al aprobar: no forman parte del contenido que revisa el abogado.
const APPROVAL_FIELDS = ["review_status", "approved_at", "approval"];

const escape = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const longDate = (iso) => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

// ---- Fechas -----------------------------------------------------------------------
export const isCalendarDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const todayUtc = () => new Date().toISOString().slice(0, 10);

// ---- Enlaces ----------------------------------------------------------------------
// Devuelve null si el destino es seguro, o el motivo del rechazo.
export function linkProblem(target) {
  if (typeof target !== "string" || !target || /[\s<>"'`\\]/.test(target) || /[\u0000-\u001f\u007f]/.test(target)) {
    return "destino vacío o con caracteres no permitidos";
  }
  if (target.startsWith("/")) {
    if (target.startsWith("//")) return "ruta con doble barra inicial (protocolo relativo)";
    if (/(^|\/)\.\.(\/|$)/.test(target)) return "ruta con '..'";
    if (target === "/en" || target.startsWith("/en/")) return "el blog es solo en español: no se enlaza a /en/";
    return /^\/[A-Za-z0-9\-._~/%?#=&]*$/.test(target) ? null : "ruta con caracteres no permitidos";
  }
  let url;
  try {
    url = new URL(target);
  } catch {
    return "URL no válida";
  }
  if (url.protocol !== "https:") return "solo se admiten enlaces https";
  if (url.username || url.password) return "URL con credenciales";
  if (!url.hostname.includes(".")) return "host no válido";
  return null;
}

const LINK_PATTERN = /\[([^\]]*)\]\(([^)]*)\)/g;

function assertLinks(text, file) {
  for (const [, , target] of text.matchAll(LINK_PATTERN)) {
    const problem = linkProblem(target);
    if (problem) throw new Error(`${file}: enlace rechazado (${target}): ${problem}`);
  }
}

// ---- Contenido y aprobación -------------------------------------------------------
const canonical = (value) =>
  Array.isArray(value)
    ? value.map(canonical)
    : value && typeof value === "object"
      ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]))
      : value;

// Hash del contenido que revisa el abogado: todo salvo los campos que cambian al aprobar.
export function contentHash(meta, body) {
  const reviewed = Object.fromEntries(Object.entries(meta).filter(([key]) => !APPROVAL_FIELDS.includes(key)));
  const text = JSON.stringify({ meta: canonical(reviewed), body: body.replace(/\r\n/g, "\n").trim() });
  return createHash("sha256").update(text).digest("hex");
}

export function parseRaw(text, file = "(fuente)") {
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file}: falta el bloque JSON entre '---'`);
  let meta;
  try {
    meta = JSON.parse(match[1]);
  } catch (error) {
    throw new Error(`${file}: el bloque inicial no es JSON válido (${error.message})`);
  }
  return { meta, body: match[2].trim() };
}

export function parseSource(text, file = "(fuente)", options = {}) {
  const { meta, body } = parseRaw(text, file);
  return { meta: validate(meta, body, { file, ...options }), body };
}

export function validate(meta, body, { file = "(fuente)", today = todayUtc() } = {}) {
  const fail = (message) => {
    throw new Error(`${file}: ${message}`);
  };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug ?? "")) fail("slug inválido (minúsculas, números y guiones)");
  for (const key of ["title", "description"]) {
    if (typeof meta[key] !== "string" || !meta[key].trim()) fail(`falta ${key}`);
  }
  for (const key of ["date_published", "date_modified"]) {
    if (!isCalendarDate(meta[key])) fail(`${key} debe ser una fecha real AAAA-MM-DD`);
    if (meta[key] > today) fail(`${key} no puede ser futura`);
  }
  if (meta.date_modified < meta.date_published) fail("date_modified anterior a date_published");
  if (!STATUSES.includes(meta.review_status)) fail(`review_status debe ser uno de ${STATUSES.join(", ")}`);
  if ("approved_by" in meta) fail("approved_by ya no se admite: la aprobación se acredita con el bloque approval");
  if (meta.review_status === "approved") {
    if (!isCalendarDate(meta.approved_at)) fail("un artículo aprobado necesita approved_at (fecha real AAAA-MM-DD)");
    if (meta.approved_at > today) fail("approved_at no puede ser futura");
    if (meta.approved_at < meta.date_modified) fail("approved_at anterior a date_modified");
    // Modo "signature": la aprobación real son los registros firmados (approval-signature.mjs); este
    // campo solo declara la intención. Modo "pr-review" (opcional): bloque approval {pr, content_sha256}.
    const approval = meta.approval;
    if (approval !== undefined) {
      if (!Number.isInteger(approval.pr) || approval.pr < 1) fail("approval.pr debe ser el número de la PR");
      if ("commit" in approval) fail("approval.commit ya no se usa: la aprobación se liga al SHA de la cabeza de la PR");
      if (!/^[0-9a-f]{64}$/.test(approval.content_sha256 ?? "")) fail("approval.content_sha256 debe ser un SHA-256");
      if (approval.content_sha256 !== contentHash(meta, body)) {
        fail("el contenido cambió después de la aprobación: requiere una nueva revisión");
      }
    }
  } else if ("approval" in meta || "approved_at" in meta) {
    fail("un artículo sin aprobar no puede llevar approval ni approved_at");
  }
  if ("attachments" in meta) validateAttachments(meta.attachments);
  if ("cover" in meta && !coverAttachment(meta)) fail("cover debe identificar una imagen adjunta por su SHA-256");
  assertLinks(body, file);
  for (const source of meta.sources ?? []) {
    if (!source.title) fail("cada fuente necesita title");
    const problem = linkProblem(source.url);
    if (problem || !source.url.startsWith("https://")) fail(`url de fuente rechazada (${source.url}): ${problem ?? "debe ser https"}`);
    if (!(source.status in SOURCE_STATUSES)) fail(`estado de fuente inválido: ${source.status}`);
    if (!isCalendarDate(source.consulted_at) || source.consulted_at > today) {
      fail("cada fuente necesita consulted_at (fecha real, no futura)");
    }
  }
  return meta;
}

const isApproved = ({ meta }) => meta.review_status === "approved";
const isPublishable = (article, includeFixtures) => isApproved(article) && (includeFixtures || article.meta.fixture !== true);

// ---- Render -----------------------------------------------------------------------
function inline(text) {
  return escape(text)
    .replace(LINK_PATTERN, (_, label, target) => {
      const problem = linkProblem(target.replace(/&amp;/g, "&"));
      if (problem) throw new Error(`enlace rechazado (${target}): ${problem}`);
      return `<a href="${target}">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

export function renderBody(markdown) {
  return markdown
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const video = block.match(/^\[([^\]]+)\]\(\/assets\/product\/([a-z0-9-]+\.mp4)\)$/);
      if (video) {
        const src = `../../assets/product/${video[2]}`;
        const label = escape(video[1]);
        return `<video controls playsinline preload="metadata" aria-label="${label}" style="display:block;width:100%;max-height:75vh;margin:1.5rem auto"><source src="${src}" type="video/mp4"><a href="${src}">${label}</a></video>`;
      }
      if (block.startsWith("### ")) return `<h3>${inline(block.slice(4))}</h3>`;
      if (block.startsWith("## ")) return `<h2>${inline(block.slice(3))}</h2>`;
      if (block.split("\n").every((line) => line.startsWith("- "))) {
        return `<ul class="legal-list">\n${block.split("\n").map((l) => `          <li>${inline(l.slice(2))}</li>`).join("\n")}\n        </ul>`;
      }
      return `<p>${inline(block.replace(/\n/g, " "))}</p>`;
    })
    .join("\n        ");
}

const header = (up) => `    <header class="site-header">
      <a class="brand" href="${up}#inicio" aria-label="LEGAL PREVENT inicio">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span></span>
        <span>LEGAL PREVENT</span>
      </a>
      <nav class="site-nav legal-nav" aria-label="Navegación legal">
        <a href="${up}#soluciones">Soluciones</a>
        <a href="${up}#precios">Precios</a>
        <a href="${up}#contacto">Contacto</a>
      </nav>
      <a class="header-cta" href="${up}#contacto">Solicitar demo</a>
    </header>`;

const footer = (up) => `    <footer class="site-footer">
      <a class="brand" href="${up}#inicio" aria-label="LEGAL PREVENT inicio">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span></span>
        <span>LEGAL PREVENT</span>
      </a>
      <nav aria-label="Enlaces de pie de página">
        <a href="${up}#areas">Áreas</a>
        <a href="${up}#sectores">Sectores</a>
        <a href="${up}#precios">Precios</a>
        <a href="${up}#contacto">Contacto</a>
        <a href="${up}aviso-legal/">Aviso Legal</a>
        <a href="${up}politica-privacidad/">Política de Privacidad</a>
        <a href="${up}politica-cookies/">Política de Cookies</a>
        <a href="${up}terminos-condiciones/">Términos y Condiciones</a>
        <a href="${up}documentacion-legal/">Documentación legal</a>
      </nav>
      <p class="copyright">© <span data-year></span> LEGAL PREVENT. Todos los derechos reservados.</p>
    </footer>`;

function coverAttachment(meta) {
  return meta.attachments?.find(({ sha256, extension }) =>
    sha256 === meta.cover && extension !== "pdf");
}

// Sin hreflang, sin selector de idioma y sin language.js: el blog solo existe en español.
function page({ up, title, keywords, description, path, robots, jsonld, main, cover }) {
  const url = BASE + path;
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escape(title)}</title>${keywords ? `\n    <meta name="keywords" content="${escape(keywords)}" />` : ""}
    <meta name="description" content="${escape(description)}" />${robots ? `\n    <meta name="robots" content="${robots}" />` : ""}
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:type" content="${path === "/blog/" ? "website" : "article"}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:site_name" content="LegalPrevent" />
    <meta property="og:locale" content="es_ES" />
    ${cover ? `<meta property="og:image" content="${cover.url}" />
    <meta property="og:image:type" content="${cover.type}" />
    <meta property="og:image:alt" content="${escape(cover.alt)}" />` : `<meta property="og:image" content="${BASE}/assets/og/og-es-v1.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="LegalPrevent: prevención legal y cumplimiento normativo para empresas" />`}
    <meta name="twitter:card" content="summary_large_image" />${cover ? `
    <meta name="twitter:image" content="${cover.url}" />
    <meta name="twitter:image:alt" content="${escape(cover.alt)}" />` : ""}
    <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="stylesheet" href="${up}styles.css" />
    <script type="application/ld+json">${JSON.stringify(jsonld, null, 2)}</script>
  </head>
  <body>
${header(up)}

${main}

${footer(up)}
    <script src="${up}script.js"></script>
  </body>
</html>
`;
}

// `preview: true` permite renderizar un borrador (con noindex) solo para revisarlo en local;
// nunca lo usa renderAll ni la CLI de escritura.
export function renderArticle({ meta, body }, { preview = false } = {}) {
  const approved = meta.review_status === "approved";
  if (!approved && !preview) throw new Error(`${meta.slug}: un artículo sin aprobar no genera HTML público`);
  const path = `/blog/${meta.slug}/`;
  const url = BASE + path;
  const sources = (meta.sources ?? [])
    .map(
      (s) =>
        `          <li><a href="${escape(s.url)}" rel="noopener">${escape(s.title)}</a> — ${SOURCE_STATUSES[s.status]}. Consultada el ${longDate(s.consulted_at)}.</li>`
    )
    .join("\n");
  const selected = coverAttachment(meta);
  const coverPath = selected && `/${attachmentPath(meta.slug, selected)}`;
  const attachments = (meta.attachments ?? []).filter((attachment) => attachment !== selected).map((attachment) => {
    const href = `/${attachmentPath(meta.slug, attachment)}`;
    const label = escape(attachment.label);
    return attachment.extension === "pdf"
      ? `<li><a href="${href}" download>${label} (PDF)</a></li>`
      : `<li><img src="${href}" alt="${label}" loading="lazy" style="max-width:100%;height:auto" /></li>`;
  }).join("\n          ");
  const graph = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: meta.title,
      description: meta.description,
      inLanguage: "es",
      datePublished: meta.date_published,
      dateModified: meta.date_modified,
      mainEntityOfPage: { "@id": url },
      author: { "@type": "Organization", name: AUTHOR, url: BASE + "/" },
      publisher: { "@id": `${BASE}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: meta.title,
      inLanguage: "es",
      mainEntity: { "@id": `${url}#article` },
      ...(approved && {
        lastReviewed: meta.approved_at,
        reviewedBy: { "@type": "Person", name: REVIEWER.name, jobTitle: REVIEWER.title },
      }),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: BASE + "/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: BASE + "/blog/" },
        { "@type": "ListItem", position: 3, name: meta.title, item: url },
      ],
    },
  ];
  const main = `    <main class="legal-page section-shell">
      <nav class="breadcrumb" aria-label="Migas de pan">
        <a href="../../">Inicio</a><span>/</span><a href="../">Blog</a><span>/</span><span>${escape(meta.title)}</span>
      </nav>
      <header class="legal-hero">
        <span class="section-label">Blog</span>
        <h1>${escape(meta.title)}</h1>
        <p>${escape(meta.description)}</p>${selected ? `
        <img src="${coverPath}" alt="${escape(selected.label)}" style="max-width:100%;height:auto" />` : ""}
      </header>

      <section class="legal-card">
        <dl class="legal-data">
          <div><dt>Autoría</dt><dd>${AUTHOR}</dd></div>
          <div><dt>Publicado</dt><dd><time datetime="${meta.date_published}">${longDate(meta.date_published)}</time></dd></div>
          <div><dt>Última actualización</dt><dd><time datetime="${meta.date_modified}">${longDate(meta.date_modified)}</time></dd></div>${
            approved
              ? `\n          <div><dt>Revisión jurídica</dt><dd>${REVIEWER.name}, ${REVIEWER.title.toLowerCase()} (<time datetime="${meta.approved_at}">${longDate(meta.approved_at)}</time>)</dd></div>`
              : `\n          <div><dt>Revisión jurídica</dt><dd>Pendiente de aprobación. No publicar.</dd></div>`
          }
        </dl>
      </section>

      <article class="legal-card">
        ${renderBody(body)}
      </article>${attachments ? `

      <section class="legal-card">
        <h2>Archivos adjuntos</h2>
        <ul class="legal-list">
          ${attachments}
        </ul>
      </section>` : ""}${
        sources
          ? `\n\n      <section class="legal-card">\n        <h2>Fuentes oficiales</h2>\n        <ul class="legal-list">\n${sources}\n        </ul>\n      </section>`
          : ""
      }

      <section class="legal-card">
        <p>Este contenido tiene carácter informativo y no constituye asesoramiento jurídico personalizado.</p>
      </section>
    </main>`;
  return page({
    up: "../../",
    title: meta.seo_title || `${meta.title} | LEGAL PREVENT`,
    keywords: meta.keywords,
    description: meta.description,
    path,
    robots: approved ? "" : "noindex",
    cover: selected && { url: BASE + coverPath, type: attachmentType(selected.extension), alt: selected.label },
    jsonld: { "@context": "https://schema.org", "@graph": graph },
    main,
  });
}

export function renderIndex(articles, { includeFixtures = false } = {}) {
  const published = articles
    .filter((article) => isPublishable(article, includeFixtures))
    .sort((a, b) => b.meta.date_published.localeCompare(a.meta.date_published));
  const items = published.length
    ? published
        .map(
          ({ meta }) => `      <section class="legal-card">
        <h2><a href="${meta.slug}/">${escape(meta.title)}</a></h2>
        <p>${escape(meta.description)}</p>
        <p><time datetime="${meta.date_modified}">Actualizado el ${longDate(meta.date_modified)}</time></p>
      </section>`
        )
        .join("\n\n")
    : `      <section class="legal-card">\n        <p>Próximamente publicaremos artículos de prevención legal y cumplimiento normativo.</p>\n      </section>`;
  const title = "Blog de prevención legal y cumplimiento normativo | LEGAL PREVENT";
  const description = "Artículos del Equipo Jurídico de LegalPrevent sobre prevención legal y cumplimiento normativo para empresas.";
  const main = `    <main class="legal-page section-shell">
      <nav class="breadcrumb" aria-label="Migas de pan">
        <a href="../">Inicio</a><span>/</span><span>Blog</span>
      </nav>
      <header class="legal-hero">
        <span class="section-label">Blog</span>
        <h1>Blog de prevención legal</h1>
        <p>${escape(description)}</p>
      </header>

${items}
    </main>`;
  return page({
    up: "../",
    title,
    description,
    path: "/blog/",
    robots: "",
    jsonld: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          "@id": `${BASE}/blog/`,
          url: `${BASE}/blog/`,
          name: title,
          inLanguage: "es",
          isPartOf: { "@id": `${BASE}/#website` },
        },
      ],
    },
    main,
  });
}

// Salida pública: el índice y SOLO los artículos aprobados. Borradores y fixtures no generan nada;
// sin ningún artículo aprobado no se genera ni el índice (no se publica un blog vacío).
export function renderAll(articles, { includeFixtures = false } = {}) {
  const files = new Map();
  for (const article of articles) {
    if (isPublishable(article, includeFixtures)) files.set(`blog/${article.meta.slug}/index.html`, renderArticle(article));
  }
  if (files.size) files.set("blog/index.html", renderIndex(articles, { includeFixtures }));
  return files;
}

export function loadArticles(dir, options = {}) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => parseSource(readFileSync(resolve(dir, name), "utf8"), name, options));
}

// Compara la salida esperada con blog/ en disco. Incluye ficheros huérfanos: cualquier
// blog/<slug>/index.html que no corresponda a un artículo aprobado es un desfase.
export function checkOutput(root, files) {
  const drift = [];
  for (const [path, html] of files) {
    const target = resolve(root, path);
    if (!existsSync(target) || readFileSync(target, "utf8") !== html) drift.push(`Desfase: ${path}`);
  }
  const blog = resolve(root, "blog");
  if (existsSync(blog)) {
    for (const entry of readdirSync(blog, { withFileTypes: true })) {
      const path = entry.isDirectory() ? `blog/${entry.name}/index.html` : `blog/${entry.name}`;
      if (!files.has(path)) drift.push(`Sobrante (no corresponde a un artículo aprobado): ${path}`);
    }
  }
  return drift;
}

export function publicationPlan(root) {
  const articles = loadArticles(resolve(root, "content/blog"));
  const html = renderAll(articles);
  return { html, metadata: publicationMetadata(root, articles, html, BASE) };
}

export function checkPublication(root) {
  const { html, metadata } = publicationPlan(root);
  return [
    ...checkOutput(root, html),
    ...[...metadata].filter(([path, text]) => readFileSync(resolve(root, path), "utf8") !== text)
      .map(([path]) => `Desfase: ${path}`),
  ];
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const hashIndex = process.argv.indexOf("--hash");
  if (hashIndex !== -1) {
    const { meta, body } = parseRaw(readFileSync(resolve(process.argv[hashIndex + 1]), "utf8"));
    console.log(contentHash(meta, body));
  } else if (process.argv.includes("--check")) {
    const drift = checkPublication(root);
    drift.forEach((line) => console.error(line));
    if (drift.length) process.exitCode = 1;
  } else {
    // La CLI nunca incluye fixtures: solo lee content/blog.
    const files = renderAll(loadArticles(resolve(root, "content/blog")));
    for (const [path, html] of files) {
      const target = resolve(root, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, html);
      console.log(`Escrito: ${path}`);
    }
  }
}
