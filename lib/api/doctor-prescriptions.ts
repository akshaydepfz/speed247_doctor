import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorPrescriptionsUrl } from "./doctor-api-endpoints";

export type PrescriptionMedicineApi = {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  qty: string;
  timing: string;
  notes: string;
};

export type DoctorPrescriptionApi = {
  id: string;
  displayId: string;
  patientKey: string;
  patientDisplayId: string;
  patientName: string;
  appointmentId?: string;
  appointmentBookingId?: string;
  prescriptionDate: string;
  status: string;
  diagnosis: string;
  instructions: string;
  followup: string;
  medicines: PrescriptionMedicineApi[];
  issuedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DoctorPrescriptionStatsApi = {
  total: number;
  thisMonth: number;
  monthLabel: string;
  today: number;
  drafts: number;
};

export type DoctorPrescriptionsListApi = {
  prescriptions: DoctorPrescriptionApi[];
  stats: DoctorPrescriptionStatsApi;
};

export type DoctorPrescriptionWriteApi = {
  patientKey: string;
  patientName: string;
  appointmentId?: string;
  prescriptionDate: string;
  status: "Draft" | "Issued" | "draft" | "issued";
  diagnosis: string;
  instructions: string;
  followup: string;
  medicines: PrescriptionMedicineApi[];
};

export type DoctorPrescriptionsResult<T> =
  | { kind: "success"; data: T }
  | {
      kind: "error";
      code:
        | "not_configured"
        | "request_failed"
        | "forbidden"
        | "not_found"
        | "validation"
        | "server_rejected";
      message: string;
    };

function prescriptionsBaseUrl(): string | undefined {
  return getDoctorPrescriptionsUrl();
}

function prescriptionItemUrl(recordId: string): string | undefined {
  const base = prescriptionsBaseUrl();
  if (!base) return undefined;
  return `${base.replace(/\/$/, "")}/${encodeURIComponent(recordId)}`;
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

export async function fetchDoctorPrescriptions(): Promise<
  DoctorPrescriptionsResult<DoctorPrescriptionsListApi>
> {
  const url = prescriptionsBaseUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Prescriptions API is not configured.",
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
    const envelope = (await response.json()) as {
      data?: DoctorPrescriptionsListApi;
    };
    const data = envelope?.data;
    if (!data?.prescriptions || !data.stats) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Prescriptions response was missing expected fields.",
      };
    }
    return { kind: "success", data };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load prescriptions.",
    };
  }
}

export async function createDoctorPrescription(
  body: DoctorPrescriptionWriteApi,
): Promise<DoctorPrescriptionsResult<DoctorPrescriptionApi>> {
  const url = prescriptionsBaseUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Prescriptions API is not configured.",
    };
  }

  try {
    const response = await authenticatedApiFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
        message: await readErrorMessage(response),
      };
    }
    if (response.status === 422 || response.status === 400) {
      return {
        kind: "error",
        code: "validation",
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
    const envelope = (await response.json()) as { data?: DoctorPrescriptionApi };
    if (!envelope?.data?.id) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Create prescription response was invalid.",
      };
    }
    return { kind: "success", data: envelope.data };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not save prescription.",
    };
  }
}

export async function updateDoctorPrescription(
  recordId: string,
  body: DoctorPrescriptionWriteApi,
): Promise<DoctorPrescriptionsResult<DoctorPrescriptionApi>> {
  const url = prescriptionItemUrl(recordId);
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Prescriptions API is not configured.",
    };
  }

  try {
    const response = await authenticatedApiFetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
        message: await readErrorMessage(response),
      };
    }
    if (response.status === 422 || response.status === 400) {
      return {
        kind: "error",
        code: "validation",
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
    const envelope = (await response.json()) as { data?: DoctorPrescriptionApi };
    if (!envelope?.data?.id) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Update prescription response was invalid.",
      };
    }
    return { kind: "success", data: envelope.data };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not update prescription.",
    };
  }
}