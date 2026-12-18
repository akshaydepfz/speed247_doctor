"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";
import { FileText, Lock, Mail, MapPin, Phone, X } from "lucide-react";
import type { PanelPatient } from "@/lib/dashboard/mock-patients-data";
import { PatientStatusBadge } from "./patient-status-badge";

const TABS = [
  { id: "overview", label: "Medical Overview" },
  { id: "visits", label: "Clinic Visits" },
  { id: "prescriptions", label: "Prescriptions" },
  { id: "documents", label: "Documents" },
  { id: "notes", label: "Doctor's Notes" },
] as const;

type DrawerTab = (typeof TABS)[number]["id"];

export function PatientProfileDrawer({
  patient,
  onClose,
}: {
  patient: PanelPatient;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<DrawerTab>("overview");

  return (
    <>
      <button
        type="button"
        aria-label="Close patient profile backdrop"
        className="fixed inset-0 z-40 bg-dark-teal/40"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal
        aria-labelledby="drawer-patient-name"
        className="fixed top-0 right-0 z-50 flex min-h-screen w-full max-w-2xl flex-col border-l border-outline bg-surface-container shadow-lg"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <DrawerHeader patient={patient} onClose={onClose} />
          <ContactStrip patient={patient} />
          <TabBar tab={tab} onTabChange={setTab} />
          <div className="flex flex-col gap-gutter-lg p-gutter-lg">
            {tab === "overview" ? <OverviewTab patient={patient} /> : null}
            {tab === "visits" ? <VisitsTab patient={patient} /> : null}
            {tab === "prescriptions" ? (
              <PrescriptionsTab patient={patient} />
            ) : null}
            {tab === "documents" ? <DocumentsTab patient={patient} /> : null}
            {tab === "notes" ? <NotesTab patient={patient} /> : null}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline bg-surface-container-low p-gutter-md">
          <button
            type="button"
            className="rounded border border-outline bg-surface-container px-3 py-2 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
          >
            Schedule Visit
          </button>
          <Link
            href={`/patients/${patient.id}`}
            className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
          >
            View Full Patient Profile
          </Link>
        </footer>
      </aside>
    </>
  );
}

function DrawerHeader({
  patient,
  onClose,
}: {
  patient: PanelPatient;
  onClose: () => void;
}) {
  return (
    <div className="sticky top-0 z-10 flex items-start justify-between gap-gutter-md border-b border-outline bg-surface-container px-gutter-lg py-gutter-md">
      <div className="flex min-w-0 items-center gap-gutter-md">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-title-md font-semibold text-on-primary">
          {patient.initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h2
              id="drawer-patient-name"
              className="truncate text-headline-md font-semibold text-on-surface"
            >
              {patient.name}
            </h2>
            <PatientStatusBadge status={patient.status} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
              {patient.id}
            </span>
            <span className="text-outline-strong">·</span>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              {patient.age} yrs · {patient.gender} · {patient.bloodGroup}
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label="Close patient profile"
        className="flex h-8 w-8 items-center justify-center rounded border border-outline bg-surface-container text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
        onClick={onClose}
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

function ContactStrip({ patient }: { patient: PanelPatient }) {
  return (
    <div className="grid grid-cols-1 gap-gutter-sm border-b border-outline bg-surface-container-low px-gutter-lg py-3 sm:grid-cols-3">
      <div className="flex min-w-0 items-center gap-2">
        <Phone className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
        <span className="truncate text-body-sm text-on-surface tabular-nums">
          {patient.phone}
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <Mail className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
        <span className="truncate text-body-sm text-on-surface">{patient.email}</span>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
        <span className="truncate text-body-sm text-on-surface">
          {patient.address}
        </span>
      </div>
    </div>
  );
}

function TabBar({
  tab,
  onTabChange,
}: {
  tab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
}) {
  return (
    <div
      className="flex items-center gap-gutter-md overflow-x-auto border-b border-outline px-gutter-lg"
      role="tablist"
      aria-label="Patient record sections"
    >
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={tab === item.id}
          onClick={() => onTabChange(item.id)}
          className={`border-b-2 py-3 text-label-lg font-medium whitespace-nowrap transition-colors ${
            tab === item.id
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function OverviewTab({ patient }: { patient: PanelPatient }) {
  return (
    <InputColumn>
      <OverviewGrid patient={patient} />
      <VitalsBlock patient={patient} />
      <div className="flex flex-col gap-gutter-xs rounded border border-outline bg-surface-container p-gutter-md">
        <span className="text-title-md font-semibold text-on-surface">
          Active Medications
        </span>
        <p className="text-body-sm text-on-surface-variant">{patient.medications}</p>
      </div>
    </InputColumn>
  );
}

function OverviewGrid({ patient }: { patient: PanelPatient }) {
  return (
    <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
      <InfoCard label="Allergies" value={patient.allergies} />
      <InfoCard label="Chronic Conditions" value={patient.conditions} />
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded border border-outline bg-surface-container-low p-gutter-md">
      <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
        {label}
      </span>
      <span className="text-body-md text-on-surface">{value}</span>
    </div>
  );
}

function VitalsBlock({ patient }: { patient: PanelPatient }) {
  return (
    <div className="flex flex-col gap-gutter-sm rounded border border-outline bg-surface-container p-gutter-md">
      <div className="flex items-center justify-between">
        <span className="text-title-md font-semibold text-on-surface">
          Last Clinic Vitals
        </span>
        <span className="text-body-sm text-on-surface-variant tabular-nums">
          Recorded {patient.vitals.date}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-gutter-sm pt-1 sm:grid-cols-4">
        {[
          ["Blood Pressure", patient.vitals.bp],
          ["Heart Rate", patient.vitals.hr],
          ["SpO2", patient.vitals.spo2],
          ["BMI", patient.vitals.bmi],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col rounded border border-outline bg-surface-container-low p-2.5"
          >
            <span className="text-label-sm font-semibold text-on-surface-variant">
              {label}
            </span>
            <span className="text-title-md font-semibold text-on-surface tabular-nums">
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VisitsTab({ patient }: { patient: PanelPatient }) {
  if (patient.visits.length === 0) {
    return <EmptyTab message="No clinic visits on record." />;
  }
  return (
    <InputColumn>
      {patient.visits.map((visit) => (
        <div
          key={visit.id}
          className="rounded border border-outline bg-surface-container-low p-gutter-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-lg font-medium text-on-surface">
              {visit.date} · {visit.time}
            </span>
            <span className="text-label-sm font-semibold text-secondary">
              {visit.status}
            </span>
          </div>
          <p className="mt-1 text-body-sm text-on-surface-variant">{visit.reason}</p>
          <Link
            href={`/appointments/${visit.id}`}
            className="mt-2 inline-block text-label-sm font-medium text-primary hover:text-secondary"
          >
            {visit.id}
          </Link>
        </div>
      ))}
    </InputColumn>
  );
}

function PrescriptionsTab({ patient }: { patient: PanelPatient }) {
  if (patient.prescriptions.length === 0) {
    return <EmptyTab message="No active prescriptions." />;
  }
  return (
    <InputColumn>
      {patient.prescriptions.map((rx) => (
        <div
          key={`${rx.name}-${rx.date}`}
          className="rounded border border-outline p-gutter-md"
        >
          <div className="text-label-lg font-medium text-on-surface">{rx.name}</div>
          <p className="text-body-sm text-on-surface-variant">{rx.sig}</p>
          <p className="mt-1 text-label-sm text-on-surface-variant tabular-nums">
            Issued {rx.date}
          </p>
        </div>
      ))}
    </InputColumn>
  );
}

function DocumentsTab({ patient }: { patient: PanelPatient }) {
  if (patient.documents.length === 0) {
    return <EmptyTab message="No documents uploaded." />;
  }
  return (
    <InputColumn>
      {patient.documents.map((doc) => (
        <div
          key={doc.title}
          className="flex items-center justify-between gap-gutter-sm rounded border border-outline p-gutter-md"
        >
          <div className="flex min-w-0 items-center gap-gutter-sm">
            <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <div className="truncate text-label-lg font-medium text-on-surface">
                {doc.title}
              </div>
              <div className="text-body-sm text-on-surface-variant tabular-nums">
                {doc.date} · {doc.size}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="shrink-0 text-label-sm font-medium text-primary"
          >
            Open
          </button>
        </div>
      ))}
    </InputColumn>
  );
}

function NotesTab({ patient }: { patient: PanelPatient }) {
  return (
    <InputColumn>
      <div className="flex items-center gap-2 rounded border border-outline bg-surface-container-low p-3">
        <Lock className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span className="text-body-sm text-on-surface-variant">
          Private clinical notes visible only to authorized care team members.
        </span>
      </div>
      {patient.notes.map((note) => (
        <div
          key={`${note.date}-${note.author}`}
          className="rounded border border-outline p-gutter-md"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-label-lg font-medium text-on-surface">
              {note.author}
            </span>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              {note.date}
            </span>
          </div>
          <p className="mt-2 text-body-sm text-on-surface">{note.text}</p>
        </div>
      ))}
    </InputColumn>
  );
}

function EmptyTab({ message }: { message: string }) {
  return (
    <p className="rounded border border-dashed border-outline p-gutter-lg text-center text-body-sm text-on-surface-variant">
      {message}
    </p>
  );
}

function InputColumn({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-gutter-md">{children}</div>;
}