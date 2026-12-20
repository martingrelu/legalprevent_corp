import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("la colaboración identifica expresamente las dos marcas y las condiciones independientes", () => {
  const section = read("index.html").match(/<section class="lpfc"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  for (const text of [
    "Acuerdo de colaboración",
    "Tecnología para prevenir. Abogados para resolver.",
    "Dos marcas independientes. Soluciones complementarias. Un compromiso compartido con la prevención empresarial.",
    "LegalPrevent y Fullcro Abogados colaboran en la promoción de soluciones complementarias. Sus respectivos servicios se contratan y facturan de forma independiente.",
    "Contratar los servicios de una parte no implica contratar los de la otra.",
    "Las suscripciones de LegalPrevent no incluyen asesoramiento jurídico individualizado.",
  ]) {
    assert.ok(section.includes(text), text);
  }
  assert.match(section, /alt="LegalPrevent"/);
  assert.match(section, /alt="Fullcro Abogados"/);
  assert.match(section, /href="\/diagnostico\/"/);
  assert.match(section, /href="https:\/\/fullcroabogados\.es\/primera-consulta\.html\?origen=web-contacto"/);
});

test("el acceso a la consulta independiente es coherente en las tres páginas comerciales", () => {
  const pages = ["index.html", "precios/index.html", "cumplimiento-laboral-pymes/index.html"];
  for (const page of pages) {
    const html = read(page);
    assert.match(html, /https:\/\/fullcroabogados\.es\/primera-consulta\.html\?origen=web-contacto/, page);
    assert.doesNotMatch(html, /https:\/\/fullcroabogados\.es\/asesoramiento-juridico-preventivo\//, page);
  }
  assert.doesNotMatch(read("partner/index.html"), /lpfc|fullcroabogados\.es/i);
  assert.doesNotMatch(read("en/partner/index.html"), /lpfc|fullcroabogados\.es/i);
});

test("los recursos visuales de la colaboración están en la lista pública de Pages", () => {
  const allowlist = read(".github/pages-allowlist.txt").split("\n");
  for (const path of ["colaboracion.css", "assets/colaboracion/fullcro.png"]) {
    assert.ok(allowlist.includes(path), path);
    assert.ok(existsSync(new URL("../" + path, import.meta.url)), path);
  }
  assert.match(read("index.html"), /href="\/colaboracion\.css"/);
});
