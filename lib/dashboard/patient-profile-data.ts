import type { AppointmentListStatus } from "@/lib/dashboard/mock-appointments-data";
import {
  getPatientById,
  type PanelPatient,
  type PatientNote,
} from "@/lib/dashboard/mock-patients-data";

export type PatientProfileAppointment = {
  id: string;
  bookingId?: string;
  date: string;
  year: string;
  daysAgo: number;
  time: string;
  reason: string;
  status: AppointmentListStatus;
  fee: string;
};

export type PatientProfileRx = {
  id: string;
  date: string;
  visitId: string;
  summary: string;
  prescriber: string;
};

export type PatientProfileDocument = {
  title: string;
  meta: string;
  variant: "pdf" | "image";
};

export type PatientConditionDetail = {
  name: string;
  detail: string;
};

export type PatientAllergyDetail = {
  name: string;
  reaction: string;
  severity: string;
};

export type PatientMedicationDetail = {
  name: string;
  sig: string;
};

export type PatientProfile = PanelPatient & {
  registeredDate: string;
  dateOfBirth: string;
  emergencyContact: string;
  stats: {
    totalAppointments: number;
    completed: number;
    cancelled: number;
    completionRate: string;
    lastVisitLabel: string;
    lastVisitAgo: string;
  };
  conditionsDetailed: PatientConditionDetail[];
  allergiesDetailed: PatientAllergyDetail[];
  medicationsDetailed: PatientMedicationDetail[];
  previousHistory: string;
  appointmentHistory: PatientProfileAppointment[];
  prescriptionHistory: PatientProfileRx[];
  documentsDetailed: PatientProfileDocument[];
  nextAppointment?: { date: string; time: string };
};

const MARCUS_PROFILE: Partial<PatientProfile> = {
  registeredDate: "Mar 14, 2024",
  dateOfBirth: "Aug 12, 1984",
  emergencyContact: "Claire Vance (Spouse) · +1 (555) 234-9901",
  stats: {
    totalAppointments: 6,
    completed: 5,
    cancelled: 1,
    completionRate: "83% completion",
    lastVisitLabel: "Dec 15, 2026",
    lastVisitAgo: "3 days ago",
  },
  conditionsDetailed: [
    {
      name: "Essential Hypertension",
      detail: "Stage 1, managed with ACE inhibitor · Recorded Mar 2024",
    },
    {
      name: "Mild Hyperlipidemia",
      detail: "Borderline LDL elevation · Recorded Jun 2025",
    },
  ],
  allergiesDetailed: [
    {
      name: "Penicillin",
      reaction: "Cutaneous maculopapular rash",
      severity: "Mild",
    },
  ],
  medicationsDetailed: [
    {
      name: "Lisinopril · 10 mg",
      sig: "Once daily (morning) · Ongoing",
    },
    {
      name: "Atorvastatin · 20 mg",
      sig: "Once daily (bedtime) · Ongoing",
    },
  ],
  previousHistory:
    "Appendectomy (2012, uncomplicated). No prior cardiac catheterizations or hospitalizations.",
  appointmentHistory: [
    {
      id: "APT-8910",
      date: "Dec 29, 2026",
      year: "2026",
      daysAgo: 0,
      time: "10:00 AM",
      reason: "Quarterly BP & metabolic panel review",
      status: "Confirmed",
      fee: "$120.00",
    },
    {
      id: "APT-8842",
      date: "Dec 15, 2026",
      year: "2026",
      daysAgo: 3,
      time: "09:30 AM",
      reason: "Routine blood pressure & ECG check",
      status: "Completed",
      fee: "$120.00",
    },
    {
      id: "APT-8119",
      date: "Sep 18, 2026",
      year: "2026",
      daysAgo: 91,
      time: "11:00 AM",
      reason: "Medication titration follow-up",
      status: "Completed",
      fee: "$120.00",
    },
    {
      id: "APT-7402",
      date: "Jun 10, 2026",
      year: "2026",
      daysAgo: 191,
      time: "02:30 PM",
      reason: "Lipid profile & chest X-ray review",
      status: "Completed",
      fee: "$150.00",
    },
    {
      id: "APT-6911",
      date: "Mar 04, 2026",
      year: "2026",
      daysAgo: 289,
      time: "09:15 AM",
      reason: "Annual cardiology clinic evaluation",
      status: "Cancelled",
      fee: "$0.00",
    },
  ],
  prescriptionHistory: [
    {
      id: "RX-4410",
      date: "Dec 15, 2026",
      visitId: "APT-8842",
      summary: "Lisinopril 10mg (30 tabs), Atorvastatin 20mg (30 tabs)",
      prescriber: "Dr. Sarah Jenkins",
    },
    {
      id: "RX-3982",
      date: "Sep 18, 2026",
      visitId: "APT-8119",
      summary: "Lisinopril 10mg (90 tabs)",
      prescriber: "Dr. Sarah Jenkins",
    },
  ],
  documentsDetailed: [
    {
      title: "12-Lead Resting ECG Report.pdf",
      meta: "Diagnostic · PDF · Dec 15, 2026 · APT-8842",
      variant: "pdf",
    },
    {
      title: "Chest X-Ray PA Lateral.png",
      meta: "Radiology · PNG · Sep 18, 2026 · APT-8119",
      variant: "image",
    },
  ],
  nextAppointment: { date: "Dec 29, 2026", time: "10:00 AM" },
};

function buildDefaultProfile(patient: PanelPatient): PatientProfile {
  const completed = patient.visits.filter((v) => v.status === "Completed").length;
  const cancelled = Math.max(0, patient.totalVisits - completed - 1);

  return {
    ...patient,
    registeredDate: "Mar 14, 2024",
    dateOfBirth: `${new Date().getFullYear() - patient.age}-01-15`,
    emergencyContact: "On file in chart",
    stats: {
      totalAppointments: patient.totalVisits,
      completed,
      cancelled,
      completionRate: `${Math.round((completed / Math.max(patient.totalVisits, 1)) * 100)}% completion`,
      lastVisitLabel: patient.lastVisitLabel,
      lastVisitAgo: `${patient.daysAgo} days ago`,
    },
    conditionsDetailed: [
      { name: patient.conditions.split("·")[0]?.trim() ?? patient.conditions, detail: patient.conditions },
    ],
    allergiesDetailed: [
      {
        name: patient.allergies,
        reaction: "See chart",
        severity: patient.allergies.toLowerCase().includes("none") ? "None" : "Recorded",
      },
    ],
    medicationsDetailed: [{ name: patient.medications, sig: "As documented in chart" }],
    previousHistory: "Prior history documented during onboarding.",
    appointmentHistory: patient.visits.map((visit, index) => ({
      id: visit.id,
      date: visit.date,
      year: "2026",
      daysAgo: patient.daysAgo + index * 30,
      time: visit.time,
      reason: visit.reason,
      status: visit.status as AppointmentListStatus,
      fee: "$120.00",
    })),
    prescriptionHistory: patient.prescriptions.map((rx, index) => ({
      id: `RX-${patient.id.slice(-4)}${index}`,
      date: rx.date,
      visitId: patient.visits[0]?.id ?? "APT-0000",
      summary: rx.name,
      prescriber: "Dr. Sarah Jenkins",
    })),
    documentsDetailed: patient.documents.map((doc) => ({
      title: doc.title,
      meta: `${doc.date} · ${doc.size}`,
      variant: doc.title.toLowerCase().endsWith(".pdf") ? "pdf" : "image",
    })),
  };
}

export function getPatientProfile(patientId: string): PatientProfile | null {
  const patient = getPatientById(patientId);
  if (!patient) return null;

  const base = buildDefaultProfile(patient);
  if (patient.id === "PT-2041") {
    return { ...base, ...MARCUS_PROFILE };
  }
  return base;
}

export function createClinicalNote(text: string): PatientNote {
  const today = "Dec 18, 2026";
  return {
    date: today,
    author: "Dr. Sarah Jenkins",
    text: text.trim(),
  };
}