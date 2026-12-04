const field = (id) => document.getElementById(id);
const metadataFields = ["title", "description", "slug", "date_published", "date_modified"];
const structuredFields = ["citations", "sources"];
let draft;
let dirty = false;
let coverFile;

function status(message, error = false) {
  field("status").textContent = message;
  field("status").toggleAttribute("data-error", error);
}

async function request(path, data) {
  const response = await fetch(path, data && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function canonical() {
  field("canonical").textContent = `https://legalprevent.com/blog/${field("slug").value}/`;
}

function showPreview() {
  field("publication").hidden = !draft.revision;
  field("commands").textContent = draft.revision ? [
    `node tools/blog-editor/server.mjs stage ${draft.meta.slug}`,
    `node seo-engine/approve.mjs ${draft.meta.slug}`,
    `node tools/blog-editor/server.mjs prepare-pr ${draft.meta.slug}`,
  ].join("\n") : "";
  field("preview").hidden = !draft.meta.slug;
  field("preview").src = draft.meta.slug ? `/preview?slug=${encodeURIComponent(draft.meta.slug)}` : "about:blank";
}

function showCoverOptions() {
  const options = draft.files.flatMap((file, index) => file.extension === "pdf" ? [] : [
    new Option(file.label || `Imagen adjunta ${index + 1} (${file.extension.toUpperCase()})`, index),
  ]);
  field("cover").replaceChildren(new Option("Sin portada", ""), ...options);
  field("cover").value = coverFile ? String(draft.files.indexOf(coverFile)) : "";
}

function showFiles() {
  showCoverOptions();
  field("files").replaceChildren(...draft.files.map((file, index) => {
    const item = document.createElement("li");
    const label = document.createElement("label");
    label.textContent = file.extension === "pdf" ? "Nombre de descarga (PDF)" : `Texto alternativo (${file.extension.toUpperCase()})`;
    const input = document.createElement("input");
    input.required = true;
    input.maxLength = 200;
    input.value = file.label;
    input.addEventListener("input", () => {
      file.label = input.value;
      showCoverOptions();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Quitar adjunto";
    remove.addEventListener("click", () => {
      if (coverFile === file) coverFile = undefined;
      draft.files.splice(index, 1);
      dirty = true;
      showFiles();
    });
    label.append(input);
    item.append(label, remove);
    return item;
  }));
}

async function refreshList() {
  const slugs = await request("/api/articles");
  field("articles").replaceChildren(new Option("Nuevo artículo", ""), ...slugs.map((slug) => new Option(slug, slug)));
  field("articles").value = draft?.meta.slug ?? "";
}

async function openDraft(slug) {
  const today = new Date().toISOString().slice(0, 10);
  draft = slug
    ? await request(`/api/draft?slug=${encodeURIComponent(slug)}`)
    : { meta: { date_published: today, date_modified: today }, body: "", files: [] };
  coverFile = draft.files.find((file) => file.sha256 && file.sha256 === draft.meta.cover);
  for (const id of metadataFields) field(id).value = draft.meta[id] ?? "";
  for (const id of structuredFields) field(id).value = JSON.stringify(draft.meta[id] ?? [], null, 2);
  field("slug").readOnly = Boolean(slug);
  field("date_published").readOnly = Boolean(slug);
  field("body").value = draft.body;
  dirty = false;
  showFiles();
  canonical();
  showPreview();
}

async function run(action) {
  field("fields").disabled = true;
  field("open").disabled = true;
  try {
    await action();
  } catch (error) {
    status(error.message, true);
  } finally {
    field("fields").disabled = !draft;
    field("open").disabled = false;
  }
}

field("slug").addEventListener("input", canonical);
field("cover").addEventListener("change", (event) => {
  coverFile = draft.files[event.target.value];
  dirty = true;
});
field("article").addEventListener("input", () => { dirty = true; });
field("open").addEventListener("click", () => {
  if (dirty && !confirm("¿Abrir otro artículo y descartar los cambios sin guardar?")) return;
  run(async () => {
    await openDraft(field("articles").value);
    status("");
  });
});
window.addEventListener("beforeunload", (event) => {
  if (dirty) event.preventDefault();
});

field("upload").addEventListener("change", (event) => {
  const uploads = [...event.target.files];
  event.target.value = "";
  run(async () => {
    if (draft.files.length + uploads.length > 5) throw new Error("Puedes añadir hasta cinco adjuntos.");
    const files = await Promise.all(uploads.map(async (file) => {
      const extension = file.name.split(".").at(-1).toLowerCase().replace(/^jpeg$/, "jpg");
      if (!["jpg", "png", "webp", "pdf"].includes(extension) || file.size > 8 * 1024 * 1024) {
        throw new Error("Selecciona JPEG, PNG, WebP o PDF de 8 MiB como máximo.");
      }
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",", 2)[1]);
        reader.onerror = () => reject(new Error(`No se pudo leer ${file.name}.`));
        reader.readAsDataURL(file);
      });
      return { extension, label: extension === "pdf" ? file.name : "", data };
    }));
    draft.files.push(...files);
    dirty = true;
    showFiles();
    status("Adjuntos añadidos. Guarda el borrador para verlos.");
  });
});

field("article").addEventListener("submit", (event) => {
  event.preventDefault();
  run(async () => {
    const meta = { ...draft.meta };
    for (const id of metadataFields) meta[id] = field(id).value;
    for (const id of structuredFields) {
      const value = JSON.parse(field(id).value || "[]");
      if (!Array.isArray(value)) throw new Error(`${id === "citations" ? "Citas" : "Fuentes"} debe ser una lista JSON.`);
      if (value.length || id in meta) meta[id] = value;
    }
    draft = await request("/api/draft", {
      meta, body: field("body").value, files: draft.files,
      coverIndex: coverFile ? draft.files.indexOf(coverFile) : null,
      originalSlug: draft.meta.slug, revision: draft.revision ?? null,
    });
    coverFile = draft.files.find((file) => file.sha256 === draft.meta.cover);
    showFiles();
    dirty = false;
    field("slug").readOnly = true;
    field("date_published").readOnly = true;
    await refreshList();
    showPreview();
    status("Borrador guardado en este equipo.");
  });
});

run(async () => {
  await refreshList();
  await openDraft("");
});
