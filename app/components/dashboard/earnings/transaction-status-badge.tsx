import type { TransactionStatus } from "@/lib/dashboard/mock-earnings-data";

const STATUS_CLASS: Record<TransactionStatus, string> = {
  Paid: "bg-success-container text-on-success-container",
  Pending: "bg-warning-container text-on-warning-container",
  Failed: "bg-error-container text-on-error-container",
};

export function TransactionStatusBadge({
  status,
}: {
  status: TransactionStatus;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-label-sm font-semibold ${STATUS_CLASS[status]}`}
    >
      {status}
    </span>
  );
}