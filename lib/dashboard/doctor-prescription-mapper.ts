import type {
  DoctorPrescriptionApi,
  DoctorPrescriptionStatsApi,
  DoctorPrescriptionWriteApi,
} from "@/lib/api/doctor-prescriptions";
import {
  formatPrescriptionDateLabel,
  type PanelPrescription,
  type PrescriptionFormSubmit,
  type PrescriptionStatus,
} from "@/lib/dashboard/mock-prescriptions-data";

function daysSinceIso(isoDate: string): number {
  const parsed = Date.parse(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed)) return 999;
  const then = Date.UTC(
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
  return Math.max(0, Math.round((today - then) / 86_400_000));
}

function normalizeStatus(raw: string): PrescriptionStatus {
  return raw.trim().toLowerCase() === "issued" ? "Issued" : "Draft";
}

export function mapApiPrescription(
  item: DoctorPrescriptionApi,
): PanelPrescription {
  const date = item.prescriptionDate;
  return {
    recordId: item.id,
    id: item.displayId,
    patientKey: item.patientKey,
    patientId: item.patientDisplayId,
    patientName: item.patientName,
    appointmentId: item.appointmentId?.trim() || "",
    appointmentLabel:
      item.appointmentBookingId?.trim() ||
      item.appointmentId?.trim() ||
      "—",
    date,
    dateLabel: formatPrescriptionDateLabel(date),
    daysAgo: daysSinceIso(date),
    status: normalizeStatus(item.status),
    diagnosis: item.diagnosis,
    instructions: item.instructions,
    followup: item.followup,
    medicines: item.medicines.map((med) => ({
      name: med.name,
      dosage: med.dosage,
      frequency: med.frequency,
      duration: med.duration,
      qty: med.qty,
      timing: med.timing,
      notes: med.notes,
    })),
  };
}

export function mapApiPrescriptions(
  items: DoctorPrescriptionApi[],
): PanelPrescription[] {
  return items.map(mapApiPrescription);
}

export type PrescriptionKpiView = {
  total: number;
  thisMonth: number;
  monthLabel: string;
  today: number;
  drafts: number;
};

export function mapPrescriptionStats(
  stats: DoctorPrescriptionStatsApi,
): PrescriptionKpiView {
  return {
    total: stats.total ?? 0,
    thisMonth: stats.thisMonth ?? 0,
    monthLabel: stats.monthLabel?.trim() || "This month",
    today: stats.today ?? 0,
    drafts: stats.drafts ?? 0,
  };
}

export function mapFormToWriteApi(
  payload: PrescriptionFormSubmit,
  status: PrescriptionStatus,
): DoctorPrescriptionWriteApi {
  return {
    patientKey: payload.patientKey,
    patientName: payload.patientName,
    appointmentId: payload.appointmentId || undefined,
    prescriptionDate: payload.date,
    status,
    diagnosis: payload.diagnosis,
    instructions: payload.instructions,
    followup: payload.followup,
    medicines: payload.medicines.map((med) => ({
      name: med.name,
      dosage: med.dosage,
      frequency: med.frequency,
      duration: med.duration,
      qty: med.qty,
      timing: med.timing,
      notes: med.notes,
    })),
  };
}