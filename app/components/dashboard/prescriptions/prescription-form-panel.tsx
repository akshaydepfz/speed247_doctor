"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  createEmptyMedicine,
  formatPrescriptionDateLabel,
  generatePrescriptionId,
  type PanelPrescription,
  type PrescriptionMedicine,
} from "@/lib/dashboard/mock-prescriptions-data";
import { PANEL_PATIENTS } from "@/lib/dashboard/mock-patients-data";

const VISIT_OPTIONS = [
  { id: "APT-8842", label: "APT-8842 (Dec 15, 2026)" },
  { id: "APT-8855", label: "APT-8855 (Dec 18, 2026)" },
  { id: "APT-8810", label: "APT-8810 (Dec 12, 2026)" },
];

export type PrescriptionFormSubmit = Omit<
  PanelPrescription,
  "id" | "dateLabel" | "daysAgo"
> & { id?: string };

export function PrescriptionFormPanel({
  editing,
  allPrescriptions,
  onClose,
  onSaveDraft,
  onIssueRequest,
}: {
  editing: PanelPrescription | null;
  allPrescriptions: PanelPrescription[];
  onClose: () => void;
  onSaveDraft: (payload: PrescriptionFormSubmit) => void;
  onIssueRequest: (payload: PrescriptionFormSubmit) => void;
}) {
  const [patientKey, setPatientKey] = useState("");
  const [appointmentId, setAppointmentId] = useState(VISIT_OPTIONS[0].id);
  const [date, setDate] = useState("2026-12-18");
  const [diagnosis, setDiagnosis] = useState("");
  const [instructions, setInstructions] = useState("");
  const [followup, setFollowup] = useState("");
  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([
    createEmptyMedicine(),
  ]);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!editing) return;
    setPatientKey(`${editing.patientId}|${editing.patientName}`);
    setAppointmentId(editing.appointmentId);
    setDate(editing.date);
    setDiagnosis(editing.diagnosis);
    setInstructions(editing.instructions);
    setFollowup(editing.followup);
    setMedicines(
      editing.medicines.length
        ? editing.medicines
        : [createEmptyMedicine()],
    );
    setShowError(false);
  }, [editing]);

  function buildPayload(): PrescriptionFormSubmit | null {
    if (!patientKey) return null;
    const [patientId, patientName] = patientKey.split("|");
    const validMeds = medicines.filter(
      (med) => med.name.trim() && med.dosage.trim(),
    );
    if (!patientId || !patientName || validMeds.length === 0) return null;

    return {
      id: editing?.id ?? generatePrescriptionId(allPrescriptions),
      patientId,
      patientName,
      appointmentId,
      date,
      diagnosis: diagnosis.trim() || "Clinical diagnosis pending",
      instructions: instructions.trim(),
      followup: followup.trim(),
      status: "Draft",
      medicines: validMeds,
    };
  }

  function validateAndSubmit(issue: boolean) {
    const payload = buildPayload();
    if (!payload) {
      setShowError(true);
      return;
    }
    setShowError(false);
    if (issue) {
      onIssueRequest(payload);
    } else {
      onSaveDraft(payload);
    }
  }

  function updateMedicine(
    index: number,
    field: keyof PrescriptionMedicine,
    value: string,
  ) {
    setMedicines((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  }

  return (
  <>
    <button
      type="button"
      aria-label="Close prescription form backdrop"
      className="fixed inset-0 z-40 bg-dark-teal/40"
      onClick={onClose}
    />
    <aside
      role="dialog"
      aria-modal
      aria-labelledby="rx-form-title"
      className="fixed top-0 right-0 z-50 flex h-full w-full max-w-2xl flex-col border-l border-outline bg-surface-container shadow-lg"
    >
      <div className="flex items-center justify-between border-b border-outline px-gutter-lg py-gutter-md">
        <h2
          id="rx-form-title"
          className="text-headline-md font-semibold text-on-surface"
        >
          {editing ? "Edit Prescription" : "Create Prescription"}
        </h2>
        <button
          type="button"
          aria-label="Close form"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <form
        className="flex min-h-0 flex-1 flex-col gap-gutter-md overflow-y-auto p-gutter-lg"
        onSubmit={(e) => e.preventDefault()}
      >
        {showError ? (
          <div
            role="alert"
            className="rounded border border-error/30 bg-error-container px-3 py-2 text-body-sm text-on-error-container"
          >
            Please select a patient and add at least one medicine with a valid
            name and dosage.
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
          <div>
            <label
              htmlFor="form-patient-select"
              className="text-label-lg font-medium text-on-surface"
            >
              Patient
            </label>
            <select
              id="form-patient-select"
              value={patientKey}
              onChange={(e) => setPatientKey(e.target.value)}
              className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
            >
              <option value="">Select a patient...</option>
              {PANEL_PATIENTS.map((patient) => (
                <option
                  key={patient.id}
                  value={`${patient.id}|${patient.name}`}
                >
                  {patient.name} ({patient.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="form-apt-select"
              className="text-label-lg font-medium text-on-surface"
            >
              Related Clinic Visit
            </label>
            <select
              id="form-apt-select"
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
              className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
            >
              {VISIT_OPTIONS.map((visit) => (
                <option key={visit.id} value={visit.id}>
                  {visit.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="form-rx-date"
              className="text-label-lg font-medium text-on-surface"
            >
              Prescription Date
            </label>
            <input
              id="form-rx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="form-diagnosis"
            className="text-label-lg font-medium text-on-surface"
          >
            Diagnosis / Clinical Notes
          </label>
          <input
            id="form-diagnosis"
            type="text"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="e.g., Essential Hypertension, Hyperlipidemia"
            className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>

        <MedicinesBlock
          medicines={medicines}
          onUpdate={updateMedicine}
          onAdd={() => setMedicines((rows) => [...rows, createEmptyMedicine()])}
        />

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div>
            <label
              htmlFor="form-instructions"
              className="text-label-lg font-medium text-on-surface"
            >
              Patient & Dietary Instructions
            </label>
            <textarea
              id="form-instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Low-sodium diet, avoid grapefruit..."
              className="mt-1 w-full rounded border border-outline bg-surface-container-low p-2.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="form-followup"
              className="text-label-lg font-medium text-on-surface"
            >
              Follow-up Recommendations
            </label>
            <textarea
              id="form-followup"
              rows={2}
              value={followup}
              onChange={(e) => setFollowup(e.target.value)}
              placeholder="e.g., Return to clinic in 4 weeks with BP log..."
              className="mt-1 w-full rounded border border-outline bg-surface-container-low p-2.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>
      </form>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-gutter-sm border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface"
        >
          Cancel
        </button>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => validateAndSubmit(false)}
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => validateAndSubmit(true)}
            className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
          >
            Issue Prescription
          </button>
        </div>
      </div>
    </aside>
  </>
  );
}

function MedicinesBlock({
  medicines,
  onUpdate,
  onAdd,
}: {
  medicines: PrescriptionMedicine[];
  onUpdate: (index: number, field: keyof PrescriptionMedicine, value: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <span className="text-title-md font-semibold text-on-surface">
          Medicines
        </span>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-primary hover:bg-surface-container-low"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add Medicine
        </button>
      </div>
      <div className="flex flex-col gap-gutter-sm">
        {medicines.map((med, index) => (
          <div
            key={`med-row-${index}`}
            className="grid grid-cols-1 gap-2 rounded border border-outline bg-surface-container-low p-gutter-sm sm:grid-cols-2"
          >
            <MedField
              label="Medicine Name"
              value={med.name}
              onChange={(v) => onUpdate(index, "name", v)}
              placeholder="Lisinopril"
            />
            <MedField
              label="Dosage"
              value={med.dosage}
              onChange={(v) => onUpdate(index, "dosage", v)}
              placeholder="10 mg"
            />
            <MedField
              label="Frequency"
              value={med.frequency}
              onChange={(v) => onUpdate(index, "frequency", v)}
              placeholder="Once daily"
            />
            <MedField
              label="Duration"
              value={med.duration}
              onChange={(v) => onUpdate(index, "duration", v)}
              placeholder="30 days"
            />
            <MedField
              label="Quantity"
              value={med.qty}
              onChange={(v) => onUpdate(index, "qty", v)}
              placeholder="30"
            />
            <MedField
              label="Timing"
              value={med.timing}
              onChange={(v) => onUpdate(index, "timing", v)}
              placeholder="Before food"
            />
            <div className="sm:col-span-2">
              <MedField
                label="Notes"
                value={med.notes}
                onChange={(v) => onUpdate(index, "notes", v)}
                placeholder="Optional clinical notes"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MedField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-label-sm font-medium text-on-surface-variant">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-0.5 w-full rounded border border-outline bg-surface-container px-2.5 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none"
      />
    </div>
  );
}

export function upsertPrescriptionFromForm(
  items: PanelPrescription[],
  payload: PrescriptionFormSubmit,
  status: "Draft" | "Issued",
): PanelPrescription[] {
  const next: PanelPrescription = {
    ...payload,
    id: payload.id ?? generatePrescriptionId(items),
    status,
    dateLabel: formatPrescriptionDateLabel(payload.date),
    daysAgo: payload.date === "2026-12-18" ? 0 : 3,
  };

  const exists = items.some((rx) => rx.id === next.id);
  if (exists) {
    return items.map((rx) => (rx.id === next.id ? next : rx));
  }
  return [next, ...items];
}