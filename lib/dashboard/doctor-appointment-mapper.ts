import type {
  DoctorAppointmentDetailApi,
  DoctorAppointmentSummaryApi,
  DoctorAppointmentStatusApi,
} from "@/lib/api/doctor-appointments";
import type {
  AppointmentDetail,
  AppointmentDocument,
} from "@/lib/dashboard/appointment-details-data";
import { formatAppointmentInstantLabel } from "@/lib/dashboard/appointment-timeline";
import {
  mapApiStatusToWorkflow,
  type AppointmentWorkflowStatus,
} from "@/lib/dashboard/appointment-workflow";
import type {
  AppointmentDateKey,
  AppointmentListStatus,
  PanelAppointment,
} from "@/lib/dashboard/mock-appointments-data";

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

function formatLongDate(iso: string): string {
  const parsed = Date.parse(`${iso}T12:00:00`);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

function computeDateKey(iso: string): AppointmentDateKey {
  const parsed = Date.parse(`${iso}T12:00:00`);
  if (Number.isNaN(parsed)) return "upcoming";
  const appt = new Date(parsed);
  const now = new Date();
  const apptDay = Date.UTC(appt.getUTCFullYear(), appt.getUTCMonth(), appt.getUTCDate());
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (apptDay === today) return "today";
  if (apptDay < today) return "past";
  return "upcoming";
}

function mapApiStatusToListStatus(status: string): AppointmentListStatus {
  switch (status.trim().toLowerCase()) {
    case "pending":
      return "Pending";
    case "confirmed":
    case "checked_in":
    case "in_progress":
      return "Confirmed";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "no_show":
      return "Cancelled";
    default:
      return "Pending";
  }
}

function consultTypeLabel(consultType: string): "In-clinic" | "Video" {
  return consultType === "video" ? "Video" : "In-clinic";
}

function formatAgeFromDob(dobIso: string): string {
  const dob = Date.parse(dobIso);
  if (Number.isNaN(dob)) return "—";
  const years = Math.floor((Date.now() - dob) / (365.25 * 24 * 60 * 60 * 1000));
  return `${Math.max(0, years)} yrs`;
}

function formatInrFee(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatInstantLabel(iso?: string | null): string {
  return formatAppointmentInstantLabel(iso);
}

export function mapSummaryToPanelAppointment(
  item: DoctorAppointmentSummaryApi,
): PanelAppointment {
  const pendingPayment = item.status === "pending";
  return {
    aptId: item.bookingId || item.id,
    id: item.id,
    initials: initialsFromName(item.patientFullName),
    name: item.patientFullName,
    ageGender: "—",
    contact: "—",
    date: formatDisplayDate(item.appointmentDate),
    dateKey: computeDateKey(item.appointmentDate),
    time: item.appointmentTimeLabel,
    duration: "30 min",
    type: consultTypeLabel(item.consultType),
    reason: item.clinicName,
    status: mapApiStatusToListStatus(item.status),
    payment: pendingPayment
      ? `Pending · ${formatInrFee(item.consultationFeeInr)}`
      : `Paid · ${formatInrFee(item.consultationFeeInr)}`,
    notes: item.doctorSpecialty
      ? `${item.doctorSpecialty} · ${item.clinicName}`
      : item.clinicName,
    appointmentDateIso: item.appointmentDate,
    slotStartTime: item.slotStartTime ?? "",
    bookedAt: item.createdAt,
  };
}

export function enrichPanelAppointmentFromDetail(
  panel: PanelAppointment,
  detail: DoctorAppointmentDetailApi,
): PanelAppointment {
  const age = formatAgeFromDob(detail.patientDateOfBirth);
  const contact = [detail.patientMobile, detail.patientEmail]
    .filter(Boolean)
    .join(" · ");
  return {
    ...panel,
    aptId: detail.bookingId || detail.id,
    id: detail.id,
    initials: initialsFromName(detail.patientFullName),
    name: detail.patientFullName,
    ageGender: `${detail.patientGender}, ${age}`,
    contact: contact || detail.patientMobile,
    date: formatDisplayDate(detail.appointmentDate),
    dateKey: computeDateKey(detail.appointmentDate),
    time: detail.appointmentTimeLabel,
    type: consultTypeLabel(detail.consultType),
    reason: detail.patientNotes?.trim() || "Consultation visit",
    status: mapApiStatusToListStatus(detail.status),
    notes: detail.patientNotes?.trim() || "—",
  };
}

function mapDocumentUrls(
  urls: string[],
  sharedByLabel: string,
): AppointmentDocument[] {
  return urls
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((url, index) => {
      const pathSegment = url.split("/").pop()?.split("?")[0] ?? "";
      const fileName = decodeURIComponent(pathSegment) || `document-${index + 1}`;
      const lower = fileName.toLowerCase();
      const isPdf = lower.endsWith(".pdf");
      const isImage = /\.(png|jpe?g|gif|webp|bmp)$/i.test(lower);
      return {
        id: `doc-${index + 1}`,
        name: fileName,
        meta: `${isPdf ? "PDF" : isImage ? "Image" : "File"} · ${sharedByLabel}`,
        variant: isImage && !isPdf ? ("image" as const) : ("pdf" as const),
        url,
      };
    });
}

export function mapMedicalDocumentUrls(urls: string[]): AppointmentDocument[] {
  return mapDocumentUrls(urls, "Shared by patient");
}

export function mapPrescriptionDocumentUrls(
  urls: string[],
): AppointmentDocument[] {
  return mapDocumentUrls(urls, "Prescription for patient");
}

export function mapDetailToAppointmentDetail(
  detail: DoctorAppointmentDetailApi,
): AppointmentDetail {
  const workflowStatus = mapApiStatusToWorkflow(detail.status);
  const fee = formatInrFee(detail.consultationFeeInr);
  const documents = mapMedicalDocumentUrls(detail.medicalDocumentUrls ?? []);
  const prescriptionDocuments = mapPrescriptionDocumentUrls(
    detail.prescriptionDocumentUrls ?? [],
  );

  return {
    aptId: detail.bookingId || detail.id,
    patientId: detail.id,
    initials: initialsFromName(detail.patientFullName),
    patientName: detail.patientFullName,
    workflowStatus,
    appointmentDateLong: formatLongDate(detail.appointmentDate),
    appointmentDateShort: formatDisplayDate(detail.appointmentDate),
    appointmentTime: `${detail.appointmentTimeLabel} (30 min)`,
    timeRange: detail.appointmentTimeLabel,
    consultationTypeLabel:
      detail.consultType === "video" ? "Video Consultation" : "Clinic Visit",
    feeAmount: fee,
    paymentStatus: detail.status === "pending" ? "Pending" : "Paid",
    bookingCreated: formatInstantLabel(detail.createdAt),
    age: formatAgeFromDob(detail.patientDateOfBirth).replace(" yrs", " years"),
    gender: detail.patientGender,
    phone: detail.patientMobile,
    email: detail.patientEmail?.trim() || "—",
    address: detail.clinicAddress || "—",
    reasonForVisit: detail.patientNotes?.trim() || "Consultation visit",
    symptoms: "Documented during booking.",
    bookingNotes: detail.patientNotes?.trim() || "—",
    conditions: "See patient chart.",
    allergies: "Not provided at booking.",
    medications: "Not provided at booking.",
    previousAppointment: "—",
    documents,
    doctorCompletionNotes: detail.doctorCompletionNotes?.trim() ?? "",
    prescriptionDocuments,
    paymentMethod: "Online",
    transactionRef: detail.bookingId,
  };
}

export function workflowStatusToApiStatus(
  status: AppointmentWorkflowStatus,
): DoctorAppointmentStatusApi | null {
  switch (status) {
    case "Confirmed":
      return "confirmed";
    case "Checked In":
      return "checked_in";
    case "In Progress":
      return "in_progress";
    case "Completed":
      return "completed";
    case "Cancelled":
      return "cancelled";
    case "No Show":
      return "no_show";
    default:
      return null;
  }
}