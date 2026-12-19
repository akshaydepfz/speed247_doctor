import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorAppointmentsUrl } from "./doctor-api-endpoints";

export type DoctorAppointmentSummaryApi = {
  id: string;
  bookingId: string;
  status: string;
  consultType: string;
  appointmentDate: string;
  appointmentTimeLabel: string;
  doctorName: string;
  doctorSpecialty?: string;
  doctorProfilePhotoUrl?: string;
  clinicName: string;
  patientFullName: string;
  consultationFeeInr: number;
  confirmedAt?: string | null;
};

export type DoctorAppointmentTimelineStepApi = {
  id: string;
  title: string;
  time: string;
  complete: boolean;
};

export type DoctorAppointmentDetailApi = {
  id: string;
  bookingId: string;
  status: string;
  consultType: string;
  appointmentDate: string;
  appointmentTimeLabel: string;
  slotStartTime: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty?: string;
  clinicName: string;
  clinicAddress: string;
  patientFullName: string;
  patientDateOfBirth: string;
  patientGender: string;
  patientMobile: string;
  patientEmail?: string;
  consultationFeeInr: number;
  patientNotes?: string;
  medicalDocumentUrls: string[];
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string | null;
  cancellationReason?: string;
  confirmedAt?: string | null;
  checkedInAt?: string | null;
  inProgressAt?: string | null;
  completedAt?: string | null;
  noShowAt?: string | null;
  timeline: DoctorAppointmentTimelineStepApi[];
};

export type DoctorAppointmentsResult<T> =
  | { kind: "success"; data: T }
  | {
      kind: "error";
      code:
        | "not_configured"
        | "request_failed"
        | "forbidden"
        | "not_found"
        | "validation"
        | "conflict"
        | "server_rejected";
      message: string;
    };

function appointmentsBaseUrl(): string | undefined {
  return getDoctorAppointmentsUrl();
}

function appointmentItemUrl(appointmentId: string): string | undefined {
  const base = appointmentsBaseUrl();
  if (!base) return undefined;
  const enc = encodeURIComponent(appointmentId);
  return `${base.replace(/\/$/, "")}/${enc}`;
}

function parseListEnvelope(body: unknown): DoctorAppointmentSummaryApi[] | null {
  const envelope = body as { data?: { appointments?: DoctorAppointmentSummaryApi[] } };
  if (!envelope?.data?.appointments) return null;
  return envelope.data.appointments;
}

function parseDetailEnvelope(body: unknown): DoctorAppointmentDetailApi | null {
  const envelope = body as { data?: DoctorAppointmentDetailApi };
  if (!envelope?.data?.id) return null;
  return {
    ...envelope.data,
    medicalDocumentUrls: envelope.data.medicalDocumentUrls ?? [],
    timeline: envelope.data.timeline ?? [],
  };
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      message?: string;
      error?: { message?: string };
    };
    if (body.error?.message) return body.error.message;
    if (body.message) return body.message;
  } catch {
    /* default */
  }
  return "Request failed.";
}

export async function fetchDoctorAppointments(
  status?: string,
): Promise<DoctorAppointmentsResult<DoctorAppointmentSummaryApi[]>> {
  const base = appointmentsBaseUrl();
  if (!base) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Appointments API is not configured.",
    };
  }
  const url = status?.trim()
    ? `${base}?status=${encodeURIComponent(status.trim().toLowerCase())}`
    : base;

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
        message: "Appointments response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load appointments.",
    };
  }
}

export async function fetchDoctorAppointmentDetail(
  appointmentId: string,
): Promise<DoctorAppointmentsResult<DoctorAppointmentDetailApi>> {
  const url = appointmentItemUrl(appointmentId);
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Appointments API is not configured.",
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
        message: "Appointment detail response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load appointment details.",
    };
  }
}

export type DoctorAppointmentStatusApi =
  | "confirmed"
  | "checked_in"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export async function updateDoctorAppointmentStatus(
  appointmentId: string,
  status: DoctorAppointmentStatusApi,
  reason?: string,
): Promise<DoctorAppointmentsResult<DoctorAppointmentDetailApi>> {
  const url = appointmentItemUrl(appointmentId);
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Appointments API is not configured.",
    };
  }
  try {
    const response = await authenticatedApiFetch(`${url}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        reason: reason?.trim() || undefined,
      }),
    });
    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
        message: await readErrorMessage(response),
      };
    }
    if (response.status === 409) {
      return {
        kind: "error",
        code: "conflict",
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
        message: "Status update response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not update appointment status.",
    };
  }
}