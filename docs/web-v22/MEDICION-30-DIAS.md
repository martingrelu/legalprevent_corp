# Propuesta de medición durante 30 días

Esta propuesta no activa analítica ni cambia consentimiento. Día 0 será el lanzamiento expresamente autorizado, no la fecha de esta rama.

| Momento | Revisión | Responsable propuesto |
|---|---|---|
| Antes de D0 | 28 días de referencia comparables, estacionalidad, aprobación de privacidad y plan de conservación | Propietario técnico + privacidad |
| D0–2 | Continuidad de indexación, diagnósticos, formulario, checkout y errores | Propietario técnico |
| D7, D14 y D21 | Embudo por canal, calidad de solicitudes y muestras pequeñas | Comercial + propietario técnico |
| D30 | Decisión basada en oportunidades cualificadas, demos y primeras suscripciones | Martín + comercial |

Indicadores propuestos: clics/impresiones/CTR de GSC por URL; diagnóstico iniciado/completado solo si privacidad lo aprueba; vistas de precios; `demo_success` tras confirmación real del servidor; contactos y oportunidades cualificadas en CRM; clic de salida a checkout separado de sesión creada; primeras suscripciones pagadas deduplicadas y sin tests/renovaciones.

No enviar a analítica respuestas, puntuaciones, PII, texto libre, IP como dimensión, IDs de cliente, query strings ni datos de pago. No unir dominios por defecto. Un dato no disponible se marca `N/D`, nunca cero. CRM y Stripe permanecen como fuentes operativas separadas.
