import type { DoctorAppointmentSummaryApi } from "@/lib/api/doctor-appointments";
import type { PanelAppointment } from "@/lib/dashboard/mock-appointments-data";

/** Minutes from midnight for stable visit-time ordering. */
export function slotStartMinutes(
  slotStartTime?: string,
  appointmentTimeLabel?: string,
): number {
  const slot = slotStartTime?.trim() ?? "";
  const twentyFour = /^(\d{1,2}):(\d{2})$/;
  const match24 = twentyFour.exec(slot);
  if (match24) {
    const hours = Number(match24[1]);
    const minutes = Number(match24[2]);
    if (Number.isFinite(hours) && Number.isFinite(minutes)) {
      return hours * 60 + minutes;
    }
  }

  const label = appointmentTimeLabel?.trim() ?? "";
  const twelve = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label);
  if (twelve) {
    let hours = Number(twelve[1]);
    const minutes = Number(twelve[2]);
    const meridiem = twelve[3].toUpperCase();
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
    if (meridiem === "AM") {
      if (hours === 12) hours = 0;
    } else if (hours !== 12) {
      hours += 12;
    }
    return hours * 60 + minutes;
  }

  return 0;
}

function createdAtMs(item: DoctorAppointmentSummaryApi): number | null {
  const raw = item.createdAt?.trim();
  if (!raw) return null;
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return null;
  const year = new Date(parsed).getUTCFullYear();
  if (year < 2000) return null;
  return parsed;
}

/**
 * Doctor list: earliest booking first, then earliest visit date/time.
 * Works even when the API omits `createdAt` (falls back to visit order only).
 */
export function sortDoctorAppointmentSummaries(
  items: DoctorAppointmentSummaryApi[],
): DoctorAppointmentSummaryApi[] {
  return [...items].sort((a, b) => {
    const aCreated = createdAtMs(a);
    const bCreated = createdAtMs(b);
    if (aCreated !== null && bCreated !== null && aCreated !== bCreated) {
      return aCreated - bCreated;
    }

    const dateCmp = a.appointmentDate.localeCompare(b.appointmentDate);
    if (dateCmp !== 0) return dateCmp;

    const aSlot = slotStartMinutes(a.slotStartTime, a.appointmentTimeLabel);
    const bSlot = slotStartMinutes(b.slotStartTime, b.appointmentTimeLabel);
    if (aSlot !== bSlot) return aSlot - bSlot;

    return a.bookingId.localeCompare(b.bookingId);
  });
}

export function sortPanelAppointments(
  items: PanelAppointment[],
): PanelAppointment[] {
  return [...items].sort((a, b) => {
    const aCreated = a.bookedAt ? createdAtMs({ createdAt: a.bookedAt } as DoctorAppointmentSummaryApi) : null;
    const bCreated = b.bookedAt ? createdAtMs({ createdAt: b.bookedAt } as DoctorAppointmentSummaryApi) : null;
    if (aCreated !== null && bCreated !== null && aCreated !== bCreated) {
      return aCreated - bCreated;
    }

    const aDate = a.appointmentDateIso ?? "";
    const bDate = b.appointmentDateIso ?? "";
    const dateCmp = aDate.localeCompare(bDate);
    if (dateCmp !== 0) return dateCmp;

    const aSlot = slotStartMinutes(a.slotStartTime, a.time);
    const bSlot = slotStartMinutes(b.slotStartTime, b.time);
    if (aSlot !== bSlot) return aSlot - bSlot;

    return a.aptId.localeCompare(b.aptId);
  });
}