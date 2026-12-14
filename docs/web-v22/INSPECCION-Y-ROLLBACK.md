# LegalPrevent web comercial V2.2 — inspección y reversión

Fecha de inspección: 2026-12-14 (Europe/Madrid).

## Sistema confirmado

- Repositorio comercial: `martingrelu/legalprevent_corp` (rama base `main`).
- SHA base recuperable: `d23387ab99fbbed6812ec61f6bd8eed002870a32`.
- Rama de trabajo: `feat/legalprevent-web-comercial-v22`.
- Producción: GitHub Pages, dominio `legalprevent.com`, publicado por `.github/workflows/pages.yml` únicamente desde `main` y filtrado por `.github/pages-allowlist.txt`.
- Despliegue base observado: workflow “Publicar web (allowlist)”, ejecución 27, id `49157504705`, correcta para el SHA base.
- Runtime comercial: HTML/CSS/JavaScript estático. La rama no añade dependencias ni migraciones.
- Aplicación: `legalprevent.legal` pertenece al repositorio privado separado `martingrelu/legalprevent`; queda fuera del cambio.
- Integraciones reutilizadas sin reconfigurar: acceso de clientes, destinos de compra, formulario/Supabase existente, consentimiento, diagnósticos, blog y páginas legales.

## Alcance e invariantes

La renovación cambia la portada y añade páginas comerciales V2.2. Permanecen sin cambios los árboles `diagnostico/`, `diagnostico-tiendas/`, `blog/`, `en/`, `crm/`, `supabase/`, `partner/`, `intelligence/`, `academy/`, `escudito/` y las páginas legales existentes. No se incluyen `/comparar/` ni `/registro-de-jornada/`.

El único cambio transversal es `script.js`: los destinos posteriores al formulario pasan a ser absolutos (`/diagnostico/?source=landing` y `/gracias/?origen=demo`) para que el mismo formulario funcione también desde `/contacto/` sin resolver rutas relativas incorrectas. No cambia payload, endpoint, consentimiento ni lógica de envío.

## Aislamiento y bloqueos

No se encontró un despliegue de staging protegido e independiente para este repositorio. La validación se ha realizado en un servidor estático local con datos ficticios. No se ha hecho push, merge, deploy, cambio de DNS, cobro, escritura en GSC ni envío real de formularios.

No se dispone de:

- cuentas sintéticas de empresa, partner y admin;
- credenciales de Stripe test ni Price IDs de pruebas;
- acceso a Search Console;
- staging protegido donde ensayar un rollback remoto;
- confirmación comercial de Partner después del 31/12/2026.

Estos puntos bloquean la publicación, pero no la preparación y revisión local de la capa comercial.

## Plan de reversión

1. El operador autorizado detiene el release y registra hora, motivo y responsable.
2. Desde un entorno protegido, vuelve a desplegar el artefacto exacto del SHA `d23387ab99fbbed6812ec61f6bd8eed002870a32` mediante el workflow de GitHub Pages.
3. Restaura conjuntamente HTML, allowlist, sitemap y robots del artefacto base. No restaura ni modifica base de datos: esta rama no contiene migraciones.
4. Comprueba portada, login, landing de Stripe sin pagar, ambos diagnósticos, contacto, blog, sitemap/canonical y GSC.
5. Documenta el resultado y conserva la rama fallida para análisis.

El plan se ha comprobado contra el diff y el SHA local recuperable; no se ha ensayado un rollback remoto porque no existe staging aislado. Debe ensayarse allí antes de autorizar producción.
