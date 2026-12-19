"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { fetchDoctorPatientDetail } from "@/lib/api/doctor-patients";
import {
  createEmptyMedicine,
  type PanelPrescription,
  type PrescriptionFormSubmit,
  type PrescriptionMedicine,
} from "@/lib/dashboard/mock-prescriptions-data";

export type PrescriptionPatientOption = {
  patientKey: string;
  displayId: string;
  name: string;
};

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatVisitLabel(
  bookingId: string,
  appointmentDate: string,
): string {
  const parsed = Date.parse(`${appointmentDate}T12:00:00`);
  const dateLabel = Number.isNaN(parsed)
    ? appointmentDate
    : new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }).format(new Date(parsed));
  return `${bookingId} (${dateLabel})`;
}

export function PrescriptionFormPanel({
  editing,
  patients,
  patientsLoading,
  saving,
  onClose,
  onSaveDraft,
  onIssueRequest,
}: {
  editing: PanelPrescription | null;
  patients: PrescriptionPatientOption[];
  patientsLoading: boolean;
  saving: boolean;
  onClose: () => void;
  onSaveDraft: (payload: PrescriptionFormSubmit) => void;
  onIssueRequest: (payload: PrescriptionFormSubmit) => void;
}) {
  const [patientKey, setPatientKey] = useState("");
  const [appointmentId, setAppointmentId] = useState("");
  const [visitOptions, setVisitOptions] = useState<
    { id: string; label: string }[]
  >([]);
  const [visitsLoading, setVisitsLoading] = useState(false);
  const [date, setDate] = useState(todayIsoDate());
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
    if (!editing) {
      setPatientKey("");
      setAppointmentId("");
      setVisitOptions([]);
      setDate(todayIsoDate());
      setDiagnosis("");
      setInstructions("");
      setFollowup("");
      setMedicines([createEmptyMedicine()]);
      setShowError(false);
      return;
    }
    setPatientKey(editing.patientKey);
    setAppointmentId(editing.appointmentId);
    setDate(editing.date);
    setDiagnosis(editing.diagnosis);
    setInstructions(editing.instructions);
    setFollowup(editing.followup);
    setMedicines(
      editing.medicines.length ? editing.medicines : [createEmptyMedicine()],
    );
    setShowError(false);
  }, [editing]);

  useEffect(() => {
    if (!patientKey) {
      setVisitOptions([]);
      setAppointmentId("");
      return;
    }

    let cancelled = false;
    async function loadVisits() {
      setVisitsLoading(true);
      const result = await fetchDoctorPatientDetail(patientKey);
      if (cancelled) return;
      if (result.kind === "success") {
        const options = result.data.visits.map((visit) => ({
          id: visit.id,
          label: formatVisitLabel(visit.bookingId, visit.appointmentDate),
        }));
        setVisitOptions(options);
        setAppointmentId((current) => {
          if (current && options.some((option) => option.id === current)) {
            return current;
          }
          if (
            editing?.patientKey === patientKey &&
            editing.appointmentId &&
            options.some((option) => option.id === editing.appointmentId)
          ) {
            return editing.appointmentId;
          }
          return options[0]?.id ?? "";
        });
      } else {
        setVisitOptions([]);
        setAppointmentId("");
      }
      setVisitsLoading(false);
    }
    void loadVisits();
    return () => {
      cancelled = true;
    };
  }, [patientKey, editing]);

  function selectedPatientName(): string {
    const match = patients.find((p) => p.patientKey === patientKey);
    if (match) return match.name;
    return editing?.patientName ?? "";
  }

  function buildPayload(): PrescriptionFormSubmit | null {
    const patientName = selectedPatientName();
    const validMeds = medicines.filter(
      (med) => med.name.trim() && med.dosage.trim(),
    );
    if (!patientKey || !patientName || validMeds.length === 0) return null;

    return {
      recordId: editing?.recordId,
      patientKey,
      patientName,
      appointmentId,
      date,
      diagnosis: diagnosis.trim() || "Clinical diagnosis pending",
      instructions: instructions.trim(),
      followup: followup.trim(),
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
            disabled={saving}
            className="flex h-8 w-8 items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface disabled:opacity-50"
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
                disabled={Boolean(editing) || patientsLoading || saving}
                onChange={(e) => setPatientKey(e.target.value)}
                className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60"
              >
                <option value="">
                  {patientsLoading ? "Loading patients…" : "Select a patient…"}
                </option>
                {patients.map((patient) => (
                  <option key={patient.patientKey} value={patient.patientKey}>
                    {patient.name} ({patient.displayId})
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
                disabled={!patientKey || visitsLoading || saving}
                onChange={(e) => setAppointmentId(e.target.value)}
                className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60"
              >
                {visitsLoading ? (
                  <option value="">Loading visits…</option>
                ) : visitOptions.length === 0 ? (
                  <option value="">No visits (optional)</option>
                ) : (
                  visitOptions.map((visit) => (
                    <option key={visit.id} value={visit.id}>
                      {visit.label}
                    </option>
                  ))
                )}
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
                disabled={saving}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60"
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
              disabled={saving}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g., Essential Hypertension, Hyperlipidemia"
              className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60"
            />
          </div>

          <MedicinesBlock
            medicines={medicines}
            disabled={saving}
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
                disabled={saving}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Low-sodium diet, avoid grapefruit..."
                className="mt-1 w-full rounded border border-outline bg-surface-container-low p-2.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60"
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
                disabled={saving}
                onChange={(e) => setFollowup(e.target.value)}
                placeholder="e.g., Return to clinic in 4 weeks with BP log..."
                className="mt-1 w-full rounded border border-outline bg-surface-container-low p-2.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>
        </form>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-gutter-sm border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface disabled:opacity-50"
          >
            Cancel
          </button>
          <div className="flex items-center gap-gutter-sm">
            {saving ? (
              <Loader2
                className="h-5 w-5 animate-spin text-primary"
                aria-label="Saving"
              />
            ) : null}
            <button
              type="button"
              onClick={() => validateAndSubmit(false)}
              disabled={saving}
              className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => validateAndSubmit(true)}
              disabled={saving}
              className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal disabled:opacity-50"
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
  disabled,
  onUpdate,
  onAdd,
}: {
  medicines: PrescriptionMedicine[];
  disabled: boolean;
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
          disabled={disabled}
          className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-primary hover:bg-surface-container-low disabled:opacity-50"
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
              disabled={disabled}
              onChange={(v) => onUpdate(index, "name", v)}
              placeholder="Lisinopril"
            />
            <MedField
              label="Dosage"
              value={med.dosage}
              disabled={disabled}
              onChange={(v) => onUpdate(index, "dosage", v)}
              placeholder="10 mg"
            />
            <MedField
              label="Frequency"
              value={med.frequency}
              disabled={disabled}
              onChange={(v) => onUpdate(index, "frequency", v)}
              placeholder="Once daily"
            />
            <MedField
              label="Duration"
              value={med.duration}
              disabled={disabled}
              onChange={(v) => onUpdate(index, "duration", v)}
              placeholder="30 days"
            />
            <MedField
              label="Quantity"
              value={med.qty}
              disabled={disabled}
              onChange={(v) => onUpdate(index, "qty", v)}
              placeholder="30"
            />
            <MedField
              label="Timing"
              value={med.timing}
              disabled={disabled}
              onChange={(v) => onUpdate(index, "timing", v)}
              placeholder="Before food"
            />
            <div className="sm:col-span-2">
              <MedField
                label="Notes"
                value={med.notes}
                disabled={disabled}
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
  disabled,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  disabled?: boolean;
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
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-0.5 w-full rounded border border-outline bg-surface-container px-2.5 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none disabled:opacity-60"
      />
    </div>
  );
}