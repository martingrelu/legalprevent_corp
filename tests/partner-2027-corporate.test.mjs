import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const request = "https://legalprevent.legal/partner#solicitud";
const pages = ["index.html", "precios/index.html", "partner/index.html", "en/index.html", "en/partner/index.html"];
test("Partner 2027 tiene comunicación coherente de acceso por solicitud en ES y EN", () => {
  for (const page of pages) {
    const html = read(page);
    assert.match(html, /Partner 2027/, page);
    assert.match(html, /199 €/, page);
    assert.match(html, /acceso por solicitud|solicita acceso|access by application|apply for access/i, page);
    assert.doesNotMatch(html, /comprar\?plan=partner|sin límite de empresas cliente|unlimited client companies|150 generaciones|150 generations|Quiero ser Partner Fundador|Become a Founding Partner/i, page);
  }
  for (const page of ["precios/index.html", "partner/index.html", "en/partner/index.html"]) {
    assert.ok(read(page).includes(request), page);
  }
  assert.match(read("index.html"), /href="\/partner\/">Conocer Partner 2027/);
  assert.match(read("en/index.html"), /href="\/en\/partner\/">Explore Partner 2027/);
});

test("las rutas, metadatos y acuerdos existentes conservan su independencia", () => {
  const spanish = read("partner/index.html");
  const english = read("en/partner/index.html");
  assert.match(spanish, /rel="canonical" href="https:\/\/legalprevent\.com\/partner\//);
  assert.match(english, /rel="canonical" href="https:\/\/legalprevent\.com\/en\/partner\//);
  assert.match(spanish, /Se respetan las condiciones de los compromisos y suscripciones existentes/);
  assert.match(english, /Existing commitments and subscription terms are respected/);
  assert.doesNotMatch(spanish + english, /fullcroabogados\.es/i);
  assert.match(spanish, /Independencia del programa/);
  assert.match(spanish, /Los datos de las carteras no se utilizan para captar clientes para Fullcro Abogados/);
  assert.match(english, /Programme independence/);
  assert.match(read("index.html"), /Acuerdo de colaboración/);
  assert.match(read("precios/index.html"), /asesoramiento jurídico preventivo a Fullcro Abogados/);
});
