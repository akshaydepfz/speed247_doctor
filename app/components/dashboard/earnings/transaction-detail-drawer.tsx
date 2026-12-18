"use client";

import Link from "next/link";
import { X } from "lucide-react";
import {
  formatUsd,
  type EarningsTransaction,
} from "@/lib/dashboard/mock-earnings-data";
import { TransactionStatusBadge } from "./transaction-status-badge";

export function TransactionDetailDrawer({
  transaction,
  onClose,
}: {
  transaction: EarningsTransaction;
  onClose: () => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label="Close transaction details backdrop"
        className="fixed inset-0 z-40 bg-dark-teal/40"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal
        aria-labelledby="tx-drawer-title"
        className="fixed top-0 right-0 z-50 flex min-h-screen w-full max-w-md flex-col justify-between overflow-y-auto border-l border-outline bg-surface-container shadow-lg"
      >
        <div>
          <div className="flex items-center justify-between border-b border-outline px-gutter-lg py-gutter-md">
            <div>
              <h2
                id="tx-drawer-title"
                className="text-headline-md font-semibold text-on-surface"
              >
                Transaction Details
              </h2>
              <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
                {transaction.id}
              </span>
            </div>
            <button
              type="button"
              aria-label="Close transaction details"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="flex flex-col gap-gutter-md p-gutter-lg">
            <div className="flex items-center justify-between rounded border border-outline bg-surface-container-low p-gutter-md">
              <div>
                <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
                  Consultation Fee
                </span>
                <div className="text-display-md font-semibold text-on-surface tabular-nums">
                  {formatUsd(transaction.amount)}
                </div>
              </div>
              <TransactionStatusBadge status={transaction.status} />
            </div>
            <DrawerField
              label="Patient"
              value={`${transaction.patientName} (${transaction.patientId})`}
            />
            <div>
              <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
                Related Clinic Appointment
              </span>
              <Link
                href={`/appointments/${transaction.aptId}`}
                className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums hover:underline"
              >
                {transaction.aptId}
              </Link>
            </div>
            <DrawerField label="Payment Method" value={transaction.method} />
            <DrawerField
              label="Payment Date"
              value={transaction.dateLabel}
              tabular
            />
            <DrawerField
              label="Payment Reference"
              value={transaction.ref}
              mono
            />
          </div>
        </div>
        <div className="flex justify-end border-t border-outline bg-surface-container-low p-gutter-lg">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface"
          >
            Close
          </button>
        </div>
      </aside>
    </>
  );
}

function DrawerField({
  label,
  value,
  mono = false,
  tabular = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  tabular?: boolean;
}) {
  return (
    <div>
      <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
        {label}
      </span>
      <p
        className={`text-body-md text-on-surface ${mono ? "font-[family-name:var(--font-jetbrains-mono)] text-mono-sm" : ""} ${tabular ? "tabular-nums" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}