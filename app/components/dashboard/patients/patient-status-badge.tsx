import type { PatientStatus } from "@/lib/dashboard/mock-patients-data";

const STYLES: Record<PatientStatus, string> = {
  Active: "bg-success-container text-on-success-container",
  "Follow-up Due": "bg-warning-container text-on-warning-container",
  Inactive: "bg-surface-container-high text-on-surface-variant",
};

export function PatientStatusBadge({ status }: { status: PatientStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-label-sm font-semibold ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}