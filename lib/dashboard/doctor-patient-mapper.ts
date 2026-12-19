import type {
  DoctorPatientDetailApi,
  DoctorPatientSummaryApi,
} from "@/lib/api/doctor-patients";
import type {
  PanelPatient,
  PatientNote,
  PatientStatus,
  PatientVisit,
} from "@/lib/dashboard/mock-patients-data";
import type { PatientProfile } from "@/lib/dashboard/patient-profile-data";
import type { AppointmentListStatus } from "@/lib/dashboard/mock-appointments-data";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function formatDisplayDate(iso: string): string {
  const parsed = Date.parse(`${iso}T12:00:00`);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

function ageFromDob(dobIso: string): number {
  const parsed = Date.parse(`${dobIso}T12:00:00`);
  if (Number.isNaN(parsed)) return 0;
  const dob = new Date(parsed);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const mdiff = now.getMonth() - dob.getMonth();
  if (mdiff < 0 || (mdiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

function daysSince(iso: string): number {
  const parsed = Date.parse(`${iso}T12:00:00`);
  if (Number.isNaN(parsed)) return 999;
  const then = Date.UTC(
    new Date(parsed).getUTCFullYear(),
    new Date(parsed).getUTCMonth(),
    new Date(parsed).getUTCDate(),
  );
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.round((today - then) / 86_400_000));
}

function normalizeGender(
  gender: string,
): "Male" | "Female" {
  const g = gender.trim().toLowerCase();
  if (g === "female") return "Female";
  return "Male";
}

function normalizeStatus(status: string): PatientStatus {
  if (status === "Inactive" || status === "Follow-up Due") return status;
  return "Active";
}

function mapVisitsFromApi(
  visits: DoctorPatientDetailApi["visits"],
): PatientVisit[] {
  return visits.map((visit) => ({
    id: visit.id,
    bookingId: visit.bookingId,
    date: formatDisplayDate(visit.appointmentDate),
    time: visit.appointmentTimeLabel,
    reason: visit.patientNotes?.trim() || "Consultation visit",
    status: mapVisitStatus(visit.status),
  }));
}

function mapDoctorNotesFromVisits(
  visits: DoctorPatientDetailApi["visits"],
): PatientNote[] {
  return visits
    .filter((visit) => visit.doctorCompletionNotes?.trim())
    .map((visit) => {
      const noteDate = visit.completedAt?.trim()
        ? formatDisplayDate(visit.completedAt.slice(0, 10))
        : formatDisplayDate(visit.appointmentDate);
      return {
        date: noteDate,
        author: `Visit ${visit.bookingId || visit.id}`,
        text: visit.doctorCompletionNotes?.trim() ?? "",
      };
    });
}

function mapVisitStatus(status: string): AppointmentListStatus {
  switch (status.trim().toLowerCase()) {
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "pending":
      return "Pending";
    default:
      return "Confirmed";
  }
}

export function mapSummaryToPanelPatient(
  item: DoctorPatientSummaryApi,
): PanelPatient {
  const lastVisitIso = item.lastVisitDate?.trim() ?? "";
  const daysAgo = lastVisitIso ? daysSince(lastVisitIso) : 999;

  return {
    id: item.id,
    displayId: item.displayId,
    name: item.fullName,
    initials: initialsFromName(item.fullName),
    age: ageFromDob(item.dateOfBirth),
    gender: normalizeGender(item.gender),
    bloodGroup: "—",
    phone: item.mobile,
    email: item.email?.trim() || "—",
    address: "—",
    lastVisit: lastVisitIso || "1970-01-01",
    lastVisitLabel: lastVisitIso ? formatDisplayDate(lastVisitIso) : "—",
    daysAgo,
    totalVisits: item.totalAppointments,
    status: normalizeStatus(item.status),
    allergies: "See appointment notes",
    conditions: "Documented during bookings",
    medications: "—",
    vitals: {
      date: lastVisitIso ? formatDisplayDate(lastVisitIso) : "—",
      bp: "—",
      hr: "—",
      spo2: "—",
      bmi: "—",
    },
    visits: [],
    prescriptions: [],
    documents: [],
    notes: [],
  };
}

export function mapDetailToPanelPatient(
  detail: DoctorPatientDetailApi,
): PanelPatient {
  const base = mapSummaryToPanelPatient(detail);
  const visits = mapVisitsFromApi(detail.visits);
  const notes = mapDoctorNotesFromVisits(detail.visits);
  return { ...base, visits, notes };
}

export function mapDetailToPatientProfile(
  detail: DoctorPatientDetailApi,
): PatientProfile {
  const base = mapSummaryToPanelPatient(detail);
  const visits = mapVisitsFromApi(detail.visits);
  const notes = mapDoctorNotesFromVisits(detail.visits);

  const completed = detail.visits.filter(
    (v) => v.status.trim().toLowerCase() === "completed",
  ).length;
  const cancelled = detail.visits.filter(
    (v) => v.status.trim().toLowerCase() === "cancelled",
  ).length;
  const total = detail.totalAppointments;
  const completionRate =
    total > 0 ? `${Math.round((completed / total) * 100)}% completion` : "—";

  const upcoming = [...detail.visits]
    .filter((visit) => {
      const s = visit.status.trim().toLowerCase();
      if (["cancelled", "completed", "no_show"].includes(s)) return false;
      const parsed = Date.parse(`${visit.appointmentDate}T12:00:00`);
      if (Number.isNaN(parsed)) return false;
      const apptDay = Date.UTC(
        new Date(parsed).getUTCFullYear(),
        new Date(parsed).getUTCMonth(),
        new Date(parsed).getUTCDate(),
      );
      const now = new Date();
      const today = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
      );
      return apptDay >= today;
    })
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate))[0];

  return {
    ...base,
    id: detail.id,
    visits,
    notes,
    registeredDate: detail.firstBookedAt
      ? formatDisplayDate(detail.firstBookedAt.slice(0, 10))
      : "—",
    dateOfBirth: detail.dateOfBirth
      ? formatDisplayDate(detail.dateOfBirth)
      : "—",
    emergencyContact: "—",
    stats: {
      totalAppointments: total,
      completed,
      cancelled,
      completionRate,
      lastVisitLabel: base.lastVisitLabel,
      lastVisitAgo:
        base.daysAgo < 900 ? `${base.daysAgo} days ago` : "Over 90 days ago",
    },
    conditionsDetailed: [],
    allergiesDetailed: [],
    medicationsDetailed: [],
    previousHistory: "Visit history from your clinic appointments on Speed 24/7.",
    appointmentHistory: detail.visits.map((visit) => ({
      id: visit.id,
      bookingId: visit.bookingId,
      date: formatDisplayDate(visit.appointmentDate),
      year: visit.appointmentDate.slice(0, 4),
      daysAgo: daysSince(visit.appointmentDate),
      time: visit.appointmentTimeLabel,
      reason: visit.patientNotes?.trim() || "Consultation visit",
      status: mapVisitStatus(visit.status),
      fee: `₹${visit.consultationFeeInr.toLocaleString("en-IN")}`,
    })),
    prescriptionHistory: [],
    documentsDetailed: [],
    nextAppointment: upcoming
      ? {
          date: formatDisplayDate(upcoming.appointmentDate),
          time: upcoming.appointmentTimeLabel,
        }
      : undefined,
  };
}

export function displayPatientId(item: Pick<DoctorPatientSummaryApi, "displayId" | "id">) {
  return item.displayId?.trim() || item.id;
}