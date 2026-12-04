# Editor local del blog

Desde una copia del repositorio con Node.js 20 o posterior:

```sh
git switch -c editorial/mi-articulo
node tools/blog-editor/server.mjs
```

Abre la dirección que aparece en la terminal. Puedes crear un artículo o abrir uno publicado, editar su título, descripción SEO, fechas, cuerpo en Markdown, citas y fuentes oficiales. **Guardar y previsualizar** guarda el borrador y muestra la plantilla real del sitio. Cada imagen requiere texto alternativo y cada PDF un nombre de descarga. En **Imagen de portada**, puedes elegir cualquiera de las imágenes adjuntas o dejar **Sin portada**. Su texto alternativo se edita en la lista de archivos. La portada aparece bajo el título y antes del contenido, y se usa en Open Graph y Twitter/X con la URL pública del archivo. Las demás imágenes y los PDF aparecen al final del artículo. Si quitas la portada desde el selector, la imagen vuelve a aparecer entre los adjuntos. El editor solo escucha en la interfaz local del equipo.

Los borradores se guardan en la carpeta privada de Git de esta copia de trabajo. Incluyen el texto y los archivos originales. Mantén una copia de ese directorio si necesitas conservarlos antes de borrar la copia de trabajo. El slug y la fecha inicial de publicación se fijan al guardar por primera vez. Para corregir un artículo publicado, ábrelo desde su slug existente y actualiza la fecha de modificación.

El bloque de citas conserva el formato del [registro de fuentes](blog-sources.md). Introducir una cita en el editor no la verifica. Trabaja siempre con la vista previa y los archivos definitivos antes de pasar a la firma.

## Actualizar el editor con borradores existentes

Cierra el editor y, desde la copia del repositorio que contiene tus borradores, localiza su carpeta:

```sh
git rev-parse --path-format=absolute --git-path legalprevent-blog-drafts
git status --short --branch
```

Copia toda esa carpeta fuera del repositorio antes de actualizar. Si estás en `feat/editor-local-blog` y la copia está limpia, actualiza esa misma rama y vuelve a abrir el editor:

```sh
git fetch origin feat/editor-local-blog
git merge --ff-only FETCH_HEAD
node tools/blog-editor/server.mjs
```

Si tienes cambios pendientes o Git indica que la rama ha divergido, detén la actualización y conserva la copia y el respaldo. Al abrir el borrador, comprueba los adjuntos antes de guardarlo. Los borradores anteriores se abren con **Sin portada** y conservan sus archivos.

## Preparar el PR de publicación

1. Guarda y revisa el borrador y sus adjuntos localmente. El repositorio es público y los archivos de un PR serán visibles al subir la rama.
2. En la rama editorial, prepara la fuente y copia los adjuntos definitivos al repositorio.

   ```sh
   node tools/blog-editor/server.mjs stage mi-articulo
   ```

   Este paso marca el candidato para el flujo de firma. Todavía necesita el registro firmado. La selección de portada y su texto alternativo forman parte de la huella del artículo. Si modificas la portada, el texto alternativo, la fuente o un adjunto, vuelve a preparar y revisar el candidato y firma la nueva huella.
3. El responsable jurídico firma desde su terminal interactiva. El comando existente verifica las citas y pide confirmación explícita. Sigue el [procedimiento de aprobación](blog-approval.md) para configurar la clave o resolver citas pendientes.

   ```sh
   node seo-engine/approve.mjs mi-articulo
   ```

4. Con la huella pública configurada en GitHub Actions disponible en tu terminal como `BLOG_APPROVER_FINGERPRINT`, verifica la firma y prepara el HTML, el índice, el sitemap y la lista de Pages.

   ```sh
   node tools/blog-editor/server.mjs prepare-pr mi-articulo
   node seo-engine/blog-render.mjs --check
   ```

   La preparación comprueba las firmas de los artículos aprobados y el contenido de cada adjunto contra su huella firmada. Los borradores siguen fuera de la salida pública.
5. Revisa los cambios, crea el commit y abre un PR a `main` desde la rama editorial. El editor prepara los archivos y un resumen para el PR. Tú controlas cuándo se sube la rama y cuándo se fusiona. La fusión activa GitHub Pages.

Usa una rama editorial basada en `main` que ya incluya el editor. De ese modo el PR de contenido queda limitado al artículo, sus archivos y los cambios de publicación. Para pruebas locales:

```sh
node --test tests/blog-editor.test.mjs
node --test tests/*.mjs
```
