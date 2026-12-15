const ACCEPTED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export function validateDocumentMimeType(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.has(file.type)) return true;
  const lower = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function validateDocumentFile(file: File): string | null {
  if (!validateDocumentMimeType(file)) {
    return "Use PDF, JPG, JPEG, or PNG files only.";
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return "Each document must be 10 MB or smaller.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  return null;
}

export const DOCUMENT_ACCEPT_ATTRIBUTE =
  "application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png";