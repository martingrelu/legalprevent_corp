import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ATTACHMENT_COUNT, ATTACHMENT_LIMIT, attachmentPath, attachmentType, SLUG } from "../../seo-engine/blog-attachments.mjs";
import { renderArticle } from "../../seo-engine/blog-render.mjs";
import { articleFromDraft, draftStore, preparePullRequest, stageForSignature } from "./editor.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const host = "127.0.0.1";
const limit = ATTACHMENT_COUNT * Math.ceil(ATTACHMENT_LIMIT / 3) * 4 + 1024 * 1024;

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new Error("La solicitud supera el tamaño permitido.");
    }
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function editorServer({ repo = root, store = draftStore(repo) } = {}) {
  const staticFiles = new Map([
    ["/", [new URL("./index.html", import.meta.url), "text/html; charset=utf-8"]],
    ["/editor.js", [new URL("./editor.js", import.meta.url), "text/javascript; charset=utf-8"]],
    ["/editor.css", [new URL("./editor.css", import.meta.url), "text/css; charset=utf-8"]],
    ["/styles.css", [resolve(repo, "styles.css"), "text/css; charset=utf-8"]],
  ]);
  const server = createServer(async (request, response) => {
    const send = (status, type, content, headers = {}) => {
      response.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Robots-Tag": "noindex, nofollow",
        "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'self'; form-action 'none'; base-uri 'none'; object-src 'none'",
        ...headers,
      });
      response.end(content);
    };
    const json = (status, payload) => send(status, "application/json", JSON.stringify(payload));
    const authority = `${host}:${server.address().port}`;
    const origin = `http://${authority}`;
    if (request.headers.host !== authority || (request.headers.origin && request.headers.origin !== origin) ||
        request.headers["sec-fetch-site"] === "cross-site") {
      return json(403, { error: "El editor solo admite solicitudes desde su dirección local." });
    }
    try {
      if (!request.url?.startsWith("/") || request.url.startsWith("//")) return json(400, { error: "Ruta inválida." });
      const { pathname, searchParams } = new URL(request.url, origin);
      if (request.method === "GET") {
        if (staticFiles.has(pathname)) {
          const [path, type] = staticFiles.get(pathname);
          return send(200, type, readFileSync(path));
        }
        if (pathname === "/api/articles") return json(200, store.list());
        if (pathname === "/api/draft") return json(200, store.read(searchParams.get("slug")));
        if (pathname === "/preview") {
          const html = renderArticle(articleFromDraft(store.read(searchParams.get("slug"))), { preview: true });
          return send(200, "text/html; charset=utf-8", html, {
            "Content-Security-Policy": "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'self'; sandbox allow-downloads allow-same-origin",
          });
        }
        const slug = pathname.split("/")[3];
        if (pathname.startsWith("/assets/blog/") && SLUG.test(slug ?? "")) {
          const file = store.read(slug).files.find((item) => pathname === `/${attachmentPath(slug, item)}`);
          if (file) return send(200, attachmentType(file.extension), Buffer.from(file.data, "base64"),
            file.extension === "pdf" ? { "Content-Disposition": "attachment" } : {});
        }
      }
      if (request.method === "POST" && pathname === "/api/draft") {
        if (request.headers.origin !== origin || request.headers["content-type"] !== "application/json") {
          return json(403, { error: "Origen o formato no permitido." });
        }
        return json(200, store.save(await readJson(request)));
      }
      return json(404, { error: "Ruta no disponible." });
    } catch (error) {
      return json(400, { error: error.message });
    }
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command = "serve", slug] = process.argv.slice(2);
  try {
    if (command === "serve") {
      const server = editorServer();
      server.listen(0, host, () => console.log(`Editor de LegalPrevent: http://${host}:${server.address().port}`));
    } else if (command === "stage") {
      stageForSignature(root, slug);
      console.log(`Candidato preparado. El responsable jurídico debe ejecutar node seo-engine/approve.mjs ${slug}`);
    } else if (command === "prepare-pr") {
      console.log(preparePullRequest(root, slug, process.env.BLOG_APPROVER_FINGERPRINT));
    } else {
      throw new Error("Comandos: serve, stage <slug>, prepare-pr <slug>");
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
