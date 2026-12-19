import type { DoctorEarningsApi } from "@/lib/api/doctor-earnings";
import type { DoctorNotificationApi } from "@/lib/api/doctor-notifications";
import type { DoctorPatientsListApi } from "@/lib/api/doctor-patients";
import { mapSummaryToPanelAppointment } from "@/lib/dashboard/doctor-appointment-mapper";
import type { DoctorAppointmentSummaryApi } from "@/lib/api/doctor-appointments";
import { formatInr } from "@/lib/dashboard/mock-earnings-data";
import type { ChartPoint } from "@/lib/dashboard/mock-earnings-data";
import type { PanelAppointment } from "@/lib/dashboard/mock-appointments-data";
import {
  EARNINGS_BY_PERIOD,
  OVERVIEW_APPOINTMENTS,
  RECENT_PATIENT_ACTIVITY,
  UPCOMING_APPOINTMENTS,
  type AppointmentStatus,
  type EarningsPeriod,
  type OverviewAppointment,
  type PatientActivity,
  type UpcomingAppointment,
  type WeekDay,
} from "@/lib/dashboard/mock-overview-data";
import { mapDoctorEarningsToPanel } from "@/lib/dashboard/doctor-earnings-mapper";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export type OverviewKpis = {
  todayAppointments: number;
  todayDeltaLabel: string;
  totalPatients: number;
  newPatientsMonthLabel: string;
  pendingConsultations: number;
  pendingLabel: string;
  monthEarnings: string;
  earningsDeltaLabel: string;
};

export type OverviewEarningsSummary = {
  monthly: string;
  weekly: string;
  pending: string;
  paid: string;
};

export type OverviewDashboardModel = {
  appointments: OverviewAppointment[];
  weekDays: WeekDay[];
  kpis: OverviewKpis;
  earningsSummary: OverviewEarningsSummary;
  chartPoints: ChartPoint[];
  upcoming: UpcomingAppointment[];
  activity: PatientActivity[];
};

export function todayIsoDate(reference = new Date()): string {
  const y = reference.getFullYear();
  const m = String(reference.getMonth() + 1).padStart(2, "0");
  const d = String(reference.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isoFromDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function mapOverviewStatus(
  status: PanelAppointment["status"],
): AppointmentStatus | null {
  if (status === "Cancelled" || status === "Rescheduled") return null;
  if (status === "Completed") return "Completed";
  if (status === "Pending") return "Pending";
  return "Confirmed";
}

export function mapPanelAppointmentsToOverview(
  items: PanelAppointment[],
): OverviewAppointment[] {
  const mapped: OverviewAppointment[] = [];
  for (const item of items) {
    const status = mapOverviewStatus(item.status);
    if (!status || !item.appointmentDateIso) continue;
    mapped.push({
      id: item.id,
      bookingId: item.aptId,
      initials: item.initials,
      name: item.name,
      time: item.time,
      type: item.type,
      status,
      date: item.appointmentDateIso,
    });
  }
  return mapped;
}

export function mapApiAppointmentsToOverview(
  items: DoctorAppointmentSummaryApi[],
): OverviewAppointment[] {
  return mapPanelAppointmentsToOverview(items.map(mapSummaryToPanelAppointment));
}

export function buildOverviewWeekDays(
  appointments: OverviewAppointment[],
  reference = new Date(),
): WeekDay[] {
  const start = new Date(reference);
  const weekday = start.getDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  start.setDate(start.getDate() + mondayOffset);

  const days: WeekDay[] = [];
  for (let index = 0; index < 7; index += 1) {
    const current = new Date(start);
    current.setDate(start.getDate() + index);
    const iso = isoFromDate(current);
    const count = appointments.filter(
      (item) => item.date === iso,
    ).length;
    days.push({
      day: WEEKDAY_LABELS[index],
      num: String(current.getDate()),
      date: iso,
      count,
    });
  }
  return days;
}

export function formatOverviewWeekRange(weekDays: WeekDay[]): string {
  if (weekDays.length < 7) return "";
  const start = weekDays[0];
  const end = weekDays[6];
  const startParsed = Date.parse(`${start.date}T12:00:00`);
  const endParsed = Date.parse(`${end.date}T12:00:00`);
  if (Number.isNaN(startParsed) || Number.isNaN(endParsed)) {
    return `${start.date} – ${end.date}`;
  }
  const startLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(startParsed));
  const endLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(endParsed));
  return `${startLabel} – ${endLabel}`;
}

export function formatOverviewSelectedDate(iso: string): string {
  const parsed = Date.parse(`${iso}T12:00:00`);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

function countAppointmentsOnDate(
  appointments: OverviewAppointment[],
  iso: string,
): number {
  return appointments.filter((item) => item.date === iso).length;
}

export function buildOverviewKpis(options: {
  appointments: OverviewAppointment[];
  patients?: DoctorPatientsListApi | null;
  earnings?: DoctorEarningsApi | null;
  reference?: Date;
}): OverviewKpis {
  const reference = options.reference ?? new Date();
  const today = todayIsoDate(reference);
  const yesterdayDate = new Date(reference);
  yesterdayDate.setDate(reference.getDate() - 1);
  const yesterday = isoFromDate(yesterdayDate);

  const todayCount = countAppointmentsOnDate(options.appointments, today);
  const yesterdayCount = countAppointmentsOnDate(options.appointments, yesterday);
  const delta = todayCount - yesterdayCount;
  const todayDeltaLabel =
    delta === 0
      ? "Same as yesterday"
      : `${delta > 0 ? "+" : ""}${delta} vs yesterday`;

  const pendingConsultations = options.appointments.filter((item) => {
    if (item.status === "Pending") return true;
    return item.date === today && item.status === "Confirmed";
  }).length;

  const stats = options.patients?.stats;
  const totalPatients = stats?.totalPatients ?? 0;
  const newMonth = stats?.newThisMonth ?? 0;
  const newPatientsMonthLabel =
    newMonth > 0 ? `+${newMonth} this month` : "No new patients this month";

  const kpi = options.earnings?.kpi;
  const monthEarnings = kpi ? formatInr(kpi.monthEarningsInr) : "₹0";
  const trend = kpi?.totalTrendPercent ?? 0;
  const earningsDeltaLabel =
    trend === 0 ? "No change vs prior period" : `${trend > 0 ? "+" : ""}${trend}% vs last mo`;

  return {
    todayAppointments: todayCount,
    todayDeltaLabel,
    totalPatients,
    newPatientsMonthLabel,
    pendingConsultations,
    pendingLabel: "Awaiting completion",
    monthEarnings,
    earningsDeltaLabel,
  };
}

export function mapEarningsToOverviewSummary(
  data: DoctorEarningsApi | null,
  period: EarningsPeriod,
): OverviewEarningsSummary {
  if (!data) {
    const mock = EARNINGS_BY_PERIOD[period];
    return {
      monthly: mock.monthly.replace("$", "₹"),
      weekly: mock.weekly.replace("$", "₹"),
      pending: mock.pending.replace("$", "₹"),
      paid: mock.paid.replace("$", "₹"),
    };
  }
  const { kpi } = data;
  const paidInr = Math.max(0, kpi.monthEarningsInr - kpi.pendingAmountInr);
  return {
    monthly: formatInr(kpi.monthEarningsInr),
    weekly: formatInr(kpi.weekEarningsInr),
    pending: formatInr(kpi.pendingAmountInr),
    paid: formatInr(data.monthSettledInr || paidInr),
  };
}

export function chartPointsForOverviewPeriod(
  data: DoctorEarningsApi | null,
  period: EarningsPeriod,
): ChartPoint[] {
  if (!data) return [];
  const panel = mapDoctorEarningsToPanel(data);
  if (period === "year") return panel.chart.monthly;
  if (period === "week") return panel.chart.daily.slice(-7);
  return panel.chart.daily;
}

function formatUpcomingDetail(
  item: OverviewAppointment,
  today: string,
): string {
  const typeLabel = item.type;
  if (item.date === today) {
    return `Today, ${item.time} · ${typeLabel}`;
  }
  const parsed = Date.parse(`${item.date}T12:00:00`);
  const dayLabel = Number.isNaN(parsed)
    ? item.date
    : new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(new Date(parsed));
  return `${dayLabel} · ${item.time} · ${typeLabel}`;
}

export function buildUpcomingAppointments(
  appointments: OverviewAppointment[],
  reference = new Date(),
  limit = 4,
): UpcomingAppointment[] {
  const today = todayIsoDate(reference);

  return [...appointments]
    .filter((item) => item.status !== "Completed" && item.date >= today)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    )
    .slice(0, limit)
    .map((item) => ({
      name: item.name,
      detail: formatUpcomingDetail(item, today),
      status: item.status,
    }));
}

function mapNotificationIcon(eventType: string): PatientActivity["icon"] {
  const value = eventType.toLowerCase();
  if (value.includes("prescription")) return "prescription";
  if (value.includes("complete")) return "completed";
  if (value.includes("book") || value.includes("created")) return "booked";
  return "rescheduled";
}

export function mapNotificationsToActivity(
  notifications: DoctorNotificationApi[],
  limit = 4,
): PatientActivity[] {
  return notifications.slice(0, limit).map((item) => ({
    name: item.patientName?.trim() || "Patient",
    time: item.timeAgo?.trim() || "Recently",
    description: item.summary?.trim() || item.message?.trim() || item.title,
    icon: mapNotificationIcon(item.eventType),
  }));
}

export function buildMockOverviewDashboard(
  earningsPeriod: EarningsPeriod,
  reference = new Date(),
): OverviewDashboardModel {
  const appointments = OVERVIEW_APPOINTMENTS;
  return {
    appointments,
    weekDays: buildOverviewWeekDays(appointments, reference),
    kpis: {
      todayAppointments: countAppointmentsOnDate(
        appointments,
        todayIsoDate(reference),
      ),
      todayDeltaLabel: "+2 vs yesterday",
      totalPatients: 1428,
      newPatientsMonthLabel: "+34 this month",
      pendingConsultations: 5,
      pendingLabel: "Awaiting completion",
      monthEarnings: EARNINGS_BY_PERIOD.month.monthly.replace("$", "₹"),
      earningsDeltaLabel: "+11.4% vs last mo",
    },
    earningsSummary: mapEarningsToOverviewSummary(null, earningsPeriod),
    chartPoints: [],
    upcoming: UPCOMING_APPOINTMENTS,
    activity: RECENT_PATIENT_ACTIVITY,
  };
}

export function buildOverviewFromApi(options: {
  appointmentSummaries: DoctorAppointmentSummaryApi[];
  patients: DoctorPatientsListApi | null;
  earnings: DoctorEarningsApi | null;
  notifications: DoctorNotificationApi[];
  earningsPeriod: EarningsPeriod;
  reference?: Date;
}): OverviewDashboardModel {
  const reference = options.reference ?? new Date();
  const appointments = mapApiAppointmentsToOverview(
    options.appointmentSummaries,
  );
  return {
    appointments,
    weekDays: buildOverviewWeekDays(appointments, reference),
    kpis: buildOverviewKpis({
      appointments,
      patients: options.patients,
      earnings: options.earnings,
      reference,
    }),
    earningsSummary: mapEarningsToOverviewSummary(
      options.earnings,
      options.earningsPeriod,
    ),
    chartPoints: chartPointsForOverviewPeriod(
      options.earnings,
      options.earningsPeriod,
    ),
    upcoming: buildUpcomingAppointments(appointments, reference),
    activity: mapNotificationsToActivity(options.notifications),
  };
}