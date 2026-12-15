import type { StoredDocumentFile } from "./stored-document";

/** Opens a private in-browser preview. Never exposes a public object URL. */
export function previewStoredDocument(file: StoredDocumentFile): void {
  const previewWindow = window.open("", "_blank", "noopener,noreferrer");
  if (!previewWindow) return;

  const isPdf =
    file.mimeType === "application/pdf" || file.fileName.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    previewWindow.document.write(
      `<!doctype html><title>${escapeHtml(file.fileName)}</title><iframe src="${file.dataUrl}" style="border:0;width:100%;height:100%"></iframe>`,
    );
    return;
  }

  previewWindow.document.write(
    `<!doctype html><title>${escapeHtml(file.fileName)}</title><img src="${file.dataUrl}" alt="Document preview" style="max-width:100%;height:auto;margin:16px auto;display:block" />`,
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}