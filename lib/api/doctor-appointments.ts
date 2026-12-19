import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorAppointmentsUrl } from "./doctor-api-endpoints";

export type DoctorAppointmentSummaryApi = {
  id: string;
  bookingId: string;
  status: string;
  consultType: string;
  appointmentDate: string;
  appointmentTimeLabel: string;
  slotStartTime?: string;
  doctorName: string;
  doctorSpecialty?: string;
  doctorProfilePhotoUrl?: string;
  clinicName: string;
  patientFullName: string;
  consultationFeeInr: number;
  confirmedAt?: string | null;
  createdAt?: string;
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
  doctorCompletionNotes?: string;
  prescriptionDocumentUrls?: string[];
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
  const envelope = body as { data?: Record<string, unknown> };
  const raw = envelope?.data;
  if (!raw || typeof raw !== "object") return null;

  const id = raw.id?.toString();
  if (!id) return null;

  const docs = raw.medicalDocumentUrls;
  const timeline = raw.timeline;

  return {
    ...(raw as unknown as DoctorAppointmentDetailApi),
    id,
    bookingId: raw.bookingId?.toString() ?? "",
    status: raw.status?.toString() ?? "pending",
    consultType: raw.consultType?.toString() ?? "in_clinic",
    appointmentDate: raw.appointmentDate?.toString() ?? "",
    appointmentTimeLabel: raw.appointmentTimeLabel?.toString() ?? "",
    slotStartTime: raw.slotStartTime?.toString() ?? "",
    doctorId: raw.doctorId?.toString() ?? "",
    doctorName: raw.doctorName?.toString() ?? "",
    clinicName: raw.clinicName?.toString() ?? "",
    clinicAddress: raw.clinicAddress?.toString() ?? "",
    patientFullName: raw.patientFullName?.toString() ?? "",
    patientDateOfBirth: raw.patientDateOfBirth?.toString() ?? "",
    patientGender: raw.patientGender?.toString() ?? "",
    patientMobile: raw.patientMobile?.toString() ?? "",
    consultationFeeInr: Number(raw.consultationFeeInr) || 0,
    medicalDocumentUrls: Array.isArray(docs)
      ? docs.map((entry) => String(entry))
      : [],
    doctorCompletionNotes:
      raw.doctorCompletionNotes?.toString().trim() || undefined,
    prescriptionDocumentUrls: Array.isArray(raw.prescriptionDocumentUrls)
      ? raw.prescriptionDocumentUrls
          .map((entry) => String(entry).trim())
          .filter(Boolean)
      : [],
    createdAt: raw.createdAt?.toString() ?? new Date().toISOString(),
    updatedAt: raw.updatedAt?.toString() ?? new Date().toISOString(),
    timeline: Array.isArray(timeline)
      ? timeline.map((step) => {
          const row = step as Record<string, unknown>;
          return {
            id: row.id?.toString() ?? "",
            title: row.title?.toString() ?? "",
            time: row.time?.toString() ?? "",
            complete: Boolean(row.complete),
          };
        })
      : [],
  };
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

function matchAppointmentId(
  item: DoctorAppointmentSummaryApi,
  appointmentId: string,
): boolean {
  const needle = appointmentId.trim();
  return item.id === needle || item.bookingId === needle;
}

export function buildDetailFromSummary(
  item: DoctorAppointmentSummaryApi,
): DoctorAppointmentDetailApi {
  return {
    id: item.id,
    bookingId: item.bookingId,
    status: item.status,
    consultType: item.consultType,
    appointmentDate: item.appointmentDate,
    appointmentTimeLabel: item.appointmentTimeLabel,
    slotStartTime: "",
    doctorId: "",
    doctorName: item.doctorName,
    doctorSpecialty: item.doctorSpecialty,
    clinicName: item.clinicName,
    clinicAddress: item.clinicName,
    patientFullName: item.patientFullName,
    patientDateOfBirth: "",
    patientGender: "",
    patientMobile: "",
    consultationFeeInr: item.consultationFeeInr,
    patientNotes: "",
    medicalDocumentUrls: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    confirmedAt: item.confirmedAt,
    timeline: [],
  };
}

async function loadDetailFromList(
  appointmentId: string,
): Promise<DoctorAppointmentDetailApi | null> {
  const listResult = await fetchDoctorAppointments();
  if (listResult.kind !== "success") return null;
  const match = listResult.data.find((item) =>
    matchAppointmentId(item, appointmentId),
  );
  return match ? buildDetailFromSummary(match) : null;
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
    if (response.ok) {
      const parsed = parseDetailEnvelope(await response.json());
      if (parsed) {
        return { kind: "success", data: parsed };
      }
    }

    const fromList = await loadDetailFromList(appointmentId);
    if (fromList) {
      return { kind: "success", data: fromList };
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
    return {
      kind: "error",
      code: "request_failed",
      message: "Appointment detail response was missing expected fields.",
    };
  } catch {
    const fromList = await loadDetailFromList(appointmentId);
    if (fromList) {
      return { kind: "success", data: fromList };
    }
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load appointment details.",
    };
  }
}

export async function confirmDoctorAppointment(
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
    const response = await authenticatedApiFetch(`${url}/confirm`, {
      method: "POST",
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
        message: "Confirm response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not confirm appointment.",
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

export type DoctorAppointmentStatusOptions = {
  reason?: string;
  doctorCompletionNotes?: string;
  prescriptionDocumentUrls?: string[];
};

export async function updateDoctorAppointmentStatus(
  appointmentId: string,
  status: DoctorAppointmentStatusApi,
  options?: DoctorAppointmentStatusOptions,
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
        reason: options?.reason?.trim() || undefined,
        doctorCompletionNotes:
          options?.doctorCompletionNotes?.trim() || undefined,
        prescriptionDocumentUrls:
          options?.prescriptionDocumentUrls?.filter((url) => url.trim()) ??
          undefined,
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