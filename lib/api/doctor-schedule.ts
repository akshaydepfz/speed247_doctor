import {
  buildLeaveDuration,
  buildLeaveLabel,
  countInclusiveDays,
  type ClinicInfo,
  type LeaveRecord,
  type SlotSettings,
  type WeeklyDaySchedule,
} from "@/lib/dashboard/mock-schedule-data";
import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorScheduleUrl } from "./doctor-api-endpoints";

export type DoctorSchedulePayload = {
  weeklySchedule: WeeklyDaySchedule[];
  slotSettings: SlotSettings;
  clinicInfo: ClinicInfo;
  leaveRecords: LeaveRecord[];
  bookedSlots: Record<string, string>;
  publishedAt?: string | null;
};

export type DoctorScheduleResult =
  | { kind: "success"; data: DoctorSchedulePayload }
  | {
      kind: "error";
      code: "not_configured" | "request_failed" | "forbidden" | "not_found" | "validation" | "server_rejected";
      message: string;
    };

function parseEnvelope(body: unknown): DoctorSchedulePayload | null {
  const envelope = body as { data?: DoctorSchedulePayload };
  if (!envelope?.data?.weeklySchedule) {
    return null;
  }
  return {
    weeklySchedule: envelope.data.weeklySchedule,
    slotSettings: envelope.data.slotSettings,
    clinicInfo: envelope.data.clinicInfo,
    leaveRecords: envelope.data.leaveRecords ?? [],
    bookedSlots: envelope.data.bookedSlots ?? {},
    publishedAt: envelope.data.publishedAt ?? null,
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

export async function fetchDoctorSchedule(): Promise<DoctorScheduleResult> {
  const url = getDoctorScheduleUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message:
        "Schedule API is not configured. Set BACKEND_API_URL on the server.",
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

    const parsed = parseEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Schedule response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not reach the schedule service.",
    };
  }
}

export type SaveDoctorScheduleInput = {
  weeklySchedule: WeeklyDaySchedule[];
  slotSettings: SlotSettings;
  clinicInfo: ClinicInfo;
  leaveRecords: LeaveRecord[];
};

export async function saveDoctorSchedule(
  input: SaveDoctorScheduleInput,
): Promise<DoctorScheduleResult> {
  const url = getDoctorScheduleUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message:
        "Schedule API is not configured. Set BACKEND_API_URL on the server.",
    };
  }

  const payload = {
    weeklySchedule: input.weeklySchedule,
    slotSettings: input.slotSettings,
    clinicInfo: input.clinicInfo,
    leaveRecords: input.leaveRecords.map((record) => ({
      start: record.start,
      end: record.end,
      reason: record.reason,
      leaveType: record.leaveType,
      status: record.status,
    })),
  };

  try {
    const response = await authenticatedApiFetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 400) {
      return {
        kind: "error",
        code: "validation",
        message: await readErrorMessage(response),
      };
    }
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

    const parsed = parseEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Save response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not save schedule changes.",
    };
  }
}

export function mergeLeaveRecordFromModal(
  record: Omit<LeaveRecord, "id" | "status"> & {
    days: number;
    label: string;
    duration: string;
  },
  id: number,
): LeaveRecord {
  const days = countInclusiveDays(record.start, record.end);
  return {
    id,
    start: record.start,
    end: record.end,
    label: buildLeaveLabel(record.start, record.end),
    duration: buildLeaveDuration(days, record.leaveType),
    days,
    reason: record.reason,
    status: "Approved",
    leaveType: record.leaveType,
  };
}