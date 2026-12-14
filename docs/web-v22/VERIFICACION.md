# Verificación de la renovación V2.2

## Resultado reproducible

Ejecutar desde la raíz del repositorio:

```sh
node --check v22.js
node --test tests/seo-meta.test.mjs tests/commercial-pages.test.mjs tests/lp-web-delivery.test.mjs tests/web-v22.test.mjs
git diff --check
```

Resultado del 2026-12-14:

- suite integral: 362 pruebas superadas, 0 fallos (121 s);
- suite específica V2.2: 21 pruebas superadas, 0 fallos;
- sintaxis correcta y diff sin errores de espacios.

Cobertura específica:

- canonicals, Open Graph, Twitter Cards, sitemap y allowlist;
- un H1 por página y ausencia de `noindex` heredado de la demo;
- conservación del diagnóstico real y del blog real;
- login y cuatro destinos oficiales de checkout;
- Partner mensual con vigencia visible hasta 31/12/2026;
- exclusión de `/comparar/` y `/registro-de-jornada/`;
- radar local 48/76/92, accesible y sin red/almacenamiento;
- texto del CTA coherente con el registro y consentimiento reales.
- generador i18n coherente: la campaña V2.2 española queda separada de la portada inglesa mantenida, sin alterar los diagnósticos bilingües.

## Inspección visual local

- Escritorio: portada a 1348 px, sin desbordamiento horizontal.
- Móvil: portada a 390 px, sin desbordamiento horizontal.
- Tableta: precios a 820 px, tarjetas en dos columnas y sin desbordamiento.
- Plataforma: recursos visuales cargados y panel de producto operativo.
- Radar: cambio observado a `76/100 · Con responsables`.
- Contacto: campos obligatorios y consentimiento presentes; no se envió el formulario.

## Límites de la prueba

- La navegación responsive se simuló en navegador Chromium; quedan pendientes Safari/iOS, Chrome/Android físico, teclado completo, lector de pantalla y zoom.
- No se ejecutó Lighthouse porque no está instalado en el entorno; debe medirse tres veces por plantilla en staging protegido y compararse con el baseline.
- No se accedió a datos reales ni a cuentas privadas.
- No se ejecutó un pago, callback, webhook, cancelación ni reintento Stripe.
- No se probaron roles internos, recuperación de contraseña ni logout; su código no se modificó.
- No se envió contacto ni correo real.
- No se realizó inspección de Search Console.

La suite general incluye los controles del blog/editor, contenido jurídico, CRM, consentimiento, diagnósticos e i18n.
