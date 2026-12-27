// Base de conocimiento comercial del agente (fuente controlada por
// LegalPrevent). Cada dato lleva su estado:
//   "confirmado"  → el agente puede usarlo;
//   "provisional" → decidido internamente pero NO publicable todavía: no se
//                   envía al modelo y el validador rechaza sus cifras;
//   "pendiente"   → sin definir: el agente responde que no dispone de ese dato y
//                   ofrece contacto humano.
// Cambios solo por PR. Una prueba compara los precios confirmados con los de la
// web (index.html y partner/index.html).
// LegalPrevent Base y módulos: contrato LP-02-M v1.1 y https://legalprevent.legal/precios.
// Cancelación: contratos LP-01, LP-02-M y LP-04 v1.1.
// Auditoría y decisiones: docs/pr2/AUDITORIA-COMERCIAL.md (30/09/2026).

export type Estado = "confirmado" | "provisional" | "pendiente";

export const KB = {
  version: "matrix-2027.6",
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
    { id: "partner_inicial", nombre: "Partner Inicial", estado: "confirmado" as Estado, precio_mes_eur: 79,
      descripcion: "Para pequeños despachos y profesionales independientes. Cartera multiempresa, solo mensual. Acceso por solicitud, tras una breve valoración.",
      url_info: "https://legalprevent.com/partner/" },
    { id: "partner_profesional", nombre: "Partner Profesional", estado: "confirmado" as Estado, precio_mes_eur: 199,
      descripcion: "Para asesorías, gestorías y despachos con una cartera consolidada. Solo mensual. Acceso por solicitud, tras una breve valoración.",
      url_info: "https://legalprevent.com/partner/" },
    { id: "partner_gestionado", nombre: "Partner Gestionado", estado: "confirmado" as Estado, precio_mes_eur: 349,
      descripcion: "Para organizaciones que necesitan acompañamiento tecnológico en el uso de la plataforma. Solo mensual. Acceso por solicitud, tras una breve valoración.",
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
      "Partner Inicial": { empresas: 10, establecimientos: 20, trabajadores: 100, administradores: 3, documentos_mes: 30, sistemas_ia: 0 },
      "Partner Profesional": { empresas: 40, establecimientos: 80, trabajadores: 400, administradores: 10, documentos_mes: 120, sistemas_ia: 20 },
      "Partner Gestionado": { empresas: 60, establecimientos: 120, trabajadores: 600, administradores: 15, documentos_mes: 200, sistemas_ia: 30 },
    },
    prestaciones: [
      "Registro de jornada incluido en todos los planes, sin coste adicional, dentro de los límites de trabajadores y establecimientos.",
      "Starter, Pyme, Business y Partner incluyen diagnóstico completo y expediente documental.",
      "Starter ya incluye diagnóstico, expediente, 5 documentos al mes y registro de jornada: para eso no hay que añadir módulos.",
      "Starter incluye Intelligence básico (consulta) y soporte estándar. No incluye Academy, evaluación de sistemas de IA ni informes de implantación.",
      "Pyme incluye Intelligence completo, Academy, evaluación de IA dentro del límite, informes de implantación y soporte estándar.",
      "Business incluye Intelligence completo, Academy, evaluación de IA dentro del límite, informes de implantación y soporte prioritario.",
      "Partner Inicial incluye gestión multiempresa, Intelligence básico (consulta) y soporte de autoservicio. No incluye Academy, evaluación de sistemas de IA ni informes de implantación.",
      "Partner Profesional incluye gestión multiempresa, Intelligence completo, Academy, evaluación de IA dentro del límite, informes de implantación y soporte técnico limitado.",
      "Partner Gestionado añade a lo de Profesional soporte prioritario y hasta 4 horas al mes de asistencia tecnológica sobre el uso de la plataforma. No incluye servicios jurídicos y las horas no usadas no se acumulan.",
      "Los límites de Partner son agregados para toda la cartera.",
      "Enterprise tiene condiciones y límites a medida. Las suscripciones existentes mantienen sus condiciones contratadas.",
    ],
  },
  partner_2027: {
    estado: "confirmado" as Estado,
    hechos: [
      "LegalPrevent Partner 2027 tiene tres modalidades, solo con pago mensual: Inicial 79 €/mes, Profesional 199 €/mes y Gestionado 349 €/mes, más IVA aplicable.",
      "El acceso es por solicitud, tras una breve valoración. Enviar una solicitud no supone compromiso ni cobro.",
      "Se respetan los compromisos y las suscripciones existentes.",
      "Se puede empezar con algunas empresas y ampliar progresivamente.",
    ],
    orientacion: [
      "Hasta 10 empresas cliente: Partner Inicial.",
      "De 11 a 40 empresas cliente: Partner Profesional.",
      "De 41 a 60 empresas cliente: Partner Gestionado.",
      "Más de 60 empresas cliente: no encaja ninguna modalidad publicada; contacto con el equipo.",
      "Es orientativo: también cuentan los establecimientos y trabajadores de toda la cartera. Academy, evaluación de IA e informes de implantación empiezan en Profesional; la asistencia tecnológica, en Gestionado.",
    ],
    alcance:
      "El equipo comunica el alcance, los límites y las condiciones antes de contratar. No prometer capacidad ilimitada, prestaciones ni condiciones que excedan la matriz publicada.",
  },
  modular_2027: {
    estado: "confirmado" as Estado,
    // Precios mensuales sin IVA por tramo [A, B, C].
    tramos: [
      { nombre: "A", trabajadores: 12, establecimientos: 1, administradores: 1, documentos_mes: 5, participantes: 12, sistemas_ia: 1 },
      { nombre: "B", trabajadores: 35, establecimientos: 3, administradores: 3, documentos_mes: 15, participantes: 35, sistemas_ia: 1 },
      { nombre: "C", trabajadores: 100, establecimientos: 10, administradores: 5, documentos_mes: 40, participantes: 100, sistemas_ia: 5 },
    ],
    precios_mes_eur: {
      "LegalPrevent Base": [9.9, 19.9, 39.9],
      "Registro de jornada": [9.9, 19.9, 39.9],
      "Cumplimiento legal preventivo": [19.9, 39.9, 69.9],
      "Intelligence": [14.9, 24.9, 49.9],
      "Academy": [9.9, 19.9, 39.9],
      "Compliance avanzado": [24.9, 39.9, 69.9],
    },
    hechos: [
      "Es la alternativa a los planes completos: LegalPrevent Base es obligatoria y se suman solo los módulos que se necesiten, todos en el mismo tramo.",
      "Base incluye empresa, usuarios, trabajadores, centros, tareas, alertas, calendario y exportación de datos. No incluye fichaje, generación de documentos ni otros módulos.",
      "Registro de jornada: fichaje, incidencias, rectificaciones e informes. Cumplimiento: diagnóstico, expediente, evidencias y borradores de documentos que deben revisarse.",
      "Intelligence es el nivel completo. Academy: cursos y acreditaciones. Compliance avanzado: evaluación de sistemas de IA e informes de implantación.",
      "Academy y Compliance avanzado requieren Cumplimiento legal preventivo. Si se retira Cumplimiento, se retiran también.",
      "Solo pago mensual, sin modalidad anual. Los cambios se aplican en la siguiente renovación, sin prorrateo.",
      "Más de 100 trabajadores o 10 establecimientos: Enterprise.",
      "Se configura y contrata online en https://legalprevent.legal/precios, opción «A tu medida», donde se ve el total.",
    ],
    // Una prueba recalcula estas afirmaciones con los precios de arriba y de los planes.
    comparacion: [
      "Hasta 12 trabajadores, 1 establecimiento y 1 administrador: Base con solo Registro de jornada o solo Intelligence cuesta menos que Starter. Si necesita Cumplimiento, Starter (29 €/mes) cuesta menos que Base + Cumplimiento e incluye también registro de jornada, salvo que necesite Intelligence completo, Academy o Compliance avanzado, que Starter no incluye.",
      "Hasta 12 trabajadores y necesita los cinco módulos: Pyme (79 €/mes) cuesta menos que contratarlos por separado.",
      "Hasta 35 trabajadores y 3 establecimientos: si necesita Cumplimiento y al menos otro módulo, Pyme (79 €/mes) cuesta menos y los incluye todos. Con menos módulos, la opción modular cuesta menos.",
      "Hasta 100 trabajadores y 10 establecimientos: si necesita Cumplimiento y al menos otro módulo, Business (149 €/mes) cuesta menos y los incluye todos. Con menos módulos, la opción modular cuesta menos.",
    ],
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
      "LegalPrevent Base y sus módulos se contratan online en el configurador de precios.",
      "No hay periodo de prueba gratuito ni cupones publicados.",
      "Partner 2027 y Enterprise no se contratan online: Partner se solicita desde su página del programa y Enterprise por contacto.",
    ],
  },
  cancelacion: {
    estado: "confirmado" as Estado,
    hechos: [
      "No hay permanencia adicional al periodo contratado ni penalización por no renovar.",
      "La baja se solicita desde Ajustes o en legal@legalprevent.com. El servicio se mantiene hasta el final del periodo pagado.",
      "La baja ordinaria no da derecho a devolución proporcional del periodo ya pagado, sin perjuicio de los derechos legales y contractuales por incumplimiento.",
      "El cliente puede recuperar sus datos exportables sin coste.",
    ],
    url: "https://legalprevent.legal/terminos-condiciones",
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
  return [...KB.planes.flatMap((plan) => (plan.estado === "confirmado" && plan.precio_mes_eur ? [plan.precio_mes_eur] : [])), ...Object.values(KB.pago_anual.precios_anuales_eur),
    ...new Set(Object.values(KB.modular_2027.precios_mes_eur).flat())];
}

// Enlaces que el agente puede usar.
export const ENLACES = {
  diagnostico: "https://legalprevent.com/diagnostico/",
  precios: "https://legalprevent.com/#precios",
  modulos: "https://legalprevent.legal/precios",
  partner: "https://legalprevent.com/partner/",
  contacto: "https://legalprevent.com/#contacto",
  comprar: (plan: string) => `https://legalprevent.legal/comprar?plan=${plan}`,
} as const;

export const PLANES_COMPRABLES = ["starter", "pyme", "business"] as const;

const eur = (n: number) => n.toFixed(2).replace(".", ",");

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
      `- ${p.nombre}: ${p.precio_mes_eur ? `${p.precio_mes_eur} €/mes` : "precio a consultar"}. ${p.descripcion}`),
    `IVA: ${KB.iva}`,
    `PAGO ANUAL: Starter ${KB.pago_anual.precios_anuales_eur.starter} €/año; Pyme ${KB.pago_anual.precios_anuales_eur.pyme} €/año; Business ${KB.pago_anual.precios_anuales_eur.business} €/año. ${KB.pago_anual.condiciones}`,
    "MATRIZ COMERCIAL 2027 (nuevas contrataciones):",
    ...Object.entries(KB.matriz_2027.limites).map(([nombre, l]) => `- ${nombre}: ${l.empresas} empresas, ${l.establecimientos} establecimientos, ${l.trabajadores} trabajadores activos, ${l.administradores} administradores, ${l.documentos_mes} documentos generados al mes, ${l.sistemas_ia} sistemas de IA evaluables.`),
    ...KB.matriz_2027.prestaciones.map((h) => `- ${h}`),
    "LEGALPREVENT BASE Y MÓDULOS (contratación modular, precios mensuales sin IVA):",
    ...KB.modular_2027.tramos.map((t) => `- Tramo ${t.nombre}: hasta ${t.trabajadores} trabajadores activos, ${t.establecimientos} establecimientos y ${t.administradores} administradores. Con Cumplimiento, ${t.documentos_mes} documentos al mes; con Academy, ${t.participantes} participantes; con Compliance avanzado, ${t.sistemas_ia} sistemas de IA.`),
    ...Object.entries(KB.modular_2027.precios_mes_eur).map(([nombre, [a, b, c]]) => `- ${nombre}: tramo A ${eur(a)} €/mes, tramo B ${eur(b)} €/mes, tramo C ${eur(c)} €/mes.`),
    ...KB.modular_2027.hechos.map((h) => `- ${h}`),
    "CUÁNDO CONVIENE UN PLAN COMPLETO:",
    ...KB.modular_2027.comparacion.map((h) => `- ${h}`),
    `ÁREAS: ${KB.areas.join(", ")}.`,
    "PARTNER 2027 (acceso por solicitud):",
    ...KB.partner_2027.hechos.map((h) => `- ${h}`),
    ...KB.partner_2027.orientacion.map((h) => `- ${h}`),
    `- ${KB.partner_2027.alcance}`,
    "DIAGNÓSTICO GRATUITO:",
    ...KB.diagnostico.hechos.map((h) => `- ${h}`),
    `- ${KB.diagnostico.no_prometer}`,
    "DEMO:",
    ...KB.demo.hechos.map((h) => `- ${h}`),
    `- ${KB.demo.pendiente}`,
    "CONTRATACIÓN:",
    ...KB.contratacion.hechos.map((h) => `- ${h}`),
    "CANCELACIÓN Y PERMANENCIA:",
    ...KB.cancelacion.hechos.map((h) => `- ${h}`),
    `- Condiciones completas: ${KB.cancelacion.url}`,
    "NO DISPONIBLE HOY (no lo ofrezcas ni des fechas): planificación de turnos o cuadrantes, canal de denuncias operativo, nóminas, firma electrónica cualificada, cálculo de horas extraordinarias.",
    `CONTACTO HUMANO: formulario de contacto o demo, o el email ${KB.contacto.email}. No hay teléfono ni WhatsApp.`,
    "SIN INFORMACIÓN (responde que no dispones de ese dato y ofrece contacto humano): reembolsos o reclamaciones de un caso concreto; condiciones particulares que excedan la matriz comercial publicada; acuerdos históricos concretos; plazos de soporte; plazos, duración o formato de la demo.",
    "PROHIBIDO MENCIONAR: nombres o logos de clientes, testimonios, estadísticas o resultados, cifras de sanciones.",
  ];
  return lineas.join("\n");
}
