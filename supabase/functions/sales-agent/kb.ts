// Base de conocimiento comercial del agente (fuente controlada por
// LegalPrevent). Cada dato lleva su estado:
//   "confirmado"  → el agente puede usarlo;
//   "provisional" → decidido internamente pero NO publicable todavía: no se
//                   envía al modelo y el validador rechaza sus cifras;
//   "pendiente"   → sin definir: el agente responde que no dispone de ese dato y
//                   ofrece contacto humano.
// Cambios solo por PR. Una prueba compara los precios confirmados con los de la
// web (index.html y partner/index.html).
// Auditoría y decisiones: docs/pr2/AUDITORIA-COMERCIAL.md (30/09/2026).

export type Estado = "confirmado" | "provisional" | "pendiente";

export const KB = {
  version: "matrix-2027.2",
  idioma: "es",
  empresa: {
    nombre: "LegalPrevent",
    que_es:
      "Plataforma tecnológica (SaaS B2B) de apoyo al cumplimiento normativo y la gestión preventiva de riesgos legales para empresas y profesionales: diagnóstico, generación documental automatizada, alertas, seguimiento y evidencias.",
    que_no_es:
      "No es un despacho de abogados ni presta asesoramiento jurídico individualizado. Los resultados de la plataforma son orientativos y deben revisarse antes de implantarse.",
    validacion_juridica:
      "El asesoramiento jurídico individualizado se contrata de forma independiente con el profesional que elija el cliente, incluido Fullcro Abogados. No está incluido en la suscripción tecnológica ni es obligatorio. No hay acceso de Fullcro a las carteras ni comisiones por derivación jurídica.",
  },
  planes: [
    { id: "starter", nombre: "Starter", estado: "confirmado" as Estado, precio_mes_eur: 29,
      descripcion: "Para empresas pequeñas que quieren ordenar obligaciones esenciales.",
      url_contratar: "https://legalprevent.legal/comprar?plan=starter" },
    { id: "pyme", nombre: "Pyme", estado: "confirmado" as Estado, precio_mes_eur: 79,
      descripcion: "Diagnóstico, documentación y alertas para equipos en crecimiento.",
      url_contratar: "https://legalprevent.legal/comprar?plan=pyme" },
    { id: "business", nombre: "Business", estado: "confirmado" as Estado, precio_mes_eur: 149,
      descripcion: "Mayor cobertura, seguimiento continuo y soporte prioritario.",
      url_contratar: "https://legalprevent.legal/comprar?plan=business" },
    // Partner 2027 tiene tres modalidades (ver partner_modalidades): precio_mes_eur es el «desde».
    { id: "partner", nombre: "Partner 2027", estado: "confirmado" as Estado, precio_mes_eur: 79,
      descripcion: "Para gestorías, asesorías y despachos profesionales que gestionan el cumplimiento de su cartera de empresas cliente desde un único entorno. Tres modalidades desde 79 €/mes. Acceso por solicitud y aprobación, tras una breve valoración.",
      url_info: "https://legalprevent.com/partner/" },
    { id: "enterprise", nombre: "Enterprise", estado: "confirmado" as Estado, precio_mes_eur: null,
      descripcion: "Solución a medida para grupos, múltiples centros y necesidades avanzadas. Precio a consultar.",
      accion: "form:contacto" },
  ],
  iva: "Todos los precios son + IVA aplicable.",
  pago_anual: {
    estado: "confirmado" as Estado,
    precios_anuales_eur: { starter: 261, pyme: 711, business: 1341 },
    condiciones: "Starter, Pyme y Business: pago anual con tres meses gratis, más IVA. Partner solo mensual; Enterprise a medida.",
  },
  matriz_2027: {
    estado: "confirmado" as Estado,
    // Referencia: matriz publicada en legalprevent.legal y /precios/ de la web corporativa.
    limites: {
      Starter: { empresas: 1, establecimientos: 1, trabajadores: 12, administradores: 1, documentos_mes: 5, sistemas_ia: 0 },
      Pyme: { empresas: 1, establecimientos: 3, trabajadores: 35, administradores: 3, documentos_mes: 15, sistemas_ia: 1 },
      Business: { empresas: 1, establecimientos: 10, trabajadores: 100, administradores: 8, documentos_mes: 40, sistemas_ia: 5 },
    },
    prestaciones: [
      "Registro de jornada: está en fase de validación con empresas piloto (fichaje, rectificaciones trazables e informes). No prometer que esté incluido en los planes ni disponibilidad general; no calcula horas extraordinarias ni sustituye la obligación de informar a la plantilla. Quien quiera participar en el piloto debe escribir al equipo.",
      "Starter, Pyme, Business y Partner incluyen diagnóstico completo y expediente documental.",
      "Starter incluye Intelligence básico (consulta) y soporte estándar. No incluye Academy, evaluación de sistemas de IA ni informes de implantación.",
      "Pyme incluye Intelligence y Academy (catálogos en ampliación: no prometer cobertura total), evaluación de IA dentro del límite, informes de implantación y soporte estándar.",
      "Business incluye Intelligence y Academy (catálogos en ampliación: no prometer cobertura total), evaluación de IA dentro del límite, informes de implantación y soporte prioritario (atención con preferencia en horario laborable, sin plazo de respuesta garantizado).",
      "Partner tiene tres modalidades (Inicial, Profesional y Gestionado) con gestión multiempresa; sus límites son agregados para la cartera. Las prestaciones de cada modalidad figuran en la comparativa de https://legalprevent.com/partner/#comparativa.",
      "Enterprise tiene condiciones y límites a medida. Las suscripciones existentes mantienen sus condiciones contratadas.",
    ],
  },
  // Modalidades Partner 2027. Precios, empresas cliente y resto de límites: aprobados (25/12/2026).
  // El agente solo cita precio y empresas cliente y remite a la comparativa de la web para lo demás.
  partner_modalidades: [
    { id: "inicial", nombre: "Inicial", precio_mes_eur: 79, empresas: 10 },
    { id: "profesional", nombre: "Profesional", precio_mes_eur: 199, empresas: 40 },
    { id: "gestionado", nombre: "Gestionado", precio_mes_eur: 349, empresas: 60, soporte_tecnologico_horas_mes: 4 },
  ],
  partner_2027: {
    estado: "confirmado" as Estado,
    hechos: [
      "LegalPrevent Partner 2027 tiene tres modalidades mensuales, + IVA aplicable: Inicial 79 €/mes (hasta 10 empresas cliente), Profesional 199 €/mes (hasta 40) y Gestionado 349 €/mes (hasta 60, con hasta 4 horas mensuales de soporte tecnológico sobre el uso de la plataforma, que no incluye asesoramiento jurídico).",
      "El acceso es por solicitud y aprobación, tras una breve valoración. Enviar una solicitud no supone compromiso ni cobro.",
      "Se respetan los compromisos y las suscripciones existentes.",
      "Se puede empezar con algunas empresas y ampliar progresivamente.",
    ],
    alcance:
      "El equipo comunica el alcance, los límites y las condiciones antes de contratar. Para el detalle de límites y prestaciones por modalidad, remitir a la comparativa de https://legalprevent.com/partner/#comparativa; no citar cifras de límites distintas de precio y empresas cliente. No prometer capacidad ilimitada, prestaciones ni condiciones que excedan lo publicado. No existe un programa Fundador ni un plan Partner único de 199 € para 15 empresas.",
  },
  areas: ["Protección de datos (RGPD)", "Canal de denuncias", "Laboral", "Igualdad y diversidad", "Compliance empresarial"],
  diagnostico: {
    estado: "confirmado" as Estado,
    hechos: [
      "Es gratuito.",
      "Se completa en menos de 5 minutos: 21 preguntas con respuestas Sí, No o Parcialmente.",
      "Muestra un informe visual con nivel de cumplimiento, áreas críticas, prioridades y riesgos detectados.",
    ],
    no_prometer: "El informe puede descargarse en el navegador; no prometer envío automático por email.",
    url: "https://legalprevent.com/diagnostico/",
  },
  demo: {
    estado: "confirmado" as Estado,
    hechos: ["Se solicita con el formulario de demo de la web; el equipo revisa la solicitud y contacta con los próximos pasos."],
    pendiente: "Plazo de respuesta, duración y formato: no se indican.",
  },
  contratacion: {
    estado: "confirmado" as Estado,
    hechos: [
      "Starter, Pyme y Business se contratan online en la página de contratación con pago seguro con Stripe; después se crea el acceso a la plataforma.",
      "No hay periodo de prueba gratuito ni cupones publicados.",
      "Partner 2027 y Enterprise no se contratan online: Partner se solicita desde su página del programa y Enterprise por contacto.",
    ],
  },
  cancelacion: {
    estado: "pendiente" as Estado,
    motivo: "Permanencia, cancelación y reembolsos pendientes de revisión contractual.",
  },
  contacto: {
    estado: "confirmado" as Estado,
    email: "legal@legalprevent.com",
    formulario: "Formulario de contacto o demo de la web.",
    telefono: null,
    whatsapp: null,
  },
  excluido: [
    "Logos o nombres de clientes de la portada.",
    "Testimonios de la portada.",
    "Estadísticas y resultados sin fuente (porcentajes, multiplicadores, horas ahorradas).",
    "Cifras de sanciones: no se cuantifican.",
    "Paneles de ejemplo de la portada.",
  ],
} as const;

// Precios que el agente puede citar (el validador rechaza cualquier otra cifra en €).
export function preciosPublicables(): number[] {
  return [
    ...new Set([
      ...KB.planes.flatMap((plan) => (plan.estado === "confirmado" && plan.precio_mes_eur ? [plan.precio_mes_eur] : [])),
      ...KB.partner_modalidades.map((m) => m.precio_mes_eur),
      ...Object.values(KB.pago_anual.precios_anuales_eur),
    ]),
  ];
}

// Enlaces que el agente puede usar.
export const ENLACES = {
  diagnostico: "https://legalprevent.com/diagnostico/",
  precios: "https://legalprevent.com/#precios",
  partner: "https://legalprevent.com/partner/",
  contacto: "https://legalprevent.com/#contacto",
  comprar: (plan: string) => `https://legalprevent.legal/comprar?plan=${plan}`,
} as const;

export const PLANES_COMPRABLES = ["starter", "pyme", "business"] as const;

// Texto de la base que se envía al modelo: SOLO lo confirmado.
export function kbParaModelo(): string {
  const confirmados = KB.planes.filter((p) => p.estado === "confirmado");
  const lineas = [
    `Versión de la base: ${KB.version}.`,
    `QUÉ ES: ${KB.empresa.que_es}`,
    `QUÉ NO ES: ${KB.empresa.que_no_es}`,
    `VALIDACIÓN JURÍDICA: ${KB.empresa.validacion_juridica}`,
    "PLANES (precios mensuales):",
    ...confirmados.map((p) =>
      `- ${p.nombre}: ${p.precio_mes_eur ? `${p.id === "partner" ? "desde " : ""}${p.precio_mes_eur} €/mes` : "precio a consultar"}. ${p.descripcion}`),
    `IVA: ${KB.iva}`,
    `PAGO ANUAL: Starter ${KB.pago_anual.precios_anuales_eur.starter} €/año; Pyme ${KB.pago_anual.precios_anuales_eur.pyme} €/año; Business ${KB.pago_anual.precios_anuales_eur.business} €/año. ${KB.pago_anual.condiciones}`,
    "MATRIZ COMERCIAL 2027 (nuevas contrataciones):",
    ...Object.entries(KB.matriz_2027.limites).map(([nombre, l]) => `- ${nombre}: ${l.empresas} empresas, ${l.establecimientos} establecimientos, ${l.trabajadores} trabajadores activos, ${l.administradores} administradores, ${l.documentos_mes} documentos generados al mes, ${l.sistemas_ia} sistemas de IA evaluables.`),
    ...KB.matriz_2027.prestaciones.map((h) => `- ${h}`),
    `ÁREAS: ${KB.areas.join(", ")}.`,
    "PARTNER 2027 (acceso por solicitud):",
    ...KB.partner_2027.hechos.map((h) => `- ${h}`),
    `- ${KB.partner_2027.alcance}`,
    "DIAGNÓSTICO GRATUITO:",
    ...KB.diagnostico.hechos.map((h) => `- ${h}`),
    `- ${KB.diagnostico.no_prometer}`,
    "DEMO:",
    ...KB.demo.hechos.map((h) => `- ${h}`),
    `- ${KB.demo.pendiente}`,
    "CONTRATACIÓN:",
    ...KB.contratacion.hechos.map((h) => `- ${h}`),
    `CONTACTO HUMANO: formulario de contacto o demo, o el email ${KB.contacto.email}. No hay teléfono ni WhatsApp.`,
    "SIN INFORMACIÓN (responde que no dispones de ese dato y ofrece contacto humano): permanencia, cancelación y reembolsos; condiciones particulares que excedan la matriz comercial publicada; acuerdos históricos concretos; plazos de soporte; plazos, duración o formato de la demo.",
    "PROHIBIDO MENCIONAR: nombres o logos de clientes, testimonios, estadísticas o resultados, cifras de sanciones.",
  ];
  return lineas.join("\n");
}
