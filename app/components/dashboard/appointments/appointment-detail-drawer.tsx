"use client";

import Link from "next/link";
import { FileText, X } from "lucide-react";
import type { PanelAppointment } from "@/lib/dashboard/mock-appointments-data";
import { AppointmentStatusBadge } from "../appointment-status-badge";

type AppointmentDetailDrawerProps = {
  appointment: PanelAppointment | null;
  showCancelConfirm: boolean;
  primaryLoading?: boolean;
  onClose: () => void;
  onRequestCancel: () => void;
  onAbortCancel: () => void;
  onConfirmCancel: () => void;
  onPrimaryAction: (appointment: PanelAppointment) => void;
};

function getPrimaryAction(status: PanelAppointment["status"]): {
  label: string;
  disabled: boolean;
} {
  if (status === "Pending") {
    return { label: "Confirm Appointment", disabled: false };
  }
  if (status === "Confirmed" || status === "Rescheduled") {
    return { label: "Start Consultation", disabled: false };
  }
  if (status === "Completed") {
    return { label: "Completed", disabled: true };
  }
  return { label: "Cancelled", disabled: true };
}

export function AppointmentDetailDrawer({
  appointment,
  showCancelConfirm,
  primaryLoading = false,
  onClose,
  onRequestCancel,
  onAbortCancel,
  onConfirmCancel,
  onPrimaryAction,
}: AppointmentDetailDrawerProps) {
  if (!appointment) return null;

  const primary = getPrimaryAction(appointment.status);

  return (
    <>
      <button
        type="button"
        aria-label="Close appointment details backdrop"
        className="fixed inset-0 z-40 bg-dark-teal/30"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal
        aria-labelledby="drawer-patient-name"
        className="fixed inset-y-0 right-0 z-50 flex w-full flex-col justify-between border-l border-outline bg-surface-container shadow-lg md:max-w-[440px]"
      >
        <header className="flex items-center justify-between gap-gutter-md border-b border-outline px-gutter-lg py-gutter-md">
          <div>
            <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
              {appointment.aptId}
            </span>
            <h2
              id="drawer-patient-name"
              className="text-headline-md font-semibold text-on-surface"
            >
              {appointment.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close appointment details"
            className="flex h-8 w-8 items-center justify-center rounded border border-outline bg-surface-container text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-gutter-lg overflow-y-auto p-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm rounded border border-outline bg-surface-container-low p-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="text-label-sm font-semibold text-on-surface-variant">
                Status:
              </span>
              <AppointmentStatusBadge status={appointment.status} />
            </div>
            <div className="text-right">
              <span className="text-label-sm font-semibold text-on-surface-variant">
                Payment:
              </span>
              <span className="ml-1 text-label-sm font-medium text-secondary tabular-nums">
                {appointment.payment}
              </span>
            </div>
          </div>

          <p className="text-label-sm font-semibold text-on-surface-variant uppercase">
            Patient Profile
          </p>
          <div className="flex items-center gap-gutter-md rounded border border-outline p-gutter-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-container text-title-md font-semibold text-on-primary-container">
              {appointment.initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
                {appointment.id} · {appointment.ageGender}
              </div>
              <div className="truncate text-body-sm text-on-surface">
                {appointment.contact}
              </div>
            </div>
          </div>

          <p className="text-label-sm font-semibold text-on-surface-variant uppercase">
            Consultation Details
          </p>
          <dl className="grid grid-cols-2 gap-gutter-md rounded border border-outline p-gutter-md">
            <div>
              <dt className="text-label-sm font-semibold text-on-surface-variant">
                Date & Time
              </dt>
              <dd className="mt-0.5 text-label-lg font-medium text-on-surface tabular-nums">
                {appointment.date} · {appointment.time}
              </dd>
            </div>
            <div>
              <dt className="text-label-sm font-semibold text-on-surface-variant">
                Type & Duration
              </dt>
              <dd className="mt-0.5 text-label-lg font-medium text-on-surface">
                {appointment.type} · {appointment.duration}
              </dd>
            </div>
            <div className="col-span-2 border-t border-outline pt-gutter-sm">
              <dt className="text-label-sm font-semibold text-on-surface-variant">
                Reason for Visit
              </dt>
              <dd className="mt-0.5 text-body-sm text-on-surface">
                {appointment.reason}
              </dd>
            </div>
          </dl>

          <p className="text-label-sm font-semibold text-on-surface-variant uppercase">
            Clinical Notes
          </p>
          <p className="rounded border border-outline bg-surface-container-low p-gutter-md text-body-sm text-on-surface">
            {appointment.notes}
          </p>

          <p className="text-label-sm font-semibold text-on-surface-variant uppercase">
            Uploaded Documents
          </p>
          <div className="flex items-center justify-between gap-gutter-sm rounded border border-outline p-2.5 hover:bg-surface-container-low">
            <div className="flex min-w-0 items-center gap-gutter-sm">
              <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="truncate text-body-sm text-on-surface">
                BP_Home_Log_Dec2026.pdf
              </span>
            </div>
            <button
              type="button"
              className="shrink-0 text-label-sm font-medium text-primary hover:text-secondary"
            >
              Open
            </button>
          </div>

          {showCancelConfirm ? (
            <div className="flex flex-col gap-gutter-sm rounded border border-error bg-error-container p-gutter-md">
              <p className="text-label-sm font-medium text-on-error-container">
                Confirm cancellation? The patient will be notified immediately.
              </p>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  className="rounded bg-error px-3 py-1.5 text-label-sm font-semibold text-on-error"
                  onClick={onConfirmCancel}
                >
                  Yes, Cancel Appointment
                </button>
                <button
                  type="button"
                  className="rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-on-surface"
                  onClick={onAbortCancel}
                >
                  Keep
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline bg-surface-container-low p-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              className="rounded border border-outline bg-surface-container px-3 py-2 text-label-sm font-medium text-error transition-colors hover:bg-error-container"
              onClick={onRequestCancel}
            >
              Cancel
            </button>
            <button
              type="button"
              className="rounded border border-outline bg-surface-container px-3 py-2 text-label-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low"
            >
              Reschedule
            </button>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Link
              href={`/appointments/${encodeURIComponent(appointment.id)}`}
              className="rounded border border-outline bg-surface-container px-3 py-2 text-label-sm font-medium text-primary hover:bg-surface-container-low"
            >
              Full Details
            </Link>
            <button
              type="button"
              disabled={primary.disabled || primaryLoading}
              onClick={() => onPrimaryAction(appointment)}
              className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary transition-colors hover:bg-dark-teal disabled:cursor-not-allowed disabled:opacity-50"
            >
              {primaryLoading ? "Please wait…" : primary.label}
            </button>
          </div>
        </footer>
      </aside>
    </>
  );
}