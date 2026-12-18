import type { PrescriptionStatus } from "@/lib/dashboard/mock-prescriptions-data";

export function PrescriptionStatusBadge({ status }: { status: PrescriptionStatus }) {
  const className =
    status === "Issued"
      ? "bg-success-container text-on-success-container"
      : "bg-warning-container text-on-warning-container";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-label-sm font-semibold ${className}`}
    >
      {status}
    </span>
  );
}