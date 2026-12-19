import { getApiBaseUrl, isApiBaseConfigured } from "./api-config";

export type DoctorProfile = {
  id: string;
  firebaseUid: string;
  phoneNumber: string;
  fullName: string;
  accountStatus: string;
  role: string;
  createdAt: string;
  updatedAt: string;
};

export type DoctorLoginSuccessKind =
  | { kind: "active"; doctor: DoctorProfile }
  | { kind: "not_registered" }
  | { kind: "registration_required"; doctor: Partial<DoctorProfile> | null };

export type DoctorLoginResult =
  | DoctorLoginSuccessKind
  | { kind: "unauthorized"; message: string }
  | { kind: "forbidden"; message: string }
  | {
      kind: "error";
      code: "not_configured" | "request_failed" | "invalid_response";
      message: string;
    };

type LoginResponseBody = {
  data?: {
    registered?: boolean;
    message?: string;
    doctor?: Partial<DoctorProfile> | Record<string, never>;
  };
};

function isDoctorProfile(value: unknown): value is DoctorProfile {
  if (!value || typeof value !== "object") return false;
  const d = value as DoctorProfile;
  return (
    typeof d.id === "string" &&
    typeof d.firebaseUid === "string" &&
    typeof d.phoneNumber === "string" &&
    typeof d.fullName === "string" &&
    typeof d.role === "string"
  );
}

function readApiErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const record = body as {
    message?: string;
    error?: { message?: string; code?: string };
  };
  return record.error?.message ?? record.message;
}

function parseLoginBody(body: LoginResponseBody): DoctorLoginSuccessKind | null {
  const data = body.data;
  if (!data) return null;

  const message = data.message ?? "";
  const registered = data.registered === true;
  const doctorRaw = data.doctor;

  if (registered && isDoctorProfile(doctorRaw)) {
    return { kind: "active", doctor: doctorRaw };
  }

  if (message === "not_registered" || (registered === false && !message)) {
    return { kind: "not_registered" };
  }

  if (message === "registration_required" || registered === false) {
    const doctor =
      doctorRaw && typeof doctorRaw === "object" && Object.keys(doctorRaw).length > 0
        ? (doctorRaw as Partial<DoctorProfile>)
        : null;
    return { kind: "registration_required", doctor };
  }

  return null;
}

export async function loginDoctorWithIdToken(
  idToken: string,
): Promise<DoctorLoginResult> {
  const baseUrl = getApiBaseUrl();

  if (!isApiBaseConfigured() || !baseUrl) {
    return {
      kind: "error",
      code: "not_configured",
      message:
        "The doctor API is not configured. Set BACKEND_API_URL on the server.",
    };
  }

  try {
    const response = await fetch(`${baseUrl}/api/v1/doctor/auth/login`, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (response.status === 401) {
      let message =
        "Your sign-in session is invalid or expired. Please sign in again.";
      try {
        const body: unknown = await response.json();
        const fromApi = readApiErrorMessage(body);
        if (fromApi) message = fromApi;
      } catch {
        /* default */
      }
      return { kind: "unauthorized", message };
    }

    if (response.status === 403) {
      let message =
        "Your account is not authorized to access the doctor portal.";
      try {
        const body: unknown = await response.json();
        const fromApi = readApiErrorMessage(body);
        if (fromApi) message = fromApi;
      } catch {
        /* default */
      }
      return { kind: "forbidden", message };
    }

    if (!response.ok) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Sign-in could not be completed. Please try again.",
      };
    }

    let body: LoginResponseBody;
    try {
      body = (await response.json()) as LoginResponseBody;
    } catch {
      return {
        kind: "error",
        code: "invalid_response",
        message: "Received an unexpected response from the server.",
      };
    }

    const parsed = parseLoginBody(body);
    if (!parsed) {
      return {
        kind: "error",
        code: "invalid_response",
        message: "Received an unexpected response from the server.",
      };
    }

    return parsed;
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message:
        "Unable to reach the Speed 24/7 server. Check your connection and try again.",
    };
  }
}