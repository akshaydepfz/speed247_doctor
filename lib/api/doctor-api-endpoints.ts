import { getApiBaseUrl, isApiBaseConfigured } from "./api-config";

function joinPath(base: string, path: string): string {
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getDoctorDocumentUploadUrl(): string | undefined {
  const override = process.env.NEXT_PUBLIC_SECURE_DOCUMENT_UPLOAD_URL?.trim();
  if (override) return override;
  const base = getApiBaseUrl();
  if (!base) return undefined;
  return joinPath(base, "/api/v1/doctor/documents/upload");
}

export function getDoctorApplicationSubmitUrl(): string | undefined {
  const override = process.env.NEXT_PUBLIC_DOCTOR_APPLICATION_SUBMIT_URL?.trim();
  if (override) return override;
  const base = getApiBaseUrl();
  if (!base) return undefined;
  return joinPath(base, "/api/v1/doctor/registration/application");
}

export function getDoctorRegistrationStatusUrl(): string | undefined {
  const override =
    process.env.NEXT_PUBLIC_DOCTOR_REGISTRATION_STATUS_URL?.trim();
  if (override) return override;
  const base = getApiBaseUrl();
  if (!base) return undefined;
  return joinPath(base, "/api/v1/doctor/registration/status");
}

export function isDoctorApiConfigured(): boolean {
  return isApiBaseConfigured();
}