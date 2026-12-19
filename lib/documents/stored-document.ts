export type DocumentUploadUiStatus = "idle" | "uploading" | "uploaded" | "failed";

export type StoredDocumentFile = {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  /** Private local payload only — never expose as a public URL. */
  dataUrl: string;
  uploadedAt: string;
  status: "uploaded";
  /** Opaque private storage reference returned by the Go upload API when available. */
  storageKey?: string | null;
  /** Public HTTPS URL after presign confirm (stored on doctors row server-side). */
  fileUrl?: string | null;
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function createDocumentId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}