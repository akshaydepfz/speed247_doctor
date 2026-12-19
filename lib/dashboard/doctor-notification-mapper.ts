import type { DoctorNotificationApi } from "@/lib/api/doctor-notifications";
import type {
  NotificationCategory,
  NotificationGroup,
  PanelNotification,
} from "@/lib/dashboard/mock-notifications-data";

function mapCategory(raw: string): NotificationCategory {
  switch (raw.trim().toLowerCase()) {
    case "patients":
      return "patients";
    case "payments":
      return "payments";
    case "system":
      return "system";
    default:
      return "appointments";
  }
}

function mapGroup(raw: string): NotificationGroup {
  switch (raw.trim().toLowerCase()) {
    case "yesterday":
      return "yesterday";
    case "earlier":
      return "earlier";
    default:
      return "today";
  }
}

export function mapApiNotificationToPanel(
  item: DoctorNotificationApi,
): PanelNotification {
  const patientKey =
    item.patientKey?.trim() || item.patientDisplayId?.trim() || null;

  return {
    id: item.id,
    group: mapGroup(item.group),
    category: mapCategory(item.category),
    eventType: item.eventType,
    title: item.title,
    summary: item.summary,
    message: item.message,
    timeAgo: item.timeAgo,
    createdAt: item.createdAt,
    unread: item.unread,
    patientName: item.patientName?.trim() || null,
    patientId: patientKey,
    appointmentId: item.appointmentId?.trim() || null,
    clinicLocation: item.clinicLocation,
    actionLabel: item.actionLabel,
    bookingId: item.bookingId?.trim() || null,
  };
}

export function mapApiNotifications(
  items: DoctorNotificationApi[],
): PanelNotification[] {
  return items.map(mapApiNotificationToPanel);
}