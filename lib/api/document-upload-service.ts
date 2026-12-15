import {
  createDocumentId,
  type StoredDocumentFile,
} from "@/lib/documents/stored-document";
import { validateDocumentFile } from "@/lib/documents/validate-document-file";
import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorDocumentUploadUrl } from "./doctor-api-endpoints";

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
  };
}

function parseUploadResponse(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const record = body as {
    data?: { storageKey?: string; key?: string; objectKey?: string };
    storageKey?: string;
    key?: string;
  };
  return (
    record.data?.storageKey ??
    record.data?.key ??
    record.data?.objectKey ??
    record.storageKey ??
    record.key ??
    null
  );
}

/**
 * Secure upload abstraction. Uses private local storage when no backend URL is configured.
 * Never generates public object URLs for sensitive files.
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

  const uploadUrl = getDoctorDocumentUploadUrl();

  if (!uploadUrl) {
    try {
      const document = await storeDocumentLocally(file, null, onProgress);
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
    onProgress?.(10);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentType", metadata.documentType);

    const response = await authenticatedApiFetch(uploadUrl, {
      method: "POST",
      body: formData,
    });

    onProgress?.(90);

    if (!response.ok) {
      return {
        kind: "error",
        message: "Secure upload failed. Please try again.",
      };
    }

    let storageKey: string | null = null;
    try {
      const body: unknown = await response.json();
      storageKey = parseUploadResponse(body);
    } catch {
      storageKey = null;
    }

    const document = await storeDocumentLocally(file, storageKey, onProgress);
    return { kind: "uploaded", document };
  } catch {
    return {
      kind: "error",
      message:
        "Unable to reach the secure upload service. Your file was not sent.",
    };
  }
}