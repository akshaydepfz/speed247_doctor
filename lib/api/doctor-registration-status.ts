import type { RegistrationLifecycleStatus } from "@/lib/onboarding/onboarding-persistence";
import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorRegistrationStatusUrl } from "./doctor-api-endpoints";

export type DoctorRegistrationStatusResult =
  | {
      kind: "success";
      status: RegistrationLifecycleStatus;
      message?: string;
      raw: unknown;
    }
  | {
      kind: "error";
      code: "not_configured" | "request_failed" | "not_found" | "server_rejected";
      message: string;
    };

function normalizeStatus(value: string): RegistrationLifecycleStatus | null {
  const normalized = value.toLowerCase().replace(/\s+/g, "_");
  const allowed: RegistrationLifecycleStatus[] = [
    "draft",
    "submitted",
    "pending_verification",
    "approved",
    "rejected",
  ];
  return allowed.includes(normalized as RegistrationLifecycleStatus)
    ? (normalized as RegistrationLifecycleStatus)
    : null;
}

export async function fetchDoctorRegistrationStatus(): Promise<DoctorRegistrationStatusResult> {
  const url = getDoctorRegistrationStatusUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message:
        "Registration status API is not configured. Set BACKEND_API_URL on the server.",
    };
  }

  try {
    const response = await authenticatedApiFetch(url, { method: "GET" });

    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
        message: "No registration record was found for your account yet.",
      };
    }

    if (!response.ok) {
      let message = "Could not load your registration status.";
      try {
        const body = (await response.json()) as {
          message?: string;
          error?: { message?: string };
        };
        if (body.error?.message) message = body.error.message;
        else if (body.message) message = body.message;
      } catch {
        /* default */
      }
      return {
        kind: "error",
        code: "server_rejected",
        message,
      };
    }

    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    const record = body as {
      data?: { status?: string; message?: string };
      status?: string;
      message?: string;
    };
    const rawStatus = record.data?.status ?? record.status ?? "draft";
    const status = normalizeStatus(rawStatus) ?? "draft";

    return {
      kind: "success",
      status,
      message: record.data?.message ?? record.message,
      raw: body,
    };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Unable to reach the registration status service.",
    };
  }
}