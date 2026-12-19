"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { FileText, Loader2, Lock, Mail, MapPin, Phone, X } from "lucide-react";
import { fetchDoctorPatientDetail } from "@/lib/api/doctor-patients";
import { mapDetailToPanelPatient } from "@/lib/dashboard/doctor-patient-mapper";
import type { PanelPatient } from "@/lib/dashboard/mock-patients-data";
import { PatientStatusBadge } from "./patient-status-badge";

const TABS = [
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
  const [tab, setTab] = useState<DrawerTab>("visits");
  const [record, setRecord] = useState<PanelPatient>(patient);
  const [loadingDetail, setLoadingDetail] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setRecord(patient);
    setLoadingDetail(true);
    void (async () => {
      const result = await fetchDoctorPatientDetail(patient.id);
      if (cancelled) return;
      if (result.kind === "success") {
        setRecord(mapDetailToPanelPatient(result.data));
      }
      setLoadingDetail(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [patient]);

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
          <DrawerHeader patient={record} onClose={onClose} />
          <ContactStrip patient={record} />
          <TabBar tab={tab} onTabChange={setTab} />
          <div className="flex flex-col gap-gutter-lg p-gutter-lg">
            {loadingDetail ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
                <p className="text-body-sm text-on-surface-variant">
                  Loading visit history…
                </p>
              </div>
            ) : null}
            {!loadingDetail && tab === "visits" ? (
              <VisitsTab patient={record} />
            ) : null}
            {!loadingDetail && tab === "prescriptions" ? (
              <PrescriptionsTab patient={record} />
            ) : null}
            {!loadingDetail && tab === "documents" ? (
              <DocumentsTab patient={record} />
            ) : null}
            {!loadingDetail && tab === "notes" ? (
              <NotesTab patient={record} />
            ) : null}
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
            href={`/patients/${encodeURIComponent(record.id)}`}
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
              {patient.displayId ?? patient.id}
            </span>
            <span className="text-outline-strong">·</span>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              {patient.age} yrs · {patient.gender}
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
          {patient.address !== "—" ? patient.address : "Address on file at booking"}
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

function VisitsTab({ patient }: { patient: PanelPatient }) {
  if (patient.visits.length === 0) {
    return <EmptyTab message="No clinic visits on record yet." />;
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
            href={`/appointments/${encodeURIComponent(visit.id)}`}
            className="mt-2 inline-block font-[family-name:var(--font-jetbrains-mono)] text-label-sm font-medium text-primary hover:text-secondary"
          >
            {visit.bookingId ?? visit.id}
          </Link>
        </div>
      ))}
    </InputColumn>
  );
}

function PrescriptionsTab({ patient }: { patient: PanelPatient }) {
  if (patient.prescriptions.length === 0) {
    return <EmptyTab message="No prescriptions issued yet. Completed visits with uploaded prescriptions appear on the appointment." />;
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
    return <EmptyTab message="No documents on file. Patient uploads appear on individual appointments." />;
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
  if (patient.notes.length === 0) {
    return (
      <InputColumn>
        <div className="flex items-center gap-2 rounded border border-outline bg-surface-container-low p-3">
          <Lock className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span className="text-body-sm text-on-surface-variant">
            Notes you add when completing an appointment appear here for this patient.
          </span>
        </div>
        <EmptyTab message="No doctor notes yet. Mark a visit completed with notes to see them here." />
      </InputColumn>
    );
  }
  return (
    <InputColumn>
      <div className="flex items-center gap-2 rounded border border-outline bg-surface-container-low p-3">
        <Lock className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span className="text-body-sm text-on-surface-variant">
          From completed clinic appointments (completion notes).
        </span>
      </div>
      {patient.notes.map((note) => (
        <div
          key={`${note.date}-${note.author}-${note.text.slice(0, 24)}`}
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