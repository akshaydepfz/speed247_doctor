export type AppointmentWorkflowStatus =
  | "Pending"
  | "Confirmed"
  | "Checked In"
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "No Show";

export const WORKFLOW_STATUS_STYLES: Record<AppointmentWorkflowStatus, string> =
  {
    Pending: "bg-warning-container text-on-warning-container",
    Confirmed: "bg-success-container text-on-success-container",
    "Checked In": "bg-primary-container text-on-primary-container",
    "In Progress": "bg-secondary-container text-on-secondary-container",
    Completed: "bg-secondary-container text-on-secondary-container",
    Cancelled: "bg-error-container text-on-error-container",
    "No Show": "bg-error-container text-on-error-container",
  };

export const WORKFLOW_STATUS_DESCRIPTIONS: Record<
  AppointmentWorkflowStatus,
  string
> = {
  Pending: "Appointment is awaiting confirmation.",
  Confirmed:
    "Patient is scheduled for an in-clinic visit. Mark as Checked In upon arrival.",
  "Checked In": "Patient has arrived at the clinic and is ready to be seen.",
  "In Progress": "Clinic consultation is currently underway.",
  Completed: "Clinic consultation has been completed and recorded.",
  Cancelled: "This appointment was cancelled.",
  "No Show": "Patient did not arrive for the scheduled clinic visit.",
};

export function mapListStatusToWorkflow(
  status: string,
): AppointmentWorkflowStatus {
  return mapApiStatusToWorkflow(status);
}

export function mapApiStatusToWorkflow(
  status: string,
): AppointmentWorkflowStatus {
  switch (status.trim().toLowerCase()) {
    case "pending":
      return "Pending";
    case "confirmed":
      return "Confirmed";
    case "checked_in":
      return "Checked In";
    case "in_progress":
      return "In Progress";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "no_show":
      return "No Show";
    case "Pending":
      return "Pending";
    case "Completed":
      return "Completed";
    case "Cancelled":
      return "Cancelled";
    case "Rescheduled":
      return "Confirmed";
    default:
      return "Confirmed";
  }
}

export type TimelineStepId =
  | "requested"
  | "confirmed"
  | "checkedIn"
  | "inProgress"
  | "completed";

export type TimelineStep = {
  id: TimelineStepId;
  title: string;
  time: string;
  complete: boolean;
};

export function timelineForWorkflow(
  status: AppointmentWorkflowStatus,
): TimelineStep[] {
  const base: TimelineStep[] = [
    {
      id: "requested",
      title: "Appointment Requested",
      time: "Dec 14, 2026 · 04:12 PM",
      complete: true,
    },
    {
      id: "confirmed",
      title: "Appointment Confirmed",
      time: "Dec 14, 2026 · 04:18 PM",
      complete: true,
    },
    {
      id: "checkedIn",
      title: "Patient Checked In",
      time: "Not yet recorded",
      complete: false,
    },
    {
      id: "inProgress",
      title: "Consultation Started",
      time: "Not yet recorded",
      complete: false,
    },
    {
      id: "completed",
      title: "Appointment Completed",
      time: "Not yet recorded",
      complete: false,
    },
  ];

  if (status === "Checked In") {
    base[2] = {
      ...base[2],
      time: "Dec 18, 2026 · Just now",
      complete: true,
    };
  }
  if (status === "In Progress") {
    base[2] = { ...base[2], time: "Dec 18, 2026 · 11:10 AM", complete: true };
    base[3] = {
      ...base[3],
      time: "Dec 18, 2026 · Just now",
      complete: true,
    };
  }
  if (status === "Completed") {
    base[2] = { ...base[2], time: "Dec 18, 2026 · 11:10 AM", complete: true };
    base[3] = { ...base[3], time: "Dec 18, 2026 · 11:15 AM", complete: true };
    base[4] = {
      ...base[4],
      time: "Dec 18, 2026 · Just now",
      complete: true,
    };
  }

  return base;
}