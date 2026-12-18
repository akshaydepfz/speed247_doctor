export type SettingsSectionId =
  | "account"
  | "security"
  | "notifications"
  | "preferences"
  | "privacy";

export type NotificationChannel = "inApp" | "email" | "sms";

export type NotificationPreferenceRow = {
  id: string;
  title: string;
  description: string;
  channels: Record<NotificationChannel, boolean>;
};

export type AccountSettingsState = {
  accountName: string;
  phone: string;
};

export type AppPreferencesState = {
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";
};

export type PrivacySettingsState = {
  publicDirectory: boolean;
  anonymizedAnalytics: boolean;
};

export type ActiveSession = {
  id: string;
  deviceLabel: string;
  locationLine: string;
  status: "current" | "remote";
  lastActive?: string;
};

export const SETTINGS_ACCOUNT_META = {
  accountId: "DOC-247-0891",
  email: "s.jenkins@speed247.health",
  createdAt: "January 12, 2025",
  lastLogin: "Dec 18, 2026 · 07:12 AM (San Francisco, CA)",
};

export const DEFAULT_ACCOUNT_SETTINGS: AccountSettingsState = {
  accountName: "Dr. Sarah Jenkins",
  phone: "+1 (415) 890-3412",
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferenceRow[] = [
  {
    id: "appointments",
    title: "New & Confirmed Appointments",
    description: "When a patient books or confirms an in-clinic visit.",
    channels: { inApp: true, email: true, sms: false },
  },
  {
    id: "cancellations",
    title: "Cancellations & Rescheduling",
    description: "When a patient cancels or moves a clinic slot.",
    channels: { inApp: true, email: true, sms: true },
  },
  {
    id: "check-in",
    title: "Patient Check-in at Reception",
    description: "Real-time alert when a patient arrives at the front desk.",
    channels: { inApp: true, email: false, sms: false },
  },
  {
    id: "payments",
    title: "Payment & Payout Updates",
    description: "Consultation settlements and bank transfer confirmations.",
    channels: { inApp: true, email: true, sms: false },
  },
  {
    id: "system",
    title: "Important System Notifications",
    description: "Security alerts, compliance exports, and maintenance notices.",
    channels: { inApp: true, email: true, sms: false },
  },
];

export const DEFAULT_APP_PREFERENCES: AppPreferencesState = {
  language: "en-us",
  timezone: "america-los_angeles",
  dateFormat: "mdy",
  timeFormat: "12h",
};

export const LANGUAGE_OPTIONS = [
  { value: "en-us", label: "English (US)" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
];

export const TIMEZONE_OPTIONS = [
  {
    value: "america-los_angeles",
    label: "America/Los_Angeles (PST/PDT)",
  },
  { value: "america-new_york", label: "America/New_York (EST/EDT)" },
  { value: "utc", label: "UTC" },
];

export const DATE_FORMAT_OPTIONS = [
  {
    value: "mdy",
    label: "MMM DD, YYYY (Dec 18, 2026)",
  },
  { value: "dmy", label: "DD/MM/YYYY (18/12/2026)" },
  { value: "ymd", label: "YYYY-MM-DD (2026-12-18)" },
];

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettingsState = {
  publicDirectory: true,
  anonymizedAnalytics: true,
};

export const DEFAULT_ACTIVE_SESSIONS: ActiveSession[] = [
  {
    id: "mac-clinic",
    deviceLabel: "Chrome on macOS · Clinic Office",
    locationLine: "San Francisco, CA · Current session",
    status: "current",
  },
  {
    id: "ipad-room",
    deviceLabel: "Safari on iPadOS · Consultation Room 3B",
    locationLine: "Last active Yesterday, 5:40 PM",
    status: "remote",
  },
];

export type PasswordStrength = {
  score: number;
  width: string;
  label: string;
  barClass: string;
};

export function computePasswordStrength(password: string): PasswordStrength {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const widths = ["0%", "25%", "50%", "75%", "100%"];
  const labels = ["Enter password", "Weak", "Fair", "Good", "Strong"];
  const colors = [
    "bg-outline-strong",
    "bg-error",
    "bg-warning",
    "bg-primary",
    "bg-success",
  ];

  return {
    score,
    width: widths[score] ?? "0%",
    label: labels[score] ?? "Enter password",
    barClass: colors[score] ?? "bg-outline-strong",
  };
}

export function cloneNotificationPreferences(
  rows: NotificationPreferenceRow[],
): NotificationPreferenceRow[] {
  return rows.map((row) => ({
    ...row,
    channels: { ...row.channels },
  }));
}