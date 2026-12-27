// Garantías deterministas sobre la recomendación comercial. Actúan DESPUÉS de
// validar la salida del modelo, con textos fijos y cifras de la base. Sin red.
import type { Action } from "./actions.ts";
import { KB } from "./kb.ts";

export type Advice = { reply: string; actions: Action[]; added: string | null };

const MODULOS: Array<[keyof typeof KB.modular_2027.precios_mes_eur, string]> = [
  ["LegalPrevent Base", "Base"],
  ["Registro de jornada", "Registro de jornada"],
  ["Cumplimiento legal preventivo", "Cumplimiento(?: legal preventivo)?"],
  ["Intelligence", "Intelligence"],
  ["Academy", "Academy"],
  ["Compliance avanzado", "Compliance avanzado"],
];

const plan = (id: string) => KB.planes.find((p) => p.id === id)!;
const { Starter } = KB.matriz_2027.limites;
const completo = (id: string, tramo: number) => {
  const t = KB.modular_2027.tramos[tramo];
  return `Ten en cuenta que, hasta ${t.trabajadores} trabajadores y ${t.establecimientos} centros, si necesitas Cumplimiento y al menos otro módulo, el plan ${plan(id).nombre} (${plan(id).precio_mes_eur} €/mes + IVA) cuesta menos y los incluye todos.`;
};

// Un aviso por tramo [A, B, C]. Una prueba recalcula que son ciertos.
export const AVISOS_PLAN = [
  { plan: "Starter", texto: `Ten en cuenta que, hasta ${Starter.trabajadores} trabajadores y un centro, el plan Starter (${plan("starter").precio_mes_eur} €/mes + IVA) cuesta menos que Base más Cumplimiento e incluye diagnóstico, expediente, ${Starter.documentos_mes} documentos al mes y registro de jornada. No incluye Academy, evaluación de IA ni informes de implantación, y su Intelligence es de consulta.` },
  { plan: "Pyme", texto: completo("pyme", 1) },
  { plan: "Business", texto: completo("business", 2) },
];

export const AVISO_CARTERA_GRANDE =
  `Con más de ${KB.matriz_2027.limites["Partner Gestionado"].empresas} empresas cliente, el equipo valora contigo el alcance y las condiciones antes de contratar. Puedes dejar tus datos para que te contacten, sin compromiso ni cobro.`;

const conAccion = (actions: Action[], extra: Action): Action[] =>
  actions.includes(extra) || actions.length >= 3 ? actions : [...actions, extra];

// Módulos con precio en la respuesta y tramo al que pertenecen. Si los importes
// no corresponden todos al mismo tramo, la lectura es dudosa y no se avisa.
function modulosConPrecio(reply: string): { tramo: number; nombres: string[] } | null {
  const nombres: string[] = [];
  let tramo = -1;
  for (const [nombre, patron] of MODULOS) {
    const match = reply.match(new RegExp(`\\b${patron}\\b[^\\d€\\n]{0,40}(\\d+(?:,\\d{1,2})?)\\s?€`, "i"));
    if (!match) continue;
    const t = KB.modular_2027.precios_mes_eur[nombre].indexOf(Number(match[1].replace(",", ".")));
    if (t < 0 || (tramo >= 0 && t !== tramo)) return null;
    tramo = t;
    nombres.push(nombre);
  }
  return tramo < 0 ? null : { tramo, nombres };
}

function avisoPlan(reply: string): (typeof AVISOS_PLAN)[number] | null {
  const leido = modulosConPrecio(reply);
  if (!leido || !leido.nombres.includes("Cumplimiento legal preventivo")) return null;
  // En B y C, Base con solo Cumplimiento cuesta menos que el plan completo.
  const otros = leido.nombres.filter((n) => n !== "LegalPrevent Base" && n !== "Cumplimiento legal preventivo");
  if (leido.tramo > 0 && otros.length === 0) return null;
  const aviso = AVISOS_PLAN[leido.tramo];
  const yaLoDice = new RegExp(`${aviso.plan}\\b[^.\\n]{0,80}\\b(?:cuesta|sale|resulta) (?:menos|más (?:barat|económic))`, "i").test(reply)
    && (leido.tramo > 0 || new RegExp(`\\b${Starter.documentos_mes} documentos`, "i").test(reply));
  return yaLoDice ? null : aviso;
}

// Número de empresas que declara el visitante; si da varias cifras, la menor.
function empresasDeclaradas(message: string): number | null {
  const cifras = [...message.matchAll(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)\s+(?:empresas|clientes|pymes|sociedades)\b/gi)]
    .map((m) => Number(m[1].replace(/\./g, "")));
  return cifras.length ? Math.min(...cifras) : null;
}

// `previas`: respuestas anteriores de la conversación, para no repetir el aviso.
export function ensureCommercialAdvice(message: string, intent: string, reply: string, actions: Action[], previas: string[] = []): Advice {
  if (intent === "partner_gestoria") {
    const empresas = empresasDeclaradas(message);
    // Por encima del límite no encaja ninguna modalidad: si el modelo nombra
    // alguna, su texto se sustituye por el de contacto.
    if (empresas !== null && empresas > KB.matriz_2027.limites["Partner Gestionado"].empresas
      && /Partner (?:Inicial|Profesional|Gestionado)/i.test(reply)) {
      return { reply: AVISO_CARTERA_GRANDE, actions: ["form:partner", "link:partner"], added: "partner:contacto" };
    }
    return { reply, actions, added: null };
  }
  const aviso = avisoPlan(reply);
  if (!aviso || previas.some((x) => x.includes(aviso.texto))) return { reply, actions, added: null };
  return { reply: `${reply.trimEnd()}\n\n${aviso.texto}`, actions: conAccion(actions, "link:precios"), added: `plan:${aviso.plan.toLowerCase()}` };
}
