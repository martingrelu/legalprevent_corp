import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const pages = [
  "index.html",
  "plataforma/index.html",
  "precios/index.html",
  "contacto/index.html",
  "cumplimiento-laboral-pymes/index.html",
  "sectores/index.html",
  "sectores/comercio/index.html",
  "sectores/hosteleria/index.html",
  "sectores/servicios-profesionales/index.html",
  "sectores/industria/index.html",
  "sectores/logistica/index.html",
  "sectores/asesorias/index.html",
  "necesidades/documentacion-laboral/index.html",
  "necesidades/protocolos-de-acoso/index.html"
];

test("V2.2 publica solo las rutas comerciales aprobables, sin las pantallas internas", () => {
  const allowlist = read(".github/pages-allowlist.txt").split("\n");
  for (const page of pages) assert.ok(allowlist.includes(page), page);
  assert.ok(!allowlist.some((path) => /(?:^|\/)comparar\/|registro-de-jornada\//.test(path)));
  assert.equal(existsSync(new URL("../comparar/", import.meta.url)), false);
  assert.equal(existsSync(new URL("../registro-de-jornada/", import.meta.url)), false);
});

test("todas las páginas V2.2 tienen un H1, canonical propio y no heredan noindex", () => {
  for (const page of pages) {
    const html = read(page);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, page);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1, page);
    assert.doesNotMatch(html, /<meta\s+name="robots"[^>]*noindex/i, page);
    assert.match(html, /href="\/diagnostico\//, page);
    assert.match(html, /href="https:\/\/legalprevent\.legal\/login"/, page);
  }
});

test("el diagnóstico real y el blog real permanecen intactos", () => {
  assert.doesNotMatch(read("diagnostico/index.html"), /v22\.css|SIMULADOR INTERACTIVO/);
  assert.match(read("diagnostico/index.html"), /21 preguntas/);
  assert.match(read("diagnostico-tiendas/index.html"), /Autodiagnóstico/);
  assert.match(read("blog/inspeccion-de-trabajo-pymes/index.html"), /"@type": "Article"/);
  assert.match(read("blog/index.html"), /omnibus-iv-simplificacion-cumplimiento-empresarial/);
});

test("precios conserva planes y distingue contratación directa y acceso por solicitud", () => {
  const html = read("precios/index.html");
  for (const [plan, price] of [["starter", "29 €"], ["pyme", "79 €"], ["business", "149 €"], ["partner", "199 €"]]) {
    assert.match(html, new RegExp('id="' + plan + '"'));
    assert.match(html, new RegExp(">" + price.replace(" ", "\\s*") + "<"));
    if (plan !== "partner") assert.match(html, new RegExp("https://legalprevent\\.legal/comprar\\?plan=" + plan));
  }
  assert.match(html, /id="enterprise"/);
  assert.match(html, /Partner 2027/);
  assert.match(html, /https:\/\/legalprevent\.legal\/partner#solicitud/);
  assert.doesNotMatch(html, /comprar\?plan=partner|Sin límite de empresas cliente/);
  assert.match(html, /Solo mensual/);
});

test("el radar es local, accesible y no recopila respuestas", () => {
  const html = read("index.html");
  const script = read("v22.js");
  for (const score of [48, 76, 92]) assert.match(html, new RegExp('data-score="' + score + '"'));
  assert.match(html, /Datos ficticios/);
  assert.match(script, /aria-pressed/);
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|localStorage|sessionStorage/);
});

test("la frase del CTA refleja que el diagnóstico real solicita datos", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /Sin registro|Sin datos personales/);
  assert.match(html, /datos de empresa y de contacto para preparar el informe/);
  assert.match(html, /comunicaciones comerciales son opcionales/);
});

test("se preservan las ocho anclas históricas y los accesos a precios y contacto", () => {
  for (const file of ["index.html", "en/index.html"]) {
    const html = read(file);
    for (const id of ["inicio", "plataforma", "intelligence", "para-quien", "soluciones", "areas", "diagnostico", "sectores", "precios", "contacto"]) {
      assert.equal([...html.matchAll(new RegExp(`\\bid="${id}"`, "g"))].length, 1, `${file}#${id}`);
    }
  }
});

test("privacidad obligatoria y comunicaciones comerciales opcionales sin selección inicial", () => {
  for (const file of ["diagnostico/index.html", "en/diagnostico/index.html", "en/index.html", "contacto/index.html"]) {
    const html = read(file);
    const optIns = html.match(/<input\b[^>]*\bname="commercial"[^>]*>/g);
    assert.ok(optIns?.length, file);
    for (const optIn of optIns) {
      assert.match(optIn, /\btype="checkbox"/);
      assert.doesNotMatch(optIn, /\b(?:required|checked)\b/, file);
    }
    assert.match(html, /<input\b[^>]*\bname="privacy"[^>]*\brequired\b/, file);
  }
});
