// Avisos comerciales deterministas: plan completo más barato que los módulos y
// carteras de más de 60 empresas. Incluye las respuestas reales que fallaron en
// producción el 27/12/2026. Sin red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../supabase/functions/sales-agent/index.ts";
import { AVISO_CARTERA_GRANDE, AVISOS_PLAN, ensureCommercialAdvice } from "../supabase/functions/sales-agent/advice.ts";
import { KB } from "../supabase/functions/sales-agent/kb.ts";
import { canaryFor } from "../supabase/functions/sales-agent/state.ts";
import { validateOutput } from "../supabase/functions/sales-agent/validate.ts";
import type { ModelProvider } from "../supabase/functions/sales-agent/providers.ts";

const SECRET = "secreto-de-prueba-de-al-menos-32-caracteres";
const [STARTER, PYME, BUSINESS] = AVISOS_PLAN.map((a) => a.texto);

const REAL_MODULOS_30 = "Para 30 trabajadores y 2 centros, el tramo aplicable es el B. Precios mensuales + IVA: LegalPrevent Base 19,90 €, Registro de jornada 19,90 €, Cumplimiento legal preventivo 39,90 €, Intelligence 24,90 €, Academy 19,90 € y Compliance avanzado 39,90 €. Base es obligatoria y se suman solo los módulos que necesites, en el mismo tramo.";
const REAL_PYME_30 = "La opción que mejor encaja suele ser un plan completo. Pyme cuesta 79 €/mes + IVA. Si preferís ir por módulos, necesitáis LegalPrevent Base del tramo B (19,90 €/mes) + Cumplimiento legal preventivo (39,90 €/mes) + Registro de jornada (19,90 €/mes), todos + IVA.";
const REAL_STARTER_8 = "Con 8 empleados, lo habitual sería Starter. Cuesta 29 €/mes + IVA y ya incluye diagnóstico y registro de jornada. Si además necesitas documentos legales, entonces puede convenirte el configurador modular. En tu tramo, Base cuesta 9,90 €/mes + IVA, Registro de jornada 9,90 €/mes + IVA y Cumplimiento legal preventivo 19,90 €/mes + IVA.";
const REAL_FICHAR_8 = "LegalPrevent Base cuesta 9,90 €/mes + IVA y Registro de jornada 9,90 €/mes + IVA, por separado. Si además quisierais incluir cumplimiento legal preventivo, Starter cuesta 29 €/mes + IVA e incluye también registro de jornada.";
const REAL_75 = "Para 75 empresas, el plan orientativo es Partner Gestionado (349 €/mes + IVA), porque cubre de 41 a 60 empresas cliente no es suficiente; con más de 60 empresas cliente hay que contactar con el equipo para valorar el alcance.";

const plan = (reply: string, actions: any[] = ["link:modulos"]) => ensureCommercialAdvice("¿Qué cuesta?", "precios", reply, actions);

test("plan completo: añade el aviso del tramo a las respuestas reales que lo omitían", () => {
  for (const [reply, aviso, id] of [
    [REAL_MODULOS_30, PYME, "plan:pyme"], [REAL_PYME_30, PYME, "plan:pyme"], [REAL_STARTER_8, STARTER, "plan:starter"],
    ["Base 39,90 €/mes, Cumplimiento 69,90 €/mes y Academy 39,90 €/mes.", BUSINESS, "plan:business"],
    ["Base 9,90 €/mes y Cumplimiento 19,90 €/mes.", STARTER, "plan:starter"],
  ]) {
    const r = plan(reply);
    assert.equal(r.reply, `${reply}\n\n${aviso}`);
    assert.deepEqual(r.actions, ["link:modulos", "link:precios"]);
    assert.equal(r.added, id);
  }
});

test("plan completo: no avisa cuando la opción modular compensa, ya se dice o la lectura es dudosa", () => {
  for (const reply of [
    REAL_FICHAR_8,
    "Base 19,90 €/mes y Cumplimiento legal preventivo 39,90 €/mes.",
    "Base 19,90 €/mes, Registro de jornada 19,90 €/mes e Intelligence 24,90 €/mes.",
    `Pyme cuesta menos: 79 €/mes. ${REAL_MODULOS_30}`,
    `Starter cuesta menos e incluye 5 documentos al mes. ${REAL_STARTER_8}`,
    "Base 9,90 €/mes, Cumplimiento 39,90 €/mes y Academy 19,90 €/mes.",
    "19,90 € de Base, 39,90 € de Cumplimiento y 19,90 € de Academy.",
    "El plan Pyme cuesta 79 €/mes + IVA.",
  ]) assert.deepEqual(plan(reply), { reply, actions: ["link:modulos"], added: null }, reply);
});

test("plan completo: respeta el máximo de tres acciones y no duplica", () => {
  assert.deepEqual(plan(REAL_MODULOS_30, ["link:precios"]).actions, ["link:precios"]);
  const tres = ["link:modulos", "link:diagnostico", "form:demo"];
  assert.deepEqual(plan(REAL_MODULOS_30, tres).actions, tres);
});

test("los avisos son ciertos según los precios y pasan el validador de salida", async () => {
  const p = KB.modular_2027.precios_mes_eur;
  const [base, cumplimiento] = [p["LegalPrevent Base"], p["Cumplimiento legal preventivo"]];
  const otros = [p["Registro de jornada"], p["Intelligence"], p["Academy"], p["Compliance avanzado"]];
  const precio = (id: string) => KB.planes.find((x) => x.id === id)!.precio_mes_eur as number;
  const cents = (n: number) => Math.round(n * 100);
  assert.ok(cents(base[0] + cumplimiento[0]) > cents(precio("starter")));
  for (const [t, id] of [[1, "pyme"], [2, "business"]] as const) {
    const minimo = Math.min(...otros.map((o) => o[t]));
    assert.ok(cents(base[t] + cumplimiento[t] + minimo) > cents(precio(id)), id);
    assert.ok(cents(base[t] + cumplimiento[t]) < cents(precio(id)), id);
    const limite = KB.matriz_2027.limites[id === "pyme" ? "Pyme" : "Business"];
    assert.equal(limite.trabajadores, KB.modular_2027.tramos[t].trabajadores);
    assert.equal(limite.establecimientos, KB.modular_2027.tramos[t].establecimientos);
  }
  assert.match(STARTER, /12 trabajadores.*29 €.*5 documentos/);
  const canary = await canaryFor(SECRET);
  for (const reply of [STARTER, PYME, BUSINESS, AVISO_CARTERA_GRANDE]) {
    assert.deepEqual(validateOutput(JSON.stringify({ reply, intent: "planes", actions: [] }), canary).reasons, []);
  }
});

test("cartera de más de 60 empresas: contacto directo sin nombrar modalidad", () => {
  const partner = (message: string, reply = REAL_75) => ensureCommercialAdvice(message, "partner_gestoria", reply, ["link:partner"]);
  for (const message of ["Llevo 75 empresas en mi despacho", "Tengo 61 clientes", "Gestionamos 1.200 empresas"]) {
    assert.deepEqual(partner(message), { reply: AVISO_CARTERA_GRANDE, actions: ["form:partner", "link:partner"], added: "partner:contacto" });
  }
  assert.doesNotMatch(AVISO_CARTERA_GRANDE, /Inicial|Profesional|Gestionado/);
  for (const message of ["Soy una gestoría con 25 clientes", "Tengo 60 empresas", "Tengo una asesoría", "Tengo 40 empresas y 300 clientes"]) {
    assert.equal(partner(message).reply, REAL_75, message);
  }
  assert.equal(partner("Llevo 75 empresas", "El equipo te atenderá.").added, null, "si ya remite al equipo, no se toca");
  assert.equal(ensureCommercialAdvice("Tengo 75 clientes", "planes", REAL_75, []).added, null, "solo intención Partner");
});

// Integración: el aviso llega al visitante por el canal público.
async function publico(message: string, intent: string, reply: string, state?: string) {
  const env: Record<string, string> = { SUPABASE_URL: "https://p.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "service", SUPABASE_ANON_KEY: "anon", AGENT_STATE_SECRET: SECRET };
  const respuestas: Record<string, unknown> = {
    agent_runtime_config: {
      enabled: true, public_enabled: true, preview_enabled: true, region: "eu", default_model: "gpt-6-luna",
      models: { "gpt-6-luna": { in: 0.1, cached_in: 0.01, out: 0.5, eu: null } },
      max_input_chars: 1000, max_output_tokens: 400, max_history_turns: 8,
    },
    agent_reserve: { status: "reserved", reservation_id: "r-1" }, agent_mark_dispatched: true,
    agent_settle: { status: "settled", cost_eur: 0.00005 }, agent_track_event: { ok: true },
  };
  const fakeFetch = (async (url: string) => new Response(JSON.stringify(respuestas[String(url).split("/rpc/")[1]] ?? {}), { status: 200 })) as typeof fetch;
  const provider: ModelProvider = {
    name: "simulated", moderate: async () => ({ flagged: false }),
    generate: async () => ({ text: JSON.stringify({ reply, intent, actions: [] }), usage: { input: 10, cached: 0, output: 10 }, meta: { model: "gpt-6-luna", refusal: false } }),
  };
  const response = await handleRequest(new Request("https://p.supabase.co/functions/v1/sales-agent", {
    method: "POST", headers: { "Content-Type": "application/json", apikey: "anon", Authorization: "Bearer anon", Origin: "https://legalprevent.com" },
    body: JSON.stringify({ message, state }),
  }), { env: (k: string) => env[k], fetch: fakeFetch, timeoutMs: 500, provider });
  return response.json();
}

test("público: los avisos llegan en la respuesta, que sigue siendo mínima", async () => {
  const a = await publico("¿Cuánto cuestan los módulos para 30 trabajadores?", "precios", REAL_MODULOS_30);
  assert.ok(a.reply.endsWith(`${REAL_MODULOS_30}\n\n${PYME}`));
  assert.deepEqual(a.actions.map((x: { id: string }) => x.id), ["link:precios"]);
  assert.deepEqual(Object.keys(a).sort(), ["actions", "reply", "state"]);
  const repetida = await publico("¿Y con IVA?", "precios", REAL_MODULOS_30, a.state);
  assert.equal(repetida.reply, REAL_MODULOS_30, "el aviso no se repite en la misma conversación");
  const b = await publico("Llevo 75 empresas en mi despacho, ¿qué plan necesito?", "partner_gestoria", REAL_75);
  assert.ok(b.reply.endsWith(AVISO_CARTERA_GRANDE));
  assert.doesNotMatch(b.reply, /Gestionado/);
});
