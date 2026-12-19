export type AppointmentStatus = "Confirmed" | "Pending" | "Completed";

export type OverviewAppointment = {
  id: string;
  bookingId: string;
  initials: string;
  name: string;
  time: string;
  type: "In-clinic" | "Video";
  status: AppointmentStatus;
  date: string;
};

export const OVERVIEW_APPOINTMENTS: OverviewAppointment[] = [
  {
    id: "apt-mock-4821",
    bookingId: "APT-4821",
    initials: "EM",
    name: "Elena Martinez",
    time: "08:45 AM",
    type: "In-clinic",
    status: "Completed",
    date: "2026-12-18",
  },
  {
    id: "apt-mock-4902",
    bookingId: "APT-4902",
    initials: "AP",
    name: "Arthur Pendelton",
    time: "09:30 AM",
    type: "Video",
    status: "Completed",
    date: "2026-12-18",
  },
  {
    id: "apt-mock-5114",
    bookingId: "APT-5114",
    initials: "MV",
    name: "Marcus Vance",
    time: "11:15 AM",
    type: "Video",
    status: "Confirmed",
    date: "2026-12-18",
  },
  {
    id: "apt-mock-5289",
    bookingId: "APT-5289",
    initials: "PN",
    name: "Priya Nair",
    time: "01:45 PM",
    type: "In-clinic",
    status: "Pending",
    date: "2026-12-18",
  },
  {
    id: "apt-mock-5310",
    bookingId: "APT-5310",
    initials: "DK",
    name: "David Kowalski",
    time: "03:00 PM",
    type: "Video",
    status: "Confirmed",
    date: "2026-12-18",
  },
  {
    id: "apt-mock-5342",
    bookingId: "APT-5342",
    initials: "CB",
    name: "Claire Beaumont",
    time: "04:15 PM",
    type: "In-clinic",
    status: "Confirmed",
    date: "2026-12-18",
  },
  {
    id: "apt-mock-5401",
    bookingId: "APT-5401",
    initials: "HA",
    name: "Hannah Al-Mansoor",
    time: "09:00 AM",
    type: "In-clinic",
    status: "Confirmed",
    date: "2026-12-19",
  },
  {
    id: "apt-mock-5418",
    bookingId: "APT-5418",
    initials: "RL",
    name: "Robert Lin",
    time: "10:30 AM",
    type: "Video",
    status: "Pending",
    date: "2026-12-19",
  },
  {
    id: "apt-mock-4712",
    bookingId: "APT-4712",
    initials: "SO",
    name: "Sofia Okafor",
    time: "02:00 PM",
    type: "In-clinic",
    status: "Completed",
    date: "2026-12-17",
  },
];

export type WeekDay = {
  day: string;
  num: string;
  date: string;
  count: number;
};

export const OVERVIEW_WEEK_DAYS: WeekDay[] = [
  { day: "Mon", num: "14", date: "2026-12-14", count: 4 },
  { day: "Tue", num: "15", date: "2026-12-15", count: 6 },
  { day: "Wed", num: "16", date: "2026-12-16", count: 5 },
  { day: "Thu", num: "17", date: "2026-12-17", count: 7 },
  { day: "Fri", num: "18", date: "2026-12-18", count: 6 },
  { day: "Sat", num: "19", date: "2026-12-19", count: 2 },
  { day: "Sun", num: "20", date: "2026-12-20", count: 0 },
];

export type EarningsPeriod = "week" | "month" | "year";

export const EARNINGS_BY_PERIOD: Record<
  EarningsPeriod,
  {
    monthly: string;
    weekly: string;
    pending: string;
    paid: string;
  }
> = {
  week: {
    monthly: "$14,820",
    weekly: "$3,640",
    pending: "$420",
    paid: "$3,220",
  },
  month: {
    monthly: "$14,820",
    weekly: "$3,640",
    pending: "$1,180",
    paid: "$13,640",
  },
  year: {
    monthly: "$14,820",
    weekly: "$3,640",
    pending: "$2,940",
    paid: "$148,200",
  },
};

export type UpcomingAppointment = {
  name: string;
  detail: string;
  status: AppointmentStatus;
};

export const UPCOMING_APPOINTMENTS: UpcomingAppointment[] = [
  {
    name: "Marcus Vance",
    detail: "Today, 11:15 AM · Video",
    status: "Confirmed",
  },
  {
    name: "Priya Nair",
    detail: "Today, 01:45 PM · In-clinic",
    status: "Pending",
  },
  {
    name: "David Kowalski",
    detail: "Today, 03:00 PM · Video",
    status: "Confirmed",
  },
  {
    name: "Hannah Al-Mansoor",
    detail: "Sat, Dec 19 · 09:00 AM · In-clinic",
    status: "Confirmed",
  },
];

export type PatientActivity = {
  name: string;
  time: string;
  description: string;
  icon: "prescription" | "completed" | "booked" | "rescheduled";
};

export const RECENT_PATIENT_ACTIVITY: PatientActivity[] = [
  {
    name: "Elena Martinez",
    time: "12m ago",
    description: "Prescription created (Lisinopril 10mg)",
    icon: "prescription",
  },
  {
    name: "Arthur Pendelton",
    time: "38m ago",
    description: "Consultation completed",
    icon: "completed",
  },
  {
    name: "Priya Nair",
    time: "1h ago",
    description: "Appointment booked for Today, 01:45 PM",
    icon: "booked",
  },
  {
    name: "Marcus Vance",
    time: "2h ago",
    description: "Appointment rescheduled to 11:15 AM",
    icon: "rescheduled",
  },
];