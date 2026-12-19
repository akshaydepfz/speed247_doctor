import type {
  DoctorAppointmentDetailApi,
  DoctorAppointmentTimelineStepApi,
} from "@/lib/api/doctor-appointments";
import { mapApiStatusToWorkflow } from "@/lib/dashboard/appointment-workflow";

/** Clinic operations timezone — matches customer app (`toLocal()` in India). */
export const APPOINTMENT_DISPLAY_TIMEZONE = "Asia/Kolkata";

const PENDING_LABEL = "Not yet recorded";

export function formatAppointmentInstantLabel(iso?: string | null): string {
  if (!iso) return "—";
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "—";
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: APPOINTMENT_DISPLAY_TIMEZONE,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(parsed));
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const hour = parts.find((p) => p.type === "hour")?.value ?? "";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "";
  const dayPeriod = parts.find((p) => p.type === "dayPeriod")?.value ?? "";
  return `${month} ${day}, ${hour}:${minute} ${dayPeriod.toUpperCase()}`;
}

function timelineTime(iso?: string | null): string {
  if (!iso) return PENDING_LABEL;
  return formatAppointmentInstantLabel(iso);
}

/** Build timeline from raw API instants (same rules as customer `buildAppointmentTimeline`). */
export function buildTimelineFromAppointmentDetail(
  detail: DoctorAppointmentDetailApi,
): DoctorAppointmentTimelineStepApi[] {
  const status = detail.status.trim().toLowerCase();
  const workflow = mapApiStatusToWorkflow(status);

  const requestedTime = timelineTime(detail.createdAt);
  const confirmedComplete =
    Boolean(detail.confirmedAt) || workflow !== "Pending";
  let confirmedTime = PENDING_LABEL;
  if (detail.confirmedAt) {
    confirmedTime = timelineTime(detail.confirmedAt);
  } else if (workflow === "Confirmed" && detail.updatedAt) {
    confirmedTime = timelineTime(detail.updatedAt);
  }

  const checkedComplete =
    Boolean(detail.checkedInAt) ||
    workflow === "In Progress" ||
    workflow === "Completed";
  const checkedTime = timelineTime(detail.checkedInAt ?? undefined);

  const inProgressComplete =
    Boolean(detail.inProgressAt) || workflow === "Completed";
  const inProgressTime = timelineTime(detail.inProgressAt ?? undefined);

  const completedComplete = workflow === "Completed";
  const completedTime = timelineTime(detail.completedAt ?? undefined);

  if (workflow === "Cancelled") {
    return [
      { id: "requested", title: "Appointment Requested", time: requestedTime, complete: true },
      {
        id: "confirmed",
        title: "Appointment Confirmed",
        time: confirmedTime,
        complete: confirmedComplete,
      },
      {
        id: "cancelled",
        title: "Appointment Cancelled",
        time: timelineTime(detail.cancelledAt ?? undefined),
        complete: true,
      },
    ];
  }

  if (workflow === "No Show") {
    return [
      { id: "requested", title: "Appointment Requested", time: requestedTime, complete: true },
      {
        id: "confirmed",
        title: "Appointment Confirmed",
        time: confirmedTime,
        complete: confirmedComplete,
      },
      {
        id: "checkedIn",
        title: "Patient Checked In",
        time: checkedTime,
        complete: checkedComplete,
      },
      {
        id: "noShow",
        title: "Marked No Show",
        time: timelineTime(detail.noShowAt ?? undefined),
        complete: true,
      },
    ];
  }

  return [
    { id: "requested", title: "Appointment Requested", time: requestedTime, complete: true },
    {
      id: "confirmed",
      title: "Appointment Confirmed",
      time: confirmedTime,
      complete: confirmedComplete,
    },
    {
      id: "checkedIn",
      title: "Patient Checked In",
      time: checkedTime,
      complete: checkedComplete,
    },
    {
      id: "inProgress",
      title: "Consultation Started",
      time: inProgressTime,
      complete: inProgressComplete,
    },
    {
      id: "completed",
      title: "Appointment Completed",
      time: completedTime,
      complete: completedComplete,
    },
  ];
}