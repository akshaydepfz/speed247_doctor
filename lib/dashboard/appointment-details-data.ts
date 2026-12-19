import {
  PANEL_APPOINTMENTS,
  type PanelAppointment,
} from "@/lib/dashboard/mock-appointments-data";
import {
  mapListStatusToWorkflow,
  type AppointmentWorkflowStatus,
} from "@/lib/dashboard/appointment-workflow";

export type AppointmentDocument = {
  id: string;
  name: string;
  meta: string;
  variant: "pdf" | "image";
  url?: string;
};

export type AppointmentDetail = {
  aptId: string;
  patientId: string;
  initials: string;
  patientName: string;
  workflowStatus: AppointmentWorkflowStatus;
  appointmentDateLong: string;
  appointmentDateShort: string;
  appointmentTime: string;
  timeRange: string;
  consultationTypeLabel: string;
  feeAmount: string;
  paymentStatus: string;
  bookingCreated: string;
  age: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  reasonForVisit: string;
  symptoms: string;
  bookingNotes: string;
  conditions: string;
  allergies: string;
  medications: string;
  previousAppointment: string;
  documents: AppointmentDocument[];
  doctorCompletionNotes: string;
  prescriptionDocuments: AppointmentDocument[];
  paymentMethod: string;
  transactionRef: string;
};

const DETAIL_OVERRIDES: Record<string, Partial<AppointmentDetail>> = {
  "APT-2026-843": {
    appointmentDateLong: "Friday, Dec 18, 2026",
    appointmentDateShort: "Fri, Dec 18, 2026",
    appointmentTime: "11:15 AM (30 min)",
    timeRange: "11:15 AM – 11:45 AM",
    consultationTypeLabel: "Clinic Visit",
    feeAmount: "$120.00",
    paymentStatus: "Paid",
    bookingCreated: "Dec 14, 2026 at 04:12 PM",
    age: "42 years",
    gender: "Male",
    phone: "+1 (415) 890-3421",
    email: "m.vance@email.com",
    address: "742 Valencia St, Apt 4B, San Francisco, CA 94110",
    reasonForVisit:
      "Hypertension follow-up and in-clinic blood pressure cuff verification.",
    symptoms:
      "Mild morning headaches twice this week; no dizziness, chest discomfort, or shortness of breath.",
    bookingNotes:
      "Bringing printed 14-day home blood pressure log to the clinic visit.",
    conditions: "Essential Hypertension (Stage 1, diagnosed 2023)",
    allergies: "Penicillin (mild cutaneous rash)",
    medications: "Lisinopril 10mg PO once daily",
    previousAppointment: "Nov 18, 2026 — Clinic BP check (Completed)",
    paymentMethod: "Visa •••• 4242",
    transactionRef: "TXN-9841205",
    documents: [
      {
        id: "doc-1",
        name: "BP_Home_Log_Dec2026.pdf",
        meta: "PDF · Uploaded Dec 17, 2026",
        variant: "pdf",
      },
      {
        id: "doc-2",
        name: "ECG_Baseline_Scan.png",
        meta: "PNG Image · Uploaded Nov 18, 2026",
        variant: "image",
      },
    ],
  },
};

function parseAgeGender(ageGender: string): { age: string; gender: string } {
  const [genderPart, agePart] = ageGender.split(",").map((s) => s.trim());
  return {
    gender: genderPart ?? "—",
    age: agePart ? agePart.replace(" yrs", " years") : "—",
  };
}

function parseContact(contact: string): { phone: string; email: string } {
  const parts = contact.split("·").map((s) => s.trim());
  return {
    phone: parts[0] ?? contact,
    email: parts[1] ?? "—",
  };
}

function feeFromPayment(payment: string): { amount: string; status: string } {
  const [status, amount] = payment.split("·").map((s) => s.trim());
  return { status: status ?? "Paid", amount: amount ?? "$0.00" };
}

function buildDetailFromList(item: PanelAppointment): AppointmentDetail {
  const { age, gender } = parseAgeGender(item.ageGender);
  const { phone, email } = parseContact(item.contact);
  const { amount, status } = feeFromPayment(item.payment);
  const override = DETAIL_OVERRIDES[item.aptId] ?? {};

  return {
    aptId: item.aptId,
    patientId: item.id,
    initials: item.initials,
    patientName: item.name,
    workflowStatus: mapListStatusToWorkflow(item.status),
    appointmentDateLong: item.date,
    appointmentDateShort: item.date.replace(/^Dec/, "Dec").slice(0, 12),
    appointmentTime: `${item.time} (${item.duration})`,
    timeRange: `${item.time} – ${item.time}`,
    consultationTypeLabel:
      item.type === "Video" ? "Video Consultation" : "Clinic Visit",
    feeAmount: amount,
    paymentStatus: status,
    bookingCreated: "Dec 14, 2026 at 04:12 PM",
    age,
    gender,
    phone,
    email,
    address: "Address on file in patient profile",
    reasonForVisit: item.reason,
    symptoms: "Symptoms documented during booking.",
    bookingNotes: item.notes,
    conditions: "See full medical history in patient profile.",
    allergies: "None reported",
    medications: "Current medications on file.",
    previousAppointment: "Prior visits available in chart.",
    documents: [],
    doctorCompletionNotes: "",
    prescriptionDocuments: [],
    paymentMethod: "Card on file",
    transactionRef: "TXN-0000000",
    ...override,
  };
}

export function getAppointmentDetail(aptId: string): AppointmentDetail | null {
  const item = PANEL_APPOINTMENTS.find(
    (entry) => entry.aptId === aptId || entry.id === aptId,
  );
  if (!item) return null;
  return buildDetailFromList(item);
}