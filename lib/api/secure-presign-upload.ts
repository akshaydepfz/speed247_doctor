import { getApiBaseUrl, joinApiUrl } from "./api-config";
import { authenticatedApiFetch } from "./authenticated-fetch";

const S3_MAX_BYTES = 5 * 1024 * 1024;
const PROXY_MAX_BYTES = 4 * 1024 * 1024;

function useDirectS3Upload(): boolean {
  return process.env.NEXT_PUBLIC_S3_DIRECT_UPLOAD === "true";
}

async function putFileToPresignedUrl(
  uploadUrl: string,
  contentType: string,
  file: File,
): Promise<void> {
  if (useDirectS3Upload()) {
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    });
    if (!putRes.ok) {
      throw new Error(
        "Upload to secure storage failed. Check your connection and try again.",
      );
    }
    return;
  }

  if (file.size > PROXY_MAX_BYTES) {
    throw new Error(
      "Each uploaded document must be 4 MB or smaller (or enable direct S3 upload after CORS is configured).",
    );
  }

  const form = new FormData();
  form.append("file", file);
  form.append("uploadUrl", uploadUrl);
  form.append("contentType", contentType);

  const proxyRes = await fetch("/api/uploads/s3-put", {
    method: "POST",
    body: form,
  });

  if (!proxyRes.ok) {
    const message = await readApiErrorMessage(proxyRes);
    throw new Error(
      message ??
        "Upload to secure storage failed. Check your connection and try again.",
    );
  }
}

type PresignResponse = {
  uploadUrl?: string;
  key?: string;
  fileUrl?: string;
};

function unwrapData<T>(body: unknown): T {
  if (!body || typeof body !== "object") return body as T;
  const record = body as { data?: T };
  return (record.data ?? body) as T;
}

function mapDocumentTypeToPurpose(documentType: string): string {
  if (
    documentType === "professional_profile_photo" ||
    documentType === "personal_profile_photo"
  ) {
    return "doctor_profile_photo";
  }
  if (documentType === "appointment_prescription") {
    return "appointment_prescription_document";
  }
  return "doctor_registration_document";
}

function resolveContentType(file: File): string {
  const type = file.type?.trim().toLowerCase();
  if (type) return type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

export async function uploadDocumentViaPresign(
  file: File,
  documentType: string,
): Promise<{ storageKey: string; fileUrl?: string }> {
  if (file.size > S3_MAX_BYTES) {
    throw new Error("Each uploaded document must be 5 MB or smaller.");
  }

  const base = getApiBaseUrl();
  if (!base) {
    throw new Error("API is not configured.");
  }

  const contentType = resolveContentType(file);
  const purpose = mapDocumentTypeToPurpose(documentType);

  const presignRes = await authenticatedApiFetch(
    joinApiUrl(base, "/api/v1/uploads/presign"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purpose,
        contentType,
        fileName: file.name,
      }),
    },
  );

  if (!presignRes.ok) {
    const message = await readApiErrorMessage(presignRes);
    throw new Error(message ?? "Could not start secure upload.");
  }

  const presignBody: unknown = await presignRes.json();
  const presign = unwrapData<PresignResponse>(presignBody);
  if (!presign.uploadUrl || !presign.key) {
    throw new Error("Secure upload service returned an invalid response.");
  }

  await putFileToPresignedUrl(presign.uploadUrl, contentType, file);

  const confirmRes = await authenticatedApiFetch(
    joinApiUrl(base, "/api/v1/uploads/confirm"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: presign.key }),
    },
  );

  if (!confirmRes.ok) {
    const message = await readApiErrorMessage(confirmRes);
    throw new Error(message ?? "Could not confirm the uploaded document.");
  }

  const confirmBody: unknown = await confirmRes.json();
  const confirmed = unwrapData<{ key?: string; fileUrl?: string }>(confirmBody);

  return {
    storageKey: confirmed.key ?? presign.key,
    fileUrl: confirmed.fileUrl ?? presign.fileUrl,
  };
}

async function readApiErrorMessage(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    if (!body || typeof body !== "object") return null;
    const record = body as {
      message?: string;
      error?: { message?: string };
    };
    return record.error?.message ?? record.message ?? null;
  } catch {
    return null;
  }
}