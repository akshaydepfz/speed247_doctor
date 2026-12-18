import type { AppointmentListStatus } from "@/lib/dashboard/mock-appointments-data";
import type { AppointmentStatus } from "@/lib/dashboard/mock-overview-data";

const STYLES: Record<AppointmentListStatus, string> = {
  Confirmed: "bg-success-container text-on-success-container",
  Pending: "bg-warning-container text-on-warning-container",
  Completed: "bg-secondary-container text-on-secondary-container",
  Cancelled: "bg-error-container text-on-error-container",
  Rescheduled: "bg-primary-container text-on-primary-container",
};

export function AppointmentStatusBadge({
  status,
}: {
  status: AppointmentListStatus | AppointmentStatus;
}) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-label-sm font-medium ${STYLES[status as AppointmentListStatus]}`}
    >
      {status}
    </span>
  );
}