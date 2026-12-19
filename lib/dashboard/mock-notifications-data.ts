import type { LucideIcon } from "lucide-react";
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";

export type NotificationCategory =
  | "appointments"
  | "patients"
  | "payments"
  | "system";

export type NotificationGroup = "today" | "yesterday" | "earlier";

export type PanelNotification = {
  id: string;
  group: NotificationGroup;
  category: NotificationCategory;
  eventType: string;
  title: string;
  summary: string;
  message: string;
  timeAgo: string;
  createdAt: string;
  unread: boolean;
  patientName: string | null;
  patientId: string | null;
  appointmentId: string | null;
  /** Booking reference for display (API). */
  bookingId?: string | null;
  clinicLocation: string;
  actionLabel: string;
};

export type NotificationFilter =
  | "all"
  | "unread"
  | NotificationCategory;

export type CategoryMeta = {
  icon: LucideIcon;
  iconClass: string;
  badgeClass: string;
};

export const PANEL_NOTIFICATIONS: PanelNotification[] = [
  {
    id: "NTF-4091",
    group: "today",
    category: "appointments",
    eventType: "New Appointment",
    title: "New Clinic Appointment Booked",
    summary:
      "Marcus Vance booked an in-clinic Cardiology Consultation for Today at 10:30 AM.",
    message:
      "Patient Marcus Vance confirmed a 30-minute in-clinic Cardiology Consultation for Today, Dec 18 at 10:30 AM in Clinic Room 3B. Reason for visit: Routine blood pressure and ECG follow-up.",
    timeAgo: "12m ago",
    createdAt: "Dec 18, 2026 · 07:28 AM",
    unread: true,
    patientName: "Marcus Vance",
    patientId: "PT-1042",
    appointmentId: "APT-8942",
    clinicLocation: "Clinic Room 3B",
    actionLabel: "View Appointment",
  },
  {
    id: "NTF-4090",
    group: "today",
    category: "patients",
    eventType: "Patient Check-in",
    title: "Patient Checked In at Reception",
    summary:
      "Elena Rostova has checked in at Reception Desk 2 for her 09:45 AM clinic visit.",
    message:
      "Elena Rostova arrived 15 minutes early and completed front-desk intake for her 09:45 AM Cardiology Follow-up. Vitals have been logged by nursing staff and are ready for review.",
    timeAgo: "34m ago",
    createdAt: "Dec 18, 2026 · 07:06 AM",
    unread: true,
    patientName: "Elena Rostova",
    patientId: "PT-0988",
    appointmentId: "APT-8939",
    clinicLocation: "Reception Desk 2 · Room 3A",
    actionLabel: "View Patient Profile",
  },
  {
    id: "NTF-4088",
    group: "today",
    category: "appointments",
    eventType: "Appointment Rescheduling",
    title: "Clinic Visit Rescheduled",
    summary:
      "David Chen moved his in-clinic consultation from Dec 18 to Dec 20 at 02:15 PM.",
    message:
      "Patient David Chen rescheduled his Cardiology Consultation from Dec 18, 01:00 PM to Sunday, Dec 20 at 02:15 PM. Your Dec 18 afternoon slot is now open for clinic bookings.",
    timeAgo: "1h ago",
    createdAt: "Dec 18, 2026 · 06:15 AM",
    unread: true,
    patientName: "David Chen",
    patientId: "PT-1104",
    appointmentId: "APT-8921",
    clinicLocation: "Clinic Room 3B",
    actionLabel: "View Schedule",
  },
  {
    id: "NTF-4085",
    group: "today",
    category: "payments",
    eventType: "Payment Update",
    title: "Clinic Consultation Payment Settled",
    summary: "$180.00 settled for clinic appointment #APT-8918 (Sophia Patel).",
    message:
      "In-clinic consultation fee of $180.00 for Sophia Patel (#APT-8918) has been settled via card terminal and added to your December payout ledger.",
    timeAgo: "2h ago",
    createdAt: "Dec 18, 2026 · 05:30 AM",
    unread: true,
    patientName: "Sophia Patel",
    patientId: "PT-0871",
    appointmentId: "APT-8918",
    clinicLocation: "Billing Desk · Room 3B",
    actionLabel: "View Earnings",
  },
  {
    id: "NTF-4079",
    group: "yesterday",
    category: "appointments",
    eventType: "Appointment Cancellation",
    title: "Appointment Cancelled by Patient",
    summary:
      "Liam O'Connor cancelled his Dec 19, 11:00 AM clinic slot (#APT-8910).",
    message:
      "Liam O'Connor cancelled his upcoming in-clinic consultation scheduled for Dec 19 at 11:00 AM due to a personal conflict. No cancellation fee was applied per clinic policy.",
    timeAgo: "Yesterday, 4:40 PM",
    createdAt: "Dec 17, 2026 · 04:40 PM",
    unread: false,
    patientName: "Liam O'Connor",
    patientId: "PT-1019",
    appointmentId: "APT-8910",
    clinicLocation: "Clinic Room 3B",
    actionLabel: "View Appointments",
  },
  {
    id: "NTF-4076",
    group: "yesterday",
    category: "appointments",
    eventType: "Appointment Confirmation",
    title: "Clinic Schedule Confirmed for Dec 18",
    summary:
      "8 of 8 in-clinic appointments confirmed via automated SMS reminders.",
    message:
      "All 8 patients scheduled for your Dec 18 morning and afternoon clinic blocks have confirmed attendance. Average slot utilization is 94%.",
    timeAgo: "Yesterday, 2:10 PM",
    createdAt: "Dec 17, 2026 · 02:10 PM",
    unread: false,
    patientName: null,
    patientId: null,
    appointmentId: null,
    clinicLocation: "Cardiology Wing · Floor 3",
    actionLabel: "Open Appointments",
  },
  {
    id: "NTF-4072",
    group: "yesterday",
    category: "patients",
    eventType: "Patient Check-in",
    title: "Lab Report Uploaded to Patient Record",
    summary:
      "Lipid Panel & Resting ECG PDF added to Claire Bennett's clinic chart.",
    message:
      "Diagnostic imaging and lab results for Claire Bennett have been attached to her medical record ahead of her next clinic follow-up.",
    timeAgo: "Yesterday, 10:05 AM",
    createdAt: "Dec 17, 2026 · 10:05 AM",
    unread: false,
    patientName: "Claire Bennett",
    patientId: "PT-0934",
    appointmentId: "APT-8897",
    clinicLocation: "Diagnostics Lab · Floor 2",
    actionLabel: "View Patient Profile",
  },
  {
    id: "NTF-4064",
    group: "earlier",
    category: "payments",
    eventType: "Payment Update",
    title: "Weekly Clinic Payout Processed",
    summary:
      "$3,420.00 transferred to your primary practice bank account (••4821).",
    message:
      "Your weekly settlement covering 19 completed in-clinic consultations from Dec 7 to Dec 13 has been processed. Funds typically clear within 1 business day.",
    timeAgo: "Dec 15, 2026",
    createdAt: "Dec 15, 2026 · 09:00 AM",
    unread: false,
    patientName: null,
    patientId: null,
    appointmentId: null,
    clinicLocation: "Practice Payouts",
    actionLabel: "View Earnings",
  },
  {
    id: "NTF-4058",
    group: "earlier",
    category: "system",
    eventType: "System Notification",
    title: "Q4 Clinic Activity Summary Ready",
    summary:
      "Monthly clinic consultation and prescription log is ready for review.",
    message:
      "Speed 24/7 has compiled your Q4 in-clinic consultation volume, appointment completion rate (96.4%), and prescription issuance summary for internal practice review.",
    timeAgo: "Dec 14, 2026",
    createdAt: "Dec 14, 2026 · 08:00 AM",
    unread: false,
    patientName: null,
    patientId: null,
    appointmentId: null,
    clinicLocation: "System Compliance",
    actionLabel: "View Overview",
  },
];

export const NOTIFICATION_GROUP_LABELS: Record<NotificationGroup, string> = {
  today: "Today",
  yesterday: "Yesterday",
  earlier: "Earlier",
};

export function getCategoryMeta(item: PanelNotification): CategoryMeta {
  if (item.eventType === "Appointment Cancellation") {
    return {
      icon: CalendarX,
      iconClass: "bg-error-container text-error",
      badgeClass: "bg-error-container text-on-error-container",
    };
  }
  if (item.eventType === "Appointment Rescheduling") {
    return {
      icon: CalendarClock,
      iconClass: "bg-warning-container text-warning",
      badgeClass: "bg-warning-container text-on-warning-container",
    };
  }

  switch (item.category) {
    case "appointments":
      return {
        icon: CalendarCheck,
        iconClass: "bg-primary-container text-on-primary-container",
        badgeClass: "bg-primary-container text-on-primary-container",
      };
    case "patients":
      return {
        icon: UserCheck,
        iconClass: "bg-secondary-container text-secondary",
        badgeClass: "bg-secondary-container text-on-secondary-container",
      };
    case "payments":
      return {
        icon: Wallet,
        iconClass: "bg-success-container text-success",
        badgeClass: "bg-success-container text-on-success-container",
      };
    default:
      return {
        icon: ShieldCheck,
        iconClass: "bg-surface-container-high text-on-surface",
        badgeClass: "bg-surface-container-high text-on-surface",
      };
  }
}

export function resolveNotificationAction(item: PanelNotification): string {
  const label = item.actionLabel.toLowerCase();
  if (label.includes("appointment") && item.appointmentId) {
    return `/appointments/${encodeURIComponent(item.appointmentId)}`;
  }
  if (label.includes("patient") && item.patientId) {
    return `/patients/${encodeURIComponent(item.patientId)}`;
  }
  if (label.includes("schedule")) return "/schedule";
  if (label.includes("earning")) return "/earnings";
  if (label.includes("overview")) return "/";
  if (label.includes("appointments")) return "/appointments";
  return "/";
}

export function filterNotifications(
  items: PanelNotification[],
  options: {
    categoryFilter: NotificationFilter;
    dateFilter: "all" | NotificationGroup;
    searchTerm: string;
  },
): PanelNotification[] {
  const q = options.searchTerm.trim().toLowerCase();

  return items.filter((item) => {
    if (options.categoryFilter === "unread" && !item.unread) return false;
    if (
      ["appointments", "patients", "payments", "system"].includes(
        options.categoryFilter,
      ) &&
      item.category !== options.categoryFilter
    ) {
      return false;
    }
    if (options.dateFilter !== "all" && item.group !== options.dateFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.title,
      item.summary,
      item.eventType,
      item.patientName,
      item.appointmentId,
      item.id,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}