import {
  createDocumentId,
  type StoredDocumentFile,
} from "@/lib/documents/stored-document";
import { validateDocumentFile } from "@/lib/documents/validate-document-file";
import { isApiBaseConfigured } from "./api-config";
import { uploadDocumentViaPresign } from "./secure-presign-upload";

export type DocumentUploadMetadata = {
  documentType: string;
};

export type DocumentUploadServiceResult =
  | { kind: "stored_locally"; document: StoredDocumentFile }
  | { kind: "uploaded"; document: StoredDocumentFile }
  | { kind: "error"; message: string };

function readFileWithProgress(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onprogress = (event) => {
      if (!event.lengthComputable || !onProgress) return;
      const progress = Math.round((event.loaded / event.total) * 100);
      onProgress(progress);
    };

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read the selected file."));
        return;
      }
      onProgress?.(100);
      resolve(reader.result);
    };

    reader.onerror = () => {
      reject(new Error("Could not read the selected file."));
    };

    reader.readAsDataURL(file);
  });
}

async function storeDocumentLocally(
  file: File,
  storageKey?: string | null,
  fileUrl?: string | null,
  onProgress?: (progress: number) => void,
): Promise<StoredDocumentFile> {
  const dataUrl = await readFileWithProgress(file, onProgress);
  return {
    id: createDocumentId(),
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || "application/octet-stream",
    dataUrl,
    uploadedAt: new Date().toISOString(),
    status: "uploaded",
    storageKey: storageKey ?? null,
    fileUrl: fileUrl ?? null,
  };
}

/**
 * Secure upload via backend presign → S3 → confirm.
 * Falls back to device-only storage when the API is unavailable.
 */
export async function processDocumentUpload(
  file: File,
  metadata: DocumentUploadMetadata,
  onProgress?: (progress: number) => void,
): Promise<DocumentUploadServiceResult> {
  const validationError = validateDocumentFile(file);
  if (validationError) {
    return { kind: "error", message: validationError };
  }

  if (!isApiBaseConfigured()) {
    try {
      const document = await storeDocumentLocally(file, null, null, onProgress);
      return { kind: "stored_locally", document };
    } catch (error) {
      return {
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not prepare the document on this device.",
      };
    }
  }

  try {
    onProgress?.(15);
    const { storageKey, fileUrl } = await uploadDocumentViaPresign(
      file,
      metadata.documentType,
    );
    onProgress?.(85);
    const document = await storeDocumentLocally(
      file,
      storageKey,
      fileUrl,
      onProgress,
    );
    return { kind: "uploaded", document };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Secure upload failed. Please try again.";
    return { kind: "error", message };
  }
}