import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { ATTACHMENT_COUNT, ATTACHMENT_LIMIT, SLUG, attachmentPath, describeAttachment, readAttachment } from "../../seo-engine/blog-attachments.mjs";
import { contentHash, parseSource, publicationPlan } from "../../seo-engine/blog-render.mjs";
import { verifySignedApprovals } from "../../seo-engine/approval-signature.mjs";

export const today = () => new Date().toISOString().slice(0, 10);
const encode = ({ meta, body }) => `---\n${JSON.stringify(meta, null, 2)}\n---\n\n${body.trim()}\n`;
const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

function assertSlug(slug) {
  if (typeof slug !== "string" || slug.length > 120 || !SLUG.test(slug)) throw new Error("Slug inválido.");
}

function writeAtomic(path, data, mode = 0o644) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temp, data, { mode, flag: "wx" });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

export function draftStore(root, directory = git(root, "rev-parse", "--path-format=absolute", "--git-path", "legalprevent-blog-drafts")) {
  const sources = resolve(root, "content/blog");
  const source = (slug) => {
    const path = resolve(sources, `${slug}.md`);
    return existsSync(path) ? parseSource(readFileSync(path, "utf8"), path) : null;
  };
  const draftFile = (slug) => resolve(directory, `${slug}.json`);
  function read(slug) {
    assertSlug(slug);
    if (existsSync(draftFile(slug))) return JSON.parse(readFileSync(draftFile(slug), "utf8"));
    const article = source(slug);
    if (!article) throw new Error("El artículo no existe.");
    const { approval, approved_at, attachments = [], ...meta } = article.meta;
    return {
      meta: { ...meta, review_status: "draft" },
      body: article.body,
      baseHash: contentHash(article.meta, article.body),
      files: attachments.map((attachment) => ({
        ...attachment, data: readAttachment(root, slug, attachment).toString("base64"),
      })),
    };
  }
  function list() {
    const entries = (path, extension) => existsSync(path)
      ? readdirSync(path).filter((name) => name.endsWith(extension)).map((name) => name.slice(0, -extension.length))
      : [];
    return [...new Set([...entries(sources, ".md"), ...entries(directory, ".json")])].sort();
  }
  function save(input) {
    if (typeof input?.body !== "string" || !input.body.trim()) throw new Error("Escribe el cuerpo del artículo.");
    for (const key of ["citations", "sources"]) {
      if (key in (input.meta ?? {}) && !Array.isArray(input.meta[key])) throw new Error(`${key} debe ser una lista.`);
    }
    const slug = input.meta?.slug;
    assertSlug(slug);
    const previous = list().includes(slug) ? read(slug) : null;
    if (previous && input.originalSlug !== slug) throw new Error("Ya existe un artículo con ese slug.");
    if (input.originalSlug && input.originalSlug !== slug) throw new Error("El slug de un artículo existente es fijo.");
    if (previous && input.revision !== (previous.revision ?? null)) throw new Error("El borrador cambió. Vuelve a abrirlo antes de guardar.");
    const { approval, approved_at, approved_by, attachments, fixture, ...fields } = input.meta;
    if (!Array.isArray(input.files) || input.files.length > ATTACHMENT_COUNT) throw new Error("Demasiados adjuntos.");
    const files = input.files.map(({ extension, label, data }) => {
      if (typeof data !== "string" || data.length > Math.ceil(ATTACHMENT_LIMIT / 3) * 4) throw new Error("Adjunto demasiado grande.");
      const bytes = Buffer.from(data, "base64");
      return { ...describeAttachment(extension, label, bytes), data: bytes.toString("base64") };
    });
    if (input.coverIndex !== undefined) {
      delete fields.cover;
      if (input.coverIndex !== null) {
        const image = Number.isInteger(input.coverIndex) && files[input.coverIndex];
        if (!image || image.extension === "pdf") throw new Error("Selecciona una imagen adjunta como portada.");
        fields.cover = image.sha256;
      }
    }
    const date_published = previous?.meta.date_published ?? fields.date_published;
    const draft = {
      meta: { ...fields, date_published, review_status: "draft" },
      body: input.body,
      files,
      baseHash: previous?.baseHash ?? null,
      revision: randomUUID(),
    };
    articleFromDraft(draft);
    writeAtomic(draftFile(slug), JSON.stringify(draft), 0o600);
    return draft;
  }
  function stagedSource(slug, hash) {
    assertSlug(slug);
    const path = resolve(directory, `${slug}.staged`);
    if (hash !== undefined) writeAtomic(path, hash, 0o600);
    return existsSync(path) ? readFileSync(path, "utf8") : null;
  }
  return { list, read, save, source, stagedSource };
}

export function articleFromDraft(draft) {
  const attachments = draft.files.map(({ data, ...attachment }) => attachment);
  const meta = { ...draft.meta, ...(attachments.length ? { attachments } : {}) };
  return parseSource(encode({ meta, body: draft.body }));
}

function branchForReview(root) {
  const branch = git(root, "branch", "--show-current");
  if (!branch || branch === "main") throw new Error("Usa una rama editorial independiente de main.");
  return branch;
}

export function stageForSignature(root, slug, store = draftStore(root)) {
  branchForReview(root);
  const draft = store.read(slug);
  if (!draft.revision) throw new Error("Guarda el borrador en el editor antes de prepararlo.");
  const article = articleFromDraft(draft);
  const source = store.source(slug);
  const previousHash = source ? contentHash(source.meta, source.body) : null;
  article.meta.review_status = "approved";
  article.meta.approved_at = today();
  const encoded = encode(article);
  parseSource(encoded);
  if (previousHash !== draft.baseHash && previousHash !== store.stagedSource(slug)) {
    throw new Error("La fuente del repositorio cambió desde que se abrió el borrador.");
  }
  for (const attachment of draft.files) {
    const file = attachmentPath(slug, attachment);
    const target = resolve(root, file);
    if (existsSync(target)) readAttachment(root, slug, attachment);
    else writeAtomic(target, Buffer.from(attachment.data, "base64"));
  }
  writeAtomic(resolve(root, "content/blog", `${slug}.md`), encoded);
  store.stagedSource(slug, contentHash(article.meta, article.body));
}

export function preparePullRequest(root, slug, fingerprint) {
  branchForReview(root);
  assertSlug(slug);
  const config = JSON.parse(readFileSync(resolve(root, "seo-engine/approvers.json"), "utf8"));
  if (config.mode === "signature") {
    if (!fingerprint) throw new Error("Se necesita el modo de firma y BLOG_APPROVER_FINGERPRINT.");
    const approvals = verifySignedApprovals({ root, identity: config.reviewer_github, pinnedFingerprint: fingerprint });
    if (!approvals.some((approval) => approval.slug === slug)) throw new Error("El artículo no está preparado para la firma.");
    const invalid = approvals.filter((approval) => !approval.ok);
    if (invalid.length) throw new Error(invalid.map((approval) => `${approval.slug}: ${approval.reason}`).join("\n"));
  }
  const plan = publicationPlan(root);
  if (!plan.html.has(`blog/${slug}/index.html`)) throw new Error("Prepara el artículo antes de generar la publicación.");
  for (const [path, content] of [...plan.html, ...plan.metadata]) {
    const target = resolve(root, path);
    if (!existsSync(target) || readFileSync(target, "utf8") !== content) writeAtomic(target, content);
  }
  return [
    `PR: Publicar /blog/${slug}/`,
    config.mode === "signature"
      ? "Aprobación jurídica verificada. HTML, sitemap, lista de Pages y huellas de adjuntos comprobados."
      : "HTML, sitemap, lista de Pages y adjuntos comprobados. La aprobación se registra y verifica en GitHub.",
    "Revisa git status y el diff. Incluye la fuente, los adjuntos y la salida generada.",
    "Abre el PR hacia main después de revisar los archivos. Fusionarlo activa el despliegue.",
  ].join("\n");
}
