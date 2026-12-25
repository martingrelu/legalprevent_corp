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
    assert.match(html, /79 €/, page);
    assert.doesNotMatch(html, /Hasta 15 empresas cliente|Up to 15 client compan|Partner 2027 por 199|Partner 2027 at €199|id="fundadores"/i, page);
    assert.match(html, /acceso por solicitud|solicita acceso|access by application|apply for access/i, page);
    assert.doesNotMatch(html, /comprar\?plan=partner|sin límite de empresas cliente|unlimited client companies|150 generaciones|150 generations|Quiero ser Partner Fundador|Become a Founding Partner/i, page);
  }
  for (const page of ["precios/index.html", "partner/index.html", "en/partner/index.html"]) {
    assert.ok(read(page).includes(request), page);
  }
  assert.match(read("index.html"), /href="\/partner\/#modalidades">Ver modalidades Partner/);
  assert.match(read("en/index.html"), /href="\/en\/partner\/#modalidades">See Partner plans/);
});

test("Partner 2027 muestra las tres modalidades aprobadas (79, 199 y 349 € + IVA; 10, 40 y 60 empresas) en ES y EN", () => {
  for (const page of ["partner/index.html", "en/partner/index.html"]) {
    const html = read(page).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    for (const price of ["79", "199", "349"]) assert.match(html, new RegExp(price + " ?€|€" + price), page + " " + price);
    for (const n of ["10", "40", "60"]) assert.match(html, new RegExp("(Hasta|Up to) " + n), page + " " + n);
    const ld = JSON.parse(read(page).match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
    assert.equal(ld.offers.lowPrice, "79");
    assert.equal(ld.offers.highPrice, "349");
    assert.deepEqual(ld.offers.offers.map(o => o.price), ["79", "199", "349"]);
  }
  const precios = read("precios/index.html");
  assert.doesNotMatch(precios, /Hasta 15 empresas cliente|<th scope="col">Partner 2027<\/th>/);
  assert.match(precios, /Inicial 79 €[^]*Profesional 199 €[^]*Gestionado 349 €/);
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
