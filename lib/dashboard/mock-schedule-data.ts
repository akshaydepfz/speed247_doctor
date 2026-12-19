export type ScheduleBreak = { start: string; end: string };

export type WeeklyDaySchedule = {
  day: string;
  short: string;
  enabled: boolean;
  start: string;
  end: string;
  breaks: ScheduleBreak[];
};

export type LeaveRecord = {
  id: number;
  start: string;
  end: string;
  label: string;
  duration: string;
  days: number;
  reason: string;
  status: "Approved" | "Pending";
  leaveType: string;
};

export type SlotSettings = {
  duration: number;
  buffer: number;
  maxAppointments: number;
  minAdvanceHours: number;
  maxAdvanceDays: number;
  sameDayBookings: boolean;
};

export type ClinicInfo = {
  name: string;
  address: string;
  location: string;
  contact: string;
};

export const SCHEDULE_TIME_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
] as const;

export const BOOKED_SLOT_SAMPLE: Record<string, string> = {
  "Mon-10:00": "Marcus Vance",
  "Tue-11:00": "Elena Rostova",
  "Thu-09:00": "David Chen",
  "Fri-14:00": "Claire Bennett",
};

export const DEFAULT_WEEKLY_SCHEDULE: WeeklyDaySchedule[] = [
  {
    day: "Monday",
    short: "Mon",
    enabled: true,
    start: "09:00",
    end: "17:00",
    breaks: [{ start: "13:00", end: "14:00" }],
  },
  {
    day: "Tuesday",
    short: "Tue",
    enabled: true,
    start: "09:00",
    end: "17:00",
    breaks: [{ start: "13:00", end: "14:00" }],
  },
  {
    day: "Wednesday",
    short: "Wed",
    enabled: true,
    start: "09:00",
    end: "17:00",
    breaks: [{ start: "13:00", end: "14:00" }],
  },
  {
    day: "Thursday",
    short: "Thu",
    enabled: true,
    start: "09:00",
    end: "17:00",
    breaks: [{ start: "13:00", end: "14:00" }],
  },
  {
    day: "Friday",
    short: "Fri",
    enabled: true,
    start: "09:00",
    end: "17:00",
    breaks: [{ start: "13:00", end: "14:00" }],
  },
  {
    day: "Saturday",
    short: "Sat",
    enabled: true,
    start: "09:00",
    end: "13:00",
    breaks: [],
  },
  {
    day: "Sunday",
    short: "Sun",
    enabled: false,
    start: "09:00",
    end: "17:00",
    breaks: [],
  },
];

export const DEFAULT_LEAVE_RECORDS: LeaveRecord[] = [
  {
    id: 1,
    start: "2026-12-25",
    end: "2026-12-25",
    label: "Dec 25, 2026",
    duration: "1 day (Full Day)",
    days: 1,
    reason: "Christmas Day — Clinic Closed",
    status: "Approved",
    leaveType: "Full Day",
  },
  {
    id: 2,
    start: "2027-01-01",
    end: "2027-01-01",
    label: "Jan 01, 2027",
    duration: "1 day (Full Day)",
    days: 1,
    reason: "New Year's Day Holiday",
    status: "Approved",
    leaveType: "Full Day",
  },
];

export const DEFAULT_SLOT_SETTINGS: SlotSettings = {
  duration: 30,
  buffer: 5,
  maxAppointments: 16,
  minAdvanceHours: 2,
  maxAdvanceDays: 30,
  sameDayBookings: true,
};

export const DEFAULT_CLINIC_INFO: ClinicInfo = {
  name: "Speed 24/7 Cardiology Clinic — Back Bay",
  address: "450 Boylston St, Suite 310, Boston, MA 02116",
  location: "Boston, MA · Floor 3, Wing B",
  contact: "+1 (617) 555-0192 · clinic@speed247.health",
};

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function validateWeeklySchedule(days: WeeklyDaySchedule[]): boolean {
  return days.every((day) => {
    if (!day.enabled) return true;
    const start = timeToMinutes(day.start);
    const end = timeToMinutes(day.end);
    if (end <= start) return false;
    return day.breaks.every((brk) => {
      const breakStart = timeToMinutes(brk.start);
      const breakEnd = timeToMinutes(brk.end);
      return (
        breakEnd > breakStart && breakStart >= start && breakEnd <= end
      );
    });
  });
}

export function computeScheduleSummary(
  days: WeeklyDaySchedule[],
  leaveRecords: LeaveRecord[],
  durationMinutes: number,
) {
  const workingDays = days.filter((day) => day.enabled).length;
  let totalMinutes = 0;

  days.forEach((day) => {
    if (!day.enabled) return;
    let minutes = Math.max(0, timeToMinutes(day.end) - timeToMinutes(day.start));
    day.breaks.forEach((brk) => {
      minutes -= Math.max(
        0,
        timeToMinutes(brk.end) - timeToMinutes(brk.start),
      );
    });
    totalMinutes += Math.max(0, minutes);
  });

  const leaveDays = leaveRecords.reduce((acc, record) => acc + record.days, 0);

  return {
    workingDays,
    weeklyHours: `${(totalMinutes / 60).toFixed(1)}h`,
    durationLabel: `${durationMinutes}m`,
    leaveDays,
  };
}

export function formatDisplayDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export function buildLeaveLabel(start: string, end: string): string {
  const startLabel = formatDisplayDate(start);
  if (start === end) return startLabel;
  return `${startLabel} – ${formatDisplayDate(end)}`;
}

export function countInclusiveDays(start: string, end: string): number {
  const startDate = new Date(`${start}T12:00:00`);
  const endDate = new Date(`${end}T12:00:00`);
  const diff = endDate.getTime() - startDate.getTime();
  return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
}

export function buildLeaveDuration(
  days: number,
  leaveType: string,
): string {
  const dayLabel = days === 1 ? "day" : "days";
  return `${days} ${dayLabel} (${leaveType})`;
}