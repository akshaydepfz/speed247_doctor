"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { fetchDoctorPatientDetail } from "@/lib/api/doctor-patients";
import { mapDetailToPatientProfile } from "@/lib/dashboard/doctor-patient-mapper";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarDays,
  CalendarX,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FilePlus,
  FileText,
  History,
  Image as ImageIcon,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Pill,
  Save,
  XCircle,
} from "lucide-react";
import type { AppointmentListStatus } from "@/lib/dashboard/mock-appointments-data";
import {
  createClinicalNote,
  getPatientProfile,
  type PatientProfile,
  type PatientProfileAppointment,
} from "@/lib/dashboard/patient-profile-data";
import type { PatientNote } from "@/lib/dashboard/mock-patients-data";
import { AppointmentStatusBadge } from "../appointment-status-badge";
import { PatientStatusBadge } from "./patient-status-badge";

function statusHeaderLabel(status: PatientProfile["status"]): string {
  if (status === "Active") return "Active Patient";
  if (status === "Follow-up Due") return "Follow-up Due";
  return "Inactive Patient";
}

export function PatientProfileContent({ patientId }: { patientId: string }) {
  const [baseProfile, setBaseProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notes, setNotes] = useState<PatientNote[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [aptStatus, setAptStatus] = useState<string>("all");
  const [aptDate, setAptDate] = useState<string>("all");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorPatientDetail(patientId);
    if (result.kind === "success") {
      const mapped = mapDetailToPatientProfile(result.data);
      setBaseProfile(mapped);
      setNotes(mapped.notes);
      setLoading(false);
      return;
    }
    if (result.code === "not_configured") {
      const mock = getPatientProfile(patientId);
      setBaseProfile(mock);
      setNotes(mock?.notes ?? []);
      setLoading(false);
      return;
    }
    if (result.code === "not_found") {
      const mock = getPatientProfile(patientId);
      setBaseProfile(mock);
      setNotes(mock?.notes ?? []);
      setLoading(false);
      return;
    }
    setBaseProfile(null);
    setLoadError(result.message);
    setLoading(false);
  }, [patientId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center gap-gutter-sm p-gutter-xl">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
        <p className="text-body-sm text-on-surface-variant">Loading patient…</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 text-label-lg font-medium text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to Patients
        </Link>
        <div className="rounded-md border border-outline bg-surface-container p-gutter-xl text-center">
          <h1 className="text-headline-md font-semibold text-on-surface">
            Could not load patient
          </h1>
          <p className="mt-2 text-body-sm text-on-surface-variant">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!baseProfile) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 text-label-lg font-medium text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to Patients
        </Link>
        <div className="rounded-md border border-outline bg-surface-container p-gutter-xl text-center">
          <h1 className="text-headline-md font-semibold text-on-surface">
            Patient not found
          </h1>
        </div>
      </main>
    );
  }

  const profile = { ...baseProfile, notes };

  const filteredAppointments = profile.appointmentHistory.filter((apt) => {
    if (aptStatus !== "all" && apt.status !== aptStatus) return false;
    if (aptDate === "90d" && apt.daysAgo > 90) return false;
    if (aptDate === "2026" && apt.year !== "2026") return false;
    return true;
  });

  function saveNote(event: FormEvent) {
    event.preventDefault();
    if (!noteDraft.trim()) return;
    setNotes((current) => [createClinicalNote(noteDraft), ...current]);
    setNoteDraft("");
  }

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
      <Link
        href="/patients"
        className="inline-flex items-center gap-1.5 text-label-lg font-medium text-on-surface-variant transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to Patients
      </Link>

      <ProfileHeader profile={profile} />
      <StatsRow profile={profile} />

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-gutter-lg xl:col-span-8">
          <PatientInfoSection profile={profile} />
          <MedicalHistorySection profile={profile} />
          <AppointmentHistorySection
            appointments={filteredAppointments}
            aptStatus={aptStatus}
            aptDate={aptDate}
            onStatusChange={setAptStatus}
            onDateChange={setAptDate}
          />
          <PrescriptionHistorySection profile={profile} />
          <DocumentsSection profile={profile} />
          <DoctorNotesSection
            notes={notes}
            noteDraft={noteDraft}
            onDraftChange={setNoteDraft}
            onSubmit={saveNote}
          />
        </div>

        <ProfileSidebar profile={profile} />
      </div>
    </main>
  );
}

function ProfileHeader({ profile }: { profile: PatientProfile }) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:flex-row lg:items-center lg:justify-between lg:p-gutter-lg">
      <div className="flex min-w-0 items-start gap-gutter-md sm:items-center">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-headline-md font-semibold text-on-primary">
          {profile.initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="text-headline-lg font-semibold text-on-surface">
              {profile.name}
            </h1>
            <span className="rounded border border-outline bg-surface-container-low px-2 py-0.5 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface tabular-nums">
              {profile.id}
            </span>
            <span className="inline-flex items-center rounded-full bg-success-container px-2 py-0.5 text-label-sm font-semibold text-on-success-container">
              {statusHeaderLabel(profile.status)}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-on-surface-variant">
            <span className="text-body-sm tabular-nums">
              {profile.age} yrs · {profile.gender}
            </span>
            <span className="inline-flex items-center gap-1 text-body-sm tabular-nums">
              <Phone className="h-3.5 w-3.5 text-primary" aria-hidden />
              {profile.phone}
            </span>
            <span className="inline-flex items-center gap-1 text-body-sm">
              <Mail className="h-3.5 w-3.5 text-primary" aria-hidden />
              {profile.email}
            </span>
            <span className="inline-flex items-center gap-1 text-body-sm">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden />
              {profile.address}
            </span>
            <span className="text-body-sm">
              Registered {profile.registeredDate}
            </span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-gutter-sm">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
        >
          <Pencil className="h-4 w-4 text-on-surface-variant" aria-hidden />
          Edit Patient
        </button>
        <a
          href="#doctor-notes-section"
          className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
        >
          <FilePlus className="h-4 w-4 text-on-surface-variant" aria-hidden />
          Add Patient Note
        </a>
        <a
          href="#appointment-history"
          className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
        >
          <Calendar className="h-4 w-4" aria-hidden />
          View Appointments
        </a>
      </div>
    </section>
  );
}

function StatsRow({ profile }: { profile: PatientProfile }) {
  const items = [
    {
      label: "Total Appointments",
      value: String(profile.stats.totalAppointments),
      hint: "Clinic visits",
      icon: CalendarDays,
      iconClass: "bg-primary-container text-on-primary-container",
    },
    {
      label: "Completed Appointments",
      value: String(profile.stats.completed),
      hint: profile.stats.completionRate,
      icon: CheckCircle2,
      iconClass: "bg-secondary-container text-on-secondary-container",
    },
    {
      label: "Cancelled Appointments",
      value: String(profile.stats.cancelled),
      hint: "Prior 12 mos",
      icon: XCircle,
      iconClass: "bg-error-container text-on-error-container",
    },
    {
      label: "Last Visit",
      value: profile.stats.lastVisitLabel,
      hint: profile.stats.lastVisitAgo,
      icon: Clock,
      iconClass: "bg-success-container text-on-success-container",
      valueClass: "text-title-md",
    },
  ];

  return (
    <section
      aria-label="Patient Overview Statistics"
      className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-label-lg font-medium text-on-surface-variant">
              {item.label}
            </span>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded ${item.iconClass}`}
            >
              <item.icon className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span
              className={`font-semibold text-on-surface tabular-nums ${item.valueClass ?? "text-display-md"}`}
            >
              {item.value}
            </span>
            <span className="truncate text-body-sm text-on-surface-variant">
              {item.hint}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}

function PatientInfoSection({ profile }: { profile: PatientProfile }) {
  const left = [
    ["Full Name", profile.name],
    ["Date of Birth", profile.dateOfBirth],
    ["Gender", profile.gender],
    ["Blood Group", profile.bloodGroup],
  ] as const;
  const right = [
    ["Phone Number", profile.phone],
    ["Email Address", profile.email],
    ["Home Address", profile.address],
    ["Emergency Contact", profile.emergencyContact],
  ] as const;

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg">
      <SectionHeader
        title="Patient Information"
        subtitle="Demographics & Contact"
      />
      <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <FieldColumn fields={left} />
        <FieldColumn fields={right} />
      </div>
    </section>
  );
}

function FieldColumn({
  fields,
}: {
  fields: readonly (readonly [string, string])[];
}) {
  return (
    <div className="flex flex-col gap-3">
      {fields.map(([label, value]) => (
        <div key={label}>
          <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
            {label}
          </span>
          <p className="text-body-md text-on-surface">{value}</p>
        </div>
      ))}
    </div>
  );
}

function MedicalHistorySection({ profile }: { profile: PatientProfile }) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg">
      <SectionHeader
        title="Medical History"
        subtitle="Recorded Clinical Profile"
      />
      <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <div className="flex flex-col gap-2 rounded border border-outline bg-surface-container-low p-gutter-md">
          <SectionIconTitle icon={Activity} title="Medical Conditions" />
          {profile.conditionsDetailed.map((item) => (
            <div key={item.name} className="flex flex-col pt-1">
              <span className="text-label-lg font-medium text-on-surface">
                {item.name}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                {item.detail}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2 rounded border border-outline bg-surface-container-low p-gutter-md">
          <SectionIconTitle
            icon={AlertTriangle}
            title="Allergies"
            iconClass="text-warning"
          />
          {profile.allergiesDetailed.map((item) => (
            <div
              key={item.name}
              className="flex items-start justify-between gap-2 pt-1"
            >
              <div className="flex flex-col">
                <span className="text-label-lg font-medium text-on-surface">
                  {item.name}
                </span>
                <span className="text-body-sm text-on-surface-variant">
                  {item.reaction}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-warning-container px-2 py-0.5 text-label-sm font-semibold text-on-warning-container">
                {item.severity}
              </span>
            </div>
          ))}
        </div>
      </div>
      <MedBlock profile={profile} />
      <PrevHistoryBlock profile={profile} />
    </section>
  );
}

function SectionIconTitle({
  icon: Icon,
  title,
  iconClass = "text-primary",
}: {
  icon: typeof Activity;
  title: string;
  iconClass?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className={`h-4 w-4 ${iconClass}`} aria-hidden />
      <h3 className="text-title-md font-semibold text-on-surface">{title}</h3>
    </div>
  );
}

function MedBlock({ profile }: { profile: PatientProfile }) {
  return (
    <div className="flex flex-col gap-2 rounded border border-outline bg-surface-container-low p-gutter-md">
      <SectionIconTitle icon={Pill} title="Current Medications" iconClass="text-secondary" />
      <div className="grid grid-cols-1 gap-gutter-sm pt-1 sm:grid-cols-2">
        {profile.medicationsDetailed.map((med) => (
          <div
            key={med.name}
            className="flex flex-col gap-0.5 rounded border border-outline bg-surface-container p-2.5"
          >
            <span className="text-label-lg font-medium text-on-surface">
              {med.name}
            </span>
            <span className="text-body-sm text-on-surface-variant">{med.sig}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PrevHistoryBlock({ profile }: { profile: PatientProfile }) {
  return (
    <div className="flex flex-col gap-1.5 rounded border border-outline bg-surface-container-low p-gutter-md">
      <SectionIconTitle icon={History} title="Previous Medical History" />
      <p className="text-body-sm text-on-surface-variant">
        {profile.previousHistory}
      </p>
    </div>
  );
}

function AppointmentHistorySection({
  appointments,
  aptStatus,
  aptDate,
  onStatusChange,
  onDateChange,
}: {
  appointments: PatientProfileAppointment[];
  aptStatus: string;
  aptDate: string;
  onStatusChange: (value: string) => void;
  onDateChange: (value: string) => void;
}) {
  return (
    <section
      id="appointment-history"
      className="flex flex-col rounded-md border border-outline bg-surface-container"
    >
      <div className="flex flex-col gap-gutter-sm border-b border-outline p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Appointment History
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Clinic visits recorded for this patient
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="Filter appointments by status"
            value={aptStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select
            aria-label="Filter appointments by date range"
            value={aptDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">All Dates</option>
            <option value="90d">Last 90 Days</option>
            <option value="2026">Year 2026</option>
          </select>
        </div>
      </div>

      {appointments.length === 0 ? (
        <div className="flex flex-col items-center gap-2 p-gutter-lg text-center">
          <CalendarX className="h-5 w-5 text-on-surface-variant" aria-hidden />
          <p className="text-body-sm text-on-surface-variant">
            No clinic appointments match the selected filters.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline bg-surface-container-low">
                  {[
                    "Appointment ID",
                    "Date",
                    "Time",
                    "Reason for Visit",
                    "Status",
                    "Fee",
                    "Actions",
                  ].map((label, index) => (
                    <th
                      key={label}
                      scope="col"
                      className={`px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase ${index === 6 ? "text-right" : ""}`}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {appointments.map((apt) => (
                  <AppointmentRow key={apt.id} apt={apt} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-outline md:hidden">
            {appointments.map((apt) => (
              <div key={apt.id} className="flex flex-col gap-2 p-gutter-md">
                <AptMobileHeader apt={apt} />
                <p className="text-body-sm text-on-surface-variant">{apt.reason}</p>
                <Link
                  href={`/appointments/${apt.id}`}
                  className="text-label-sm font-medium text-primary"
                >
                  View Details
                </Link>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function AppointmentRow({ apt }: { apt: PatientProfileAppointment }) {
  return (
    <tr className="transition-colors hover:bg-surface-container-low">
      <td className="px-gutter-md py-3 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
        {apt.id}
      </td>
      <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums whitespace-nowrap">
        {apt.date}
      </td>
      <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
        {apt.time}
      </td>
      <td className="max-w-[220px] px-gutter-md py-3 text-body-sm text-on-surface-variant">
        <span className="line-clamp-2">{apt.reason}</span>
      </td>
      <td className="px-gutter-md py-3">
        <AppointmentStatusBadge status={apt.status as AppointmentListStatus} />
      </td>
      <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
        {apt.fee}
      </td>
      <td className="px-gutter-md py-3 text-right">
        <Link
          href={`/appointments/${apt.id}`}
          className="text-label-lg font-medium text-primary hover:text-secondary"
        >
          View Details
        </Link>
      </td>
    </tr>
  );
}

function AptMobileHeader({ apt }: { apt: PatientProfileAppointment }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary">
        {apt.id}
      </span>
      <AppointmentStatusBadge status={apt.status as AppointmentListStatus} />
    </div>
  );
}

function PrescriptionHistorySection({ profile }: { profile: PatientProfile }) {
  return (
    <section
      id="prescription-history"
      className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg"
    >
      <SectionHeader
        title="Prescription History"
        subtitle="Clinic-issued prescriptions linked to visits"
      />
      <div className="flex flex-col gap-gutter-sm">
        {profile.prescriptionHistory.map((rx) => (
          <div
            key={rx.id}
            className="flex flex-col justify-between gap-gutter-sm rounded border border-outline bg-surface-container-low p-gutter-md sm:flex-row sm:items-center"
          >
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
                  {rx.id}
                </span>
                <span className="text-outline-strong">·</span>
                <span className="text-body-sm text-on-surface-variant tabular-nums">
                  {rx.date} · Visit {rx.visitId}
                </span>
              </div>
              <span className="text-label-lg font-medium text-on-surface">
                {rx.summary}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                Prescribed by {rx.prescriber}
              </span>
            </div>
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              <Eye className="h-3.5 w-3.5 text-primary" aria-hidden />
              View Prescription
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function DocumentsSection({ profile }: { profile: PatientProfile }) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg">
      <SectionHeader
        title="Medical Documents"
        subtitle="Lab reports, diagnostic imaging, and clinic records"
      />
      <div className="flex flex-col gap-gutter-sm">
        {profile.documentsDetailed.map((doc) => (
          <DocRow key={doc.title} doc={doc} />
        ))}
      </div>
    </section>
  );
}

function DocRow({
  doc,
}: {
  doc: PatientProfile["documentsDetailed"][number];
}) {
  return (
    <div className="flex flex-col justify-between gap-gutter-sm rounded border border-outline bg-surface-container-low p-gutter-md sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded ${
            doc.variant === "pdf"
              ? "bg-error-container text-on-error-container"
              : "bg-primary-container text-on-primary-container"
          }`}
        >
          {doc.variant === "pdf" ? (
            <FileText className="h-4 w-4" aria-hidden />
          ) : (
            <ImageIcon className="h-4 w-4" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <div className="truncate text-label-lg font-medium text-on-surface">
            {doc.title}
          </div>
          <div className="text-body-sm text-on-surface-variant tabular-nums">
            {doc.meta}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
        >
          <Eye className="h-3.5 w-3.5 text-primary" aria-hidden />
          Preview
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
        >
          <Download className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden />
          Download
        </button>
      </div>
    </div>
  );
}

function DoctorNotesSection({
  notes,
  noteDraft,
  onDraftChange,
  onSubmit,
}: {
  notes: PatientNote[];
  noteDraft: string;
  onDraftChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  return (
    <section
      id="doctor-notes-section"
      className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg"
    >
      <div className="flex items-center justify-between border-b border-outline pb-3">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Doctor Notes
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Private clinical observations restricted to authorized physicians
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container-low px-2 py-0.5 text-label-sm font-semibold text-on-surface">
          <Lock className="h-3.5 w-3.5 text-primary" aria-hidden />
          Restricted
        </span>
      </div>
      <div className="flex flex-col gap-gutter-sm">
        {notes.map((note) => (
          <div
            key={`${note.date}-${note.text.slice(0, 24)}`}
            className="flex flex-col gap-1.5 rounded border border-outline bg-surface-container-low p-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-label-lg font-medium text-on-surface">
                {note.author}
              </span>
              <span className="text-body-sm text-on-surface-variant tabular-nums">
                Created {note.date}
              </span>
            </div>
            <p className="text-body-md text-on-surface-variant">{note.text}</p>
          </div>
        ))}
      </div>
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-gutter-sm border-t border-outline pt-2"
      >
        <label
          htmlFor="doctor-note-textarea"
          className="text-label-lg font-medium text-on-surface"
        >
          Add New Clinical Note
        </label>
        <textarea
          id="doctor-note-textarea"
          rows={3}
          value={noteDraft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder="Write clinical note or follow-up reminder..."
          className="w-full rounded border border-outline bg-surface-container-low p-3 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
          >
            <Save className="h-4 w-4" aria-hidden />
            Save Note
          </button>
        </div>
      </form>
    </section>
  );
}

function ProfileSidebar({ profile }: { profile: PatientProfile }) {
  const allergyAlert =
    profile.allergiesDetailed[0]?.name ?? profile.allergies;

  return (
    <aside
      className="flex flex-col gap-gutter-md xl:sticky xl:top-20 xl:col-span-4"
      aria-label="Patient Quick Summary"
    >
      <div className="flex flex-col gap-1.5 rounded-md border border-warning/20 bg-warning-container p-gutter-md">
        <div className="flex items-center gap-2 text-on-warning-container">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          <span className="text-title-md font-semibold">Recorded Allergy Alert</span>
        </div>
        <p className="text-body-sm text-on-warning-container">
          {allergyAlert} — {profile.allergiesDetailed[0]?.reaction ?? "See chart"}.
          Avoid beta-lactam antibiotics when penicillin allergy is recorded.
        </p>
      </div>

      <div className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md">
        <h3 className="border-b border-outline pb-2 text-title-md font-semibold text-on-surface">
          Quick Summary
        </h3>
        <div className="flex flex-col gap-3">
          <SummaryField
            label="Last Clinic Visit"
            value={`${profile.stats.lastVisitLabel} · ${profile.visits[0]?.time ?? "—"}`}
          />
          {profile.nextAppointment ? (
            <SummaryField
              label="Next Clinic Appointment"
              value={`${profile.nextAppointment.date} · ${profile.nextAppointment.time}`}
              valueClass="text-primary"
            />
          ) : null}
          <SummaryField label="Primary Phone" value={profile.phone} />
          <SummaryField label="Email" value={profile.email} />
        </div>
        <div className="flex flex-col gap-2 border-t border-outline pt-3">
          <a
            href="#appointment-history"
            className="text-label-lg font-medium text-primary hover:text-secondary"
          >
            Jump to appointment history
          </a>
          <Link
            href="/appointments"
            className="text-label-lg font-medium text-primary hover:text-secondary"
          >
            Book new appointment
          </Link>
        </div>
      </div>

      <div className="rounded-md border border-outline bg-surface-container p-gutter-md">
        <h3 className="mb-2 text-title-md font-semibold text-on-surface">
          Patient Status
        </h3>
        <PatientStatusBadge status={profile.status} />
      </div>
    </aside>
  );
}

function SummaryField({
  label,
  value,
  valueClass = "text-on-surface",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
        {label}
      </span>
      <span className={`text-body-md tabular-nums ${valueClass}`}>{value}</span>
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-outline pb-3">
      <h2 className="truncate text-headline-md font-semibold text-on-surface">
        {title}
      </h2>
      <span className="text-body-sm whitespace-nowrap text-on-surface-variant">
        {subtitle}
      </span>
    </div>
  );
}