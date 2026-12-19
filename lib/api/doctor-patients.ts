import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorPatientsUrl } from "./doctor-api-endpoints";

export type DoctorPatientSummaryApi = {
  id: string;
  displayId: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  mobile: string;
  email?: string;
  lastVisitDate: string;
  firstBookedAt: string;
  totalAppointments: number;
  upcomingAppointments: number;
  status: string;
};

export type DoctorPatientVisitApi = {
  id: string;
  bookingId: string;
  status: string;
  appointmentDate: string;
  appointmentTimeLabel: string;
  consultType: string;
  patientNotes?: string;
  doctorCompletionNotes?: string;
  completedAt?: string | null;
  consultationFeeInr: number;
};

export type DoctorPatientDetailApi = DoctorPatientSummaryApi & {
  visits: DoctorPatientVisitApi[];
};

export type DoctorPatientStatsApi = {
  totalPatients: number;
  newThisMonth: number;
  activePatients: number;
  followUpsDue: number;
};

export type DoctorPatientsListApi = {
  patients: DoctorPatientSummaryApi[];
  stats: DoctorPatientStatsApi;
};

export type DoctorPatientsResult<T> =
  | { kind: "success"; data: T }
  | {
      kind: "error";
      code:
        | "not_configured"
        | "request_failed"
        | "forbidden"
        | "not_found"
        | "server_rejected";
      message: string;
    };

function patientsBaseUrl(): string | undefined {
  return getDoctorPatientsUrl();
}

function patientDetailUrl(patientId: string): string | undefined {
  const base = patientsBaseUrl();
  if (!base) return undefined;
  const params = new URLSearchParams({ patientKey: patientId });
  return `${base.replace(/\/$/, "")}/detail?${params.toString()}`;
}

async function readErrorMessage(response: Response): Promise<string> {
  const statusHint = ` (HTTP ${response.status})`;
  try {
    const body = (await response.json()) as {
      message?: string;
      error?: { message?: string };
    };
    if (body.error?.message) return body.error.message + statusHint;
    if (body.message) return body.message + statusHint;
  } catch {
    /* default */
  }
  return `Request failed${statusHint}.`;
}

function parseListEnvelope(body: unknown): DoctorPatientsListApi | null {
  const envelope = body as { data?: DoctorPatientsListApi };
  if (!envelope?.data?.patients) return null;
  return envelope.data;
}

function parseDetailEnvelope(body: unknown): DoctorPatientDetailApi | null {
  const envelope = body as { data?: Record<string, unknown> };
  const raw = envelope?.data;
  if (!raw || typeof raw.id !== "string" || !raw.id) return null;
  const visits = Array.isArray(raw.visits) ? raw.visits : [];
  return { ...(raw as DoctorPatientDetailApi), visits };
}

export async function fetchDoctorPatients(): Promise<
  DoctorPatientsResult<DoctorPatientsListApi>
> {
  const url = patientsBaseUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Patients API is not configured.",
    };
  }

  try {
    const response = await authenticatedApiFetch(url, { method: "GET" });
    if (response.status === 403) {
      return {
        kind: "error",
        code: "forbidden",
        message: await readErrorMessage(response),
      };
    }
    if (!response.ok) {
      return {
        kind: "error",
        code: "server_rejected",
        message: await readErrorMessage(response),
      };
    }
    const parsed = parseListEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Patients response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load patients.",
    };
  }
}

export async function fetchDoctorPatientDetail(
  patientId: string,
): Promise<DoctorPatientsResult<DoctorPatientDetailApi>> {
  const url = patientDetailUrl(patientId);
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Patients API is not configured.",
    };
  }

  try {
    const response = await authenticatedApiFetch(url, { method: "GET" });
    if (response.status === 403) {
      return {
        kind: "error",
        code: "forbidden",
        message: await readErrorMessage(response),
      };
    }
    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
        message: await readErrorMessage(response),
      };
    }
    if (!response.ok) {
      return {
        kind: "error",
        code: "server_rejected",
        message: await readErrorMessage(response),
      };
    }
    const parsed = parseDetailEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Patient detail response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load patient profile.",
    };
  }
}