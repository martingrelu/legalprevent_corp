import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { allowedSignersFingerprint, NAMESPACE, signStatement, verifySignedApprovals } from "../seo-engine/approval-signature.mjs";
import { createRecord, prepareApproval } from "../seo-engine/approve.mjs";
import { attachmentPath } from "../seo-engine/blog-attachments.mjs";
import { checkPublication, publicationPlan } from "../seo-engine/blog-render.mjs";
import { draftStore, preparePullRequest, stageForSignature, today } from "../tools/blog-editor/editor.mjs";
import { editorServer } from "../tools/blog-editor/server.mjs";

const repo = fileURLToPath(new URL("..", import.meta.url));
const slug = "articulo-editor";
const published = "obligaciones-legales-pyme-espana-2026";
const identity = "martingrelu";
const article = (patch = {}) => ({
  meta: {
    slug, title: "Artículo para el editor", description: "Descripción para buscadores.",
    date_published: today(), date_modified: today(), ...patch,
  },
  body: "## Una sección\n\nTexto **destacado**. <script>alert(1)</script>",
  files: [
    { extension: "png", label: 'Imagen "principal"', data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==" },
    { extension: "pdf", label: "Guía descargable", data: Buffer.from("%PDF-1.4\n%%EOF").toString("base64") },
  ],
});

function repoFixture(t) {
  const root = mkdtempSync(join(tmpdir(), "lp-editor-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "-b", "editorial/prueba", root]);
  for (const path of [".github/pages-allowlist.txt", "sitemap.xml", "styles.css", "seo-engine/approvers.json"]) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    copyFileSync(join(repo, path), join(root, path));
  }
  return root;
}

function signingKey(root) {
  const key = join(root, ".git", "test-key");
  execFileSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-f", key]);
  const signers = `${identity} namespaces="${NAMESPACE}" ${readFileSync(`${key}.pub`, "utf8")}`;
  writeFileSync(join(root, "seo-engine/allowed_signers"), signers);
  return { key, fingerprint: allowedSignersFingerprint(signers, identity).fingerprint };
}

test("la versión publicada conserva su HTML, sitemap, lista de Pages y firma jurídica", () => {
  const signers = readFileSync(join(repo, "seo-engine/allowed_signers"), "utf8");
  const pinnedFingerprint = allowedSignersFingerprint(signers, identity).fingerprint;
  const results = verifySignedApprovals({ root: repo, identity, pinnedFingerprint });
  assert.equal(results.find((result) => result.slug === published)?.ok, true);
  assert.deepEqual(checkPublication(repo), []);
});

test("el editor solo sirve borradores por loopback y guarda, renderiza y entrega los adjuntos", async (t) => {
  const root = repoFixture(t);
  const store = draftStore(root);
  const server = editorServer({ repo: root, store }).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const post = (body, from = origin) => fetch(`${origin}/api/draft`, {
    method: "POST", headers: { Origin: from, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await fetch(origin)).status, 200);
  assert.equal((await post(article(), "https://otro.example")).status, 403);
  const wrongType = article();
  wrongType.files[0].extension = "pdf";
  assert.equal((await post(wrongType)).status, 400);
  const response = await post(article({ review_status: "approved", approved_at: today() }));
  assert.equal(response.status, 200);
  const saved = await response.json();
  assert.equal(saved.meta.review_status, "draft");
  assert.equal(saved.meta.approved_at, undefined);
  assert.deepEqual(draftStore(root).read(slug), saved);
  assert.equal(existsSync(join(root, ".git/legalprevent-blog-drafts", `${slug}.json`)), true);
  assert.equal(existsSync(join(root, "content/blog", `${slug}.md`)), false);
  assert.equal((await post({ ...saved, originalSlug: slug, revision: "anticuada" })).status, 400);
  assert.equal((await post({ ...saved, originalSlug: slug, meta: { ...saved.meta, slug: "otro-slug" } })).status, 400);
  const preview = await fetch(`${origin}/preview?slug=${slug}`);
  const html = await preview.text();
  assert.match(html, /noindex/);
  assert.match(html, /https:\/\/legalprevent\.com\/blog\/articulo-editor\//);
  assert.match(html, /<strong>destacado<\/strong>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /alt="Imagen &quot;principal&quot;"/);
  assert.match(html, /Guía descargable \(PDF\)/);
  for (const file of saved.files) {
    const asset = await fetch(`${origin}/${attachmentPath(slug, file)}`);
    assert.equal(asset.status, 200);
    assert.deepEqual(Buffer.from(await asset.arrayBuffer()), Buffer.from(file.data, "base64"));
    if (file.extension === "pdf") assert.equal(asset.headers.get("content-disposition"), "attachment");
  }
  assert.equal(publicationPlan(root).html.size, 0);
});

test("preparar un PR exige firma válida y rechaza adjuntos alterados", async (t) => {
  const root = repoFixture(t);
  const { key, fingerprint } = signingKey(root);
  const store = draftStore(root);
  const saved = store.save(article());
  stageForSignature(root, slug, store);
  assert.throws(() => preparePullRequest(root, slug, ""), /FINGERPRINT/);
  assert.throws(() => preparePullRequest(root, slug, fingerprint), /aprobación firmada/);
  const target = join(root, attachmentPath(slug, saved.files[0]));
  const original = readFileSync(target);
  writeFileSync(target, Buffer.concat([original, Buffer.from("bytes sustituidos")]));
  const gate = async () => ({ ok: true, exceptional: [] });
  await assert.rejects(prepareApproval({ root, slug, identity, gate }), /huella/);
  writeFileSync(target, original);
  const { sha256 } = await prepareApproval({ root, slug, identity, gate });
  createRecord({ root, slug, identity, action: "approve", sha256, sign: (statement) => signStatement(statement, key) });
  assert.match(preparePullRequest(root, slug, fingerprint), /PR: Publicar \/blog\/articulo-editor\//);
  assert.deepEqual(checkPublication(root), []);
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/legalprevent\.com\/blog\/articulo-editor\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/legalprevent\.com\/diagnostico\/<\/loc>/);
  assert.match(readFileSync(join(root, ".github/pages-allowlist.txt"), "utf8"), new RegExp(saved.files[0].sha256));
  writeFileSync(target, Buffer.concat([original, Buffer.from("bytes sustituidos")]));
  assert.throws(() => preparePullRequest(root, slug, fingerprint), /huella/);
});
