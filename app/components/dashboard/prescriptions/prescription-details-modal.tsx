"use client";

import { Printer, X } from "lucide-react";
import type { PanelPrescription } from "@/lib/dashboard/mock-prescriptions-data";
import { PrescriptionStatusBadge } from "./prescription-status-badge";

export function PrescriptionDetailsModal({
  prescription,
  onClose,
}: {
  prescription: PanelPrescription;
  onClose: () => void;
}) {
  function handlePrint() {
    window.print();
  }

  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="rx-details-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-dark-teal/40 p-gutter-md"
    >
      <DetailsBody prescription={prescription} onClose={onClose} onPrint={handlePrint} />
    </div>
  );
}

function DetailsBody({
  prescription,
  onClose,
  onPrint,
}: {
  prescription: PanelPrescription;
  onClose: () => void;
  onPrint: () => void;
}) {
  return (
    <div className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-outline bg-surface-container shadow-lg">
      <div className="flex shrink-0 items-center justify-between border-b border-outline px-gutter-lg py-gutter-md">
        <h2
          id="rx-details-title"
          className="text-headline-md font-semibold text-on-surface"
        >
          Prescription Details
        </h2>
        <button
          type="button"
          aria-label="Close prescription details"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-gutter-md overflow-y-auto p-gutter-lg print:block">
        <div className="rounded border border-outline bg-surface-container-low p-gutter-md">
          <div className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-outline pb-3">
            <div>
              <p className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
                {prescription.id}
              </p>
              <p className="text-headline-md font-semibold text-on-surface">
                {prescription.patientName}
              </p>
              <p className="text-body-sm text-on-surface-variant">
                {prescription.patientId} · Visit{" "}
                {prescription.appointmentLabel || "—"} · {prescription.dateLabel}
              </p>
            </div>
            <PrescriptionStatusBadge status={prescription.status} />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <DetailBlock label="Diagnosis" value={prescription.diagnosis} />
            <DetailBlock
              label="Prescribing Physician"
              value="Dr. Sarah Jenkins · Speed 24/7 Cardiology Clinic"
            />
          </div>
        </div>

        <div className="rounded border border-outline bg-surface-container-low p-gutter-md">
          <h3 className="mb-3 text-title-md font-semibold text-on-surface">
            Medicines
          </h3>
          <div className="flex flex-col gap-gutter-sm">
            {prescription.medicines.map((med, index) => (
              <div
                key={`${med.name}-${index}`}
                className="rounded border border-outline bg-surface-container p-gutter-sm"
              >
                <p className="text-label-lg font-medium text-on-surface">
                  {index + 1}. {med.name} · {med.dosage}
                </p>
                <p className="text-body-sm text-on-surface-variant">
                  {med.frequency} · {med.duration} · Qty {med.qty} · {med.timing}
                  {med.notes ? ` · ${med.notes}` : ""}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <DetailBlock label="Patient Instructions" value={prescription.instructions} />
          <DetailBlock label="Follow-up" value={prescription.followup} />
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface"
        >
          Close
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
        >
          <Printer className="h-4 w-4" aria-hidden />
          Print A4 Prescription
        </button>
      </div>
    </div>
  );
}

function DetailBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
        {label}
      </span>
      <p className="text-body-md text-on-surface">{value}</p>
    </div>
  );
}