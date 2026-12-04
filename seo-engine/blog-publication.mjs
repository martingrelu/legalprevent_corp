import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { attachmentPath, readAttachment } from "./blog-attachments.mjs";

const allowlistPath = ".github/pages-allowlist.txt";
const sitemapPath = "sitemap.xml";
const allowlistHeading = "# Blog: primer artículo (aprobado y firmado) y su índice";

function replaceEntries(text, matches, entries, marker, before = false) {
  const lines = text.split("\n");
  const first = lines.findIndex(matches);
  if (first === -1 && !lines.includes(marker)) throw new Error(`Falta el marcador ${marker}`);
  const at = first === -1 ? lines.indexOf(marker) + (before ? 0 : 1) : first;
  return [...lines.slice(0, at), ...entries, ...lines.slice(at).filter((line) => !matches(line))].join("\n");
}

export function publicationMetadata(root, articles, html, base) {
  const assets = [];
  for (const { meta } of articles) {
    if (!html.has(`blog/${meta.slug}/index.html`)) continue;
    for (const attachment of meta.attachments ?? []) {
      readAttachment(root, meta.slug, attachment);
      assets.push(attachmentPath(meta.slug, attachment));
    }
  }
  const pages = [...html.keys()].sort();
  const allowlist = readFileSync(resolve(root, allowlistPath), "utf8");
  const sitemap = readFileSync(resolve(root, sitemapPath), "utf8");
  const sitemapEntries = pages.map((path) => `  <url><loc>${base}/${path.replace(/index\.html$/, "")}</loc></url>`);
  return new Map([
    [allowlistPath, replaceEntries(allowlist, (line) => /^(?:blog\/|assets\/blog\/)/.test(line.trim()), [...pages, ...assets.sort()], allowlistHeading)],
    [sitemapPath, replaceEntries(sitemap, (line) => line.includes(`<loc>${base}/blog/`), sitemapEntries, "</urlset>", true)],
  ]);
}
