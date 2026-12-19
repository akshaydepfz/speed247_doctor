import {
  getApiBaseUrl,
  isApiBaseConfigured,
  joinApiUrl,
} from "./api-config";

function resolveOptionalPathOverride(
  envValue: string | undefined,
  defaultApiPath: string,
): string | undefined {
  const override = envValue?.trim();
  if (override) {
    if (override.startsWith("http://") || override.startsWith("https://")) {
      return undefined;
    }
    return override.startsWith("/") ? override : `/${override}`;
  }
  const base = getApiBaseUrl();
  if (!base) return undefined;
  return joinApiUrl(base, defaultApiPath);
}

export function getDoctorDocumentUploadUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_SECURE_DOCUMENT_UPLOAD_URL,
    "/api/v1/doctor/documents/upload",
  );
}

export function getDoctorApplicationSubmitUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_APPLICATION_SUBMIT_URL,
    "/api/v1/doctor/registration/application",
  );
}

export function getDoctorRegistrationStatusUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_REGISTRATION_STATUS_URL,
    "/api/v1/doctor/registration/status",
  );
}

export function getDoctorScheduleUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_SCHEDULE_URL,
    "/api/v1/doctor/schedule",
  );
}

export function getDoctorAppointmentsUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_APPOINTMENTS_URL,
    "/api/v1/doctor/appointments",
  );
}

export function getDoctorPatientsUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_PATIENTS_URL,
    "/api/v1/doctor/patients",
  );
}

export function getDoctorEarningsUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_EARNINGS_URL,
    "/api/v1/doctor/earnings",
  );
}

export function getDoctorNotificationsUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_NOTIFICATIONS_URL,
    "/api/v1/doctor/notifications",
  );
}

export function getDoctorPrescriptionsUrl(): string | undefined {
  return resolveOptionalPathOverride(
    process.env.NEXT_PUBLIC_DOCTOR_PRESCRIPTIONS_URL,
    "/api/v1/doctor/prescriptions",
  );
}

export function isDoctorApiConfigured(): boolean {
  return isApiBaseConfigured();
}