export type AppointmentListStatus =
  | "Confirmed"
  | "Pending"
  | "Completed"
  | "Cancelled"
  | "Rescheduled";

export type AppointmentDateKey = "today" | "upcoming" | "past";

export type PanelAppointment = {
  aptId: string;
  id: string;
  initials: string;
  name: string;
  ageGender: string;
  contact: string;
  date: string;
  dateKey: AppointmentDateKey;
  time: string;
  duration: string;
  type: "In-clinic" | "Video";
  reason: string;
  status: AppointmentListStatus;
  payment: string;
  notes: string;
  /** ISO date `YYYY-MM-DD` for sorting */
  appointmentDateIso?: string;
  slotStartTime?: string;
  bookedAt?: string;
};

export const PANEL_APPOINTMENTS: PanelAppointment[] = [
  {
    aptId: "APT-2026-841",
    id: "PT-4821",
    initials: "EM",
    name: "Elena Martinez",
    ageGender: "Female, 36 yrs",
    contact: "+1 (415) 602-1190 · e.martinez@email.com",
    date: "Dec 18, 2026",
    dateKey: "today",
    time: "08:45 AM",
    duration: "30 min",
    type: "In-clinic",
    reason: "Annual cardiac wellness check & ECG review",
    status: "Completed",
    payment: "Paid · $140.00",
    notes: "Normal sinus rhythm. Routine lipid panel ordered.",
  },
  {
    aptId: "APT-2026-842",
    id: "PT-4902",
    initials: "AP",
    name: "Arthur Pendelton",
    ageGender: "Male, 61 yrs",
    contact: "+1 (415) 774-2093 · a.pendelton@email.com",
    date: "Dec 18, 2026",
    dateKey: "today",
    time: "09:30 AM",
    duration: "20 min",
    type: "Video",
    reason: "Post-discharge medication reconciliation",
    status: "Completed",
    payment: "Paid · $95.00",
    notes: "Dosage confirmed. Follow-up in 4 weeks.",
  },
  {
    aptId: "APT-2026-843",
    id: "PT-5114",
    initials: "MV",
    name: "Marcus Vance",
    ageGender: "Male, 42 yrs",
    contact: "+1 (415) 890-3421 · m.vance@email.com",
    date: "Dec 18, 2026",
    dateKey: "today",
    time: "11:15 AM",
    duration: "30 min",
    type: "Video",
    reason: "Hypertension follow-up & home BP log review",
    status: "Confirmed",
    payment: "Paid · $120.00",
    notes:
      "Patient reports steady morning BP readings (124/78 mmHg).",
  },
  {
    aptId: "APT-2026-844",
    id: "PT-5289",
    initials: "PN",
    name: "Priya Nair",
    ageGender: "Female, 29 yrs",
    contact: "+1 (415) 332-8810 · p.nair@email.com",
    date: "Dec 18, 2026",
    dateKey: "today",
    time: "01:45 PM",
    duration: "30 min",
    type: "In-clinic",
    reason: "Palpitations & stress test consultation",
    status: "Pending",
    payment: "Pending · $150.00",
    notes: "Awaiting patient confirmation for afternoon slot.",
  },
  {
    aptId: "APT-2026-845",
    id: "PT-5310",
    initials: "DK",
    name: "David Kowalski",
    ageGender: "Male, 54 yrs",
    contact: "+1 (415) 491-0023 · d.kowalski@email.com",
    date: "Dec 18, 2026",
    dateKey: "today",
    time: "03:00 PM",
    duration: "20 min",
    type: "Video",
    reason: "Cholesterol lab results discussion",
    status: "Confirmed",
    payment: "Paid · $95.00",
    notes: "LDL reduced by 18% since previous quarter.",
  },
  {
    aptId: "APT-2026-846",
    id: "PT-5342",
    initials: "CB",
    name: "Claire Beaumont",
    ageGender: "Female, 47 yrs",
    contact: "+1 (415) 519-4402 · c.beaumont@email.com",
    date: "Dec 18, 2026",
    dateKey: "today",
    time: "04:15 PM",
    duration: "30 min",
    type: "In-clinic",
    reason: "New patient cardiovascular risk assessment",
    status: "Confirmed",
    payment: "Paid · $160.00",
    notes: "Intake forms and prior labs uploaded.",
  },
  {
    aptId: "APT-2026-847",
    id: "PT-5401",
    initials: "HA",
    name: "Hannah Al-Mansoor",
    ageGender: "Female, 38 yrs",
    contact: "+1 (415) 680-1244 · h.almansoor@email.com",
    date: "Dec 19, 2026",
    dateKey: "upcoming",
    time: "09:00 AM",
    duration: "30 min",
    type: "In-clinic",
    reason: "Chest tightness evaluation & echocardiogram",
    status: "Confirmed",
    payment: "Paid · $180.00",
    notes: "Echo scheduled prior to consult.",
  },
  {
    aptId: "APT-2026-848",
    id: "PT-5418",
    initials: "RL",
    name: "Robert Lin",
    ageGender: "Male, 50 yrs",
    contact: "+1 (415) 902-7731 · r.lin@email.com",
    date: "Dec 19, 2026",
    dateKey: "upcoming",
    time: "10:30 AM",
    duration: "20 min",
    type: "Video",
    reason: "Prescription renewal for beta-blocker",
    status: "Pending",
    payment: "Pending · $95.00",
    notes: "Awaiting pharmacy confirmation.",
  },
  {
    aptId: "APT-2026-835",
    id: "PT-4712",
    initials: "SO",
    name: "Sofia Okafor",
    ageGender: "Female, 44 yrs",
    contact: "+1 (415) 210-6531 · s.okafor@email.com",
    date: "Dec 17, 2026",
    dateKey: "past",
    time: "02:00 PM",
    duration: "30 min",
    type: "In-clinic",
    reason: "Routine blood pressure & ECG check",
    status: "Completed",
    payment: "Paid · $120.00",
    notes: "Cleared for 6-month follow-up.",
  },
  {
    aptId: "APT-2026-850",
    id: "PT-5499",
    initials: "NV",
    name: "Nadia Vance",
    ageGender: "Female, 33 yrs",
    contact: "+1 (415) 812-9910 · n.vance@email.com",
    date: "Dec 21, 2026",
    dateKey: "upcoming",
    time: "09:15 AM",
    duration: "30 min",
    type: "Video",
    reason: "Follow-up on Holter monitor findings",
    status: "Rescheduled",
    payment: "Paid · $120.00",
    notes: "Moved from Dec 17 at patient request.",
  },
  {
    aptId: "APT-2026-831",
    id: "PT-4605",
    initials: "TG",
    name: "Thomas Gallagher",
    ageGender: "Male, 66 yrs",
    contact: "+1 (415) 399-1208 · t.gallagher@email.com",
    date: "Dec 16, 2026",
    dateKey: "past",
    time: "11:00 AM",
    duration: "30 min",
    type: "In-clinic",
    reason: "Pacemaker battery & lead telemetry check",
    status: "Cancelled",
    payment: "Refunded · $140.00",
    notes: "Cancelled due to travel.",
  },
  {
    aptId: "APT-2026-852",
    id: "PT-5510",
    initials: "YM",
    name: "Yuki Morita",
    ageGender: "Female, 41 yrs",
    contact: "+1 (415) 745-3329 · y.morita@email.com",
    date: "Dec 20, 2026",
    dateKey: "upcoming",
    time: "01:00 PM",
    duration: "20 min",
    type: "Video",
    reason: "Initial telehealth cardiology consultation",
    status: "Pending",
    payment: "Pending · $95.00",
    notes: "New referral from primary care.",
  },
];

export const APPOINTMENT_STATUS_TABS = [
  "All",
  "Upcoming",
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

export type AppointmentStatusTab = (typeof APPOINTMENT_STATUS_TABS)[number];

export function filterAppointments(
  appointments: PanelAppointment[],
  options: {
    activeTab: AppointmentStatusTab;
    searchTerm: string;
    dateRange: "all" | "today" | "upcoming";
    typeFilter: "all" | "In-clinic" | "Video";
  },
): PanelAppointment[] {
  const q = options.searchTerm.trim().toLowerCase();
  return appointments.filter((item) => {
    if (options.activeTab === "Upcoming") {
      if (item.status === "Completed" || item.status === "Cancelled") {
        return false;
      }
    } else if (
      options.activeTab !== "All" &&
      item.status !== options.activeTab
    ) {
      return false;
    }
    if (options.dateRange === "today" && item.dateKey !== "today") {
      return false;
    }
    if (options.dateRange === "upcoming" && item.dateKey === "past") {
      return false;
    }
    if (options.typeFilter !== "all" && item.type !== options.typeFilter) {
      return false;
    }
    if (q) {
      const haystack = `${item.name} ${item.id} ${item.aptId}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function getAppointmentKpis(appointments: PanelAppointment[]) {
  const today = appointments.filter((a) => a.dateKey === "today").length;
  const pending = appointments.filter((a) => a.status === "Pending").length;
  const completed = appointments.filter((a) => a.status === "Completed").length;
  return {
    total: appointments.length,
    today,
    pending,
    completed,
  };
}