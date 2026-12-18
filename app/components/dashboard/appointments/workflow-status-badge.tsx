import {
  WORKFLOW_STATUS_STYLES,
  type AppointmentWorkflowStatus,
} from "@/lib/dashboard/appointment-workflow";

export function WorkflowStatusBadge({
  status,
  className = "",
}: {
  status: AppointmentWorkflowStatus;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded px-2.5 py-0.5 text-label-sm font-semibold ${WORKFLOW_STATUS_STYLES[status]} ${className}`}
    >
      {status}
    </span>
  );
}