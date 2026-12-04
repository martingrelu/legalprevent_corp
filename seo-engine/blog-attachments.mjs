import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";

export const ATTACHMENT_LIMIT = 8 * 1024 * 1024;
export const ATTACHMENT_COUNT = 5;
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
const FORMATS = {
  jpg: (bytes) => bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
  png: (bytes) => bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
  webp: (bytes) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
  pdf: (bytes) => bytes.toString("ascii", 0, 5) === "%PDF-",
};

export function attachmentPath(slug, attachment) {
  return `assets/blog/${slug}/${attachment.sha256}.${attachment.extension}`;
}

export function attachmentType(extension) {
  return MIME[extension];
}

export function validateAttachments(attachments) {
  if (!Array.isArray(attachments) || attachments.length > ATTACHMENT_COUNT) {
    throw new Error(`Se permiten hasta ${ATTACHMENT_COUNT} adjuntos por artículo.`);
  }
  const hashes = new Set();
  for (const attachment of attachments) {
    const { extension, sha256, label } = attachment ?? {};
    if (!Object.hasOwn(MIME, extension) || !/^[a-f0-9]{64}$/.test(sha256 ?? "") ||
        typeof label !== "string" || !label.trim() || label.length > 200 || hashes.has(sha256)) {
      throw new Error("Adjunto inválido o duplicado. Indica un nombre o texto alternativo.");
    }
    hashes.add(sha256);
  }
  return attachments;
}

export function describeAttachment(extension, label, bytes) {
  if (!Object.hasOwn(FORMATS, extension) || bytes.length > ATTACHMENT_LIMIT || !FORMATS[extension](bytes)) {
    throw new Error("El archivo debe ser JPEG, PNG, WebP o PDF y pesar como máximo 8 MiB.");
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { extension, sha256, label };
}

export function readAttachment(root, slug, attachment) {
  const relativePath = attachmentPath(slug, attachment);
  const target = resolve(root, relativePath);
  if (realpathSync(target) !== resolve(realpathSync(root), relativePath) || !target.startsWith(resolve(root) + sep)) {
    throw new Error(`Ruta no válida para el adjunto: ${relativePath}`);
  }
  const bytes = readFileSync(target);
  if (describeAttachment(attachment.extension, attachment.label, bytes).sha256 !== attachment.sha256) {
    throw new Error(`El contenido del adjunto no coincide con su huella: ${relativePath}`);
  }
  return bytes;
}
