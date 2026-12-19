"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  CalendarCheck,
  CalendarOff,
  CalendarPlus,
  Clock,
  Pencil,
  Plus,
  Save,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import {
  buildLeaveDuration,
  buildLeaveLabel,
  computeScheduleSummary,
  countInclusiveDays,
  DEFAULT_CLINIC_INFO,
  DEFAULT_LEAVE_RECORDS,
  DEFAULT_SLOT_SETTINGS,
  DEFAULT_WEEKLY_SCHEDULE,
  SCHEDULE_TIME_SLOTS,
  timeToMinutes,
  validateWeeklySchedule,
  type ClinicInfo,
  type LeaveRecord,
  type SlotSettings,
  type WeeklyDaySchedule,
} from "@/lib/dashboard/mock-schedule-data";
import {
  fetchDoctorSchedule,
  mergeLeaveRecordFromModal,
  saveDoctorSchedule,
} from "@/lib/api/doctor-schedule";

export function ScheduleContent() {
  const [weeklySchedule, setWeeklySchedule] = useState(
    DEFAULT_WEEKLY_SCHEDULE,
  );
  const [slotSettings, setSlotSettings] = useState<SlotSettings>(
    DEFAULT_SLOT_SETTINGS,
  );
  const [clinicInfo, setClinicInfo] = useState<ClinicInfo>(DEFAULT_CLINIC_INFO);
  const [leaveRecords, setLeaveRecords] = useState<LeaveRecord[]>(
    DEFAULT_LEAVE_RECORDS,
  );
  const [bookedSlots, setBookedSlots] = useState<Record<string, string>>({});
  const [publishedAt, setPublishedAt] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [clinicModalOpen, setClinicModalOpen] = useState(false);
  const [deleteLeaveId, setDeleteLeaveId] = useState<number | null>(null);

  const applySchedulePayload = useCallback(
    (data: {
      weeklySchedule: WeeklyDaySchedule[];
      slotSettings: SlotSettings;
      clinicInfo: ClinicInfo;
      leaveRecords: LeaveRecord[];
      bookedSlots: Record<string, string>;
      publishedAt?: string | null;
    }) => {
      setWeeklySchedule(data.weeklySchedule);
      setSlotSettings(data.slotSettings);
      setClinicInfo(data.clinicInfo);
      setLeaveRecords(data.leaveRecords);
      setBookedSlots(data.bookedSlots);
      setPublishedAt(data.publishedAt ?? null);
    },
    [],
  );

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorSchedule();
    if (result.kind === "success") {
      applySchedulePayload(result.data);
      setHasUnsaved(false);
      setLoading(false);
      return;
    }
    setLoadError(result.message);
    setLoading(false);
  }, [applySchedulePayload]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const scheduleValid = useMemo(
    () => validateWeeklySchedule(weeklySchedule),
    [weeklySchedule],
  );

  const summary = useMemo(
    () =>
      computeScheduleSummary(
        weeklySchedule,
        leaveRecords,
        slotSettings.duration,
      ),
    [leaveRecords, slotSettings.duration, weeklySchedule],
  );

  function markUnsaved() {
    setHasUnsaved(true);
  }

  async function saveSchedule() {
    if (!scheduleValid || saving) return;
    setSaving(true);
    setSaveError(null);
    const result = await saveDoctorSchedule({
      weeklySchedule,
      slotSettings,
      clinicInfo,
      leaveRecords,
    });
    setSaving(false);
    if (result.kind !== "success") {
      setSaveError(result.message);
      return;
    }
    applySchedulePayload(result.data);
    setHasUnsaved(false);
  }

  function updateDay(index: number, patch: Partial<WeeklyDaySchedule>) {
    setWeeklySchedule((days) =>
      days.map((day, i) => (i === index ? { ...day, ...patch } : day)),
    );
    markUnsaved();
  }

  function addBreak(dayIndex: number) {
    setWeeklySchedule((days) =>
      days.map((day, i) =>
        i === dayIndex
          ? {
              ...day,
              breaks: [...day.breaks, { start: "13:00", end: "14:00" }],
            }
          : day,
      ),
    );
    markUnsaved();
  }

  function removeBreak(dayIndex: number, breakIndex: number) {
    setWeeklySchedule((days) =>
      days.map((day, i) =>
        i === dayIndex
          ? {
              ...day,
              breaks: day.breaks.filter((_, bi) => bi !== breakIndex),
            }
          : day,
      ),
    );
    markUnsaved();
  }

  function updateBreak(
    dayIndex: number,
    breakIndex: number,
    field: "start" | "end",
    value: string,
  ) {
    setWeeklySchedule((days) =>
      days.map((day, i) => {
        if (i !== dayIndex) return day;
        return {
          ...day,
          breaks: day.breaks.map((brk, bi) =>
            bi === breakIndex ? { ...brk, [field]: value } : brk,
          ),
        };
      }),
    );
    markUnsaved();
  }

  function patchSlotSettings(patch: Partial<SlotSettings>) {
    setSlotSettings((current) => ({ ...current, ...patch }));
    markUnsaved();
  }

  function addLeave(record: Omit<LeaveRecord, "id" | "label" | "duration" | "days" | "status"> & {
    days: number;
    label: string;
    duration: string;
  }) {
    const id = leaveRecords.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    setLeaveRecords((items) => [
      ...items,
      mergeLeaveRecordFromModal(record, id),
    ]);
    markUnsaved();
  }

  function confirmDeleteLeave() {
    if (deleteLeaveId == null) return;
    setLeaveRecords((items) => items.filter((item) => item.id !== deleteLeaveId));
    setDeleteLeaveId(null);
    markUnsaved();
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <ScheduleLoadingState />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <ScheduleErrorState message={loadError} onRetry={() => void loadSchedule()} />
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <ScheduleHeader
          hasUnsaved={hasUnsaved}
          publishedAt={publishedAt}
          onSave={() => void saveSchedule()}
          saveDisabled={!scheduleValid || saving}
          saving={saving}
        />
        {saveError ? (
          <div
            role="alert"
            className="rounded-md border border-error/30 bg-error-container px-gutter-md py-3 text-body-sm text-on-error-container"
          >
            {saveError}
          </div>
        ) : null}

        <SummaryRow summary={summary} />

        <WeeklyScheduleSection
          days={weeklySchedule}
          scheduleValid={scheduleValid}
          onToggle={(index, enabled) => updateDay(index, { enabled })}
          onStartChange={(index, start) => updateDay(index, { start })}
          onEndChange={(index, end) => updateDay(index, { end })}
          onAddBreak={addBreak}
          onRemoveBreak={removeBreak}
          onBreakChange={updateBreak}
        />

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          <SlotSettingsSection
            settings={slotSettings}
            onChange={patchSlotSettings}
          />
          <ClinicInfoSection
            clinic={clinicInfo}
            onEdit={() => setClinicModalOpen(true)}
          />
        </div>

        <CalendarPreviewSection days={weeklySchedule} bookedSlots={bookedSlots} />

        <LeaveSection
          records={leaveRecords}
          onAdd={() => setLeaveModalOpen(true)}
          onDelete={(id) => setDeleteLeaveId(id)}
        />
      </main>

      {leaveModalOpen ? (
        <LeaveModal
          onClose={() => setLeaveModalOpen(false)}
          onSave={(payload) => {
            addLeave(payload);
            setLeaveModalOpen(false);
          }}
        />
      ) : null}

      {clinicModalOpen ? (
        <ClinicEditModal
          clinic={clinicInfo}
          onClose={() => setClinicModalOpen(false)}
          onSave={(next) => {
            setClinicInfo(next);
            setClinicModalOpen(false);
            markUnsaved();
          }}
        />
      ) : null}

      {deleteLeaveId != null ? (
        <DeleteLeaveModal
          onCancel={() => setDeleteLeaveId(null)}
          onConfirm={confirmDeleteLeave}
        />
      ) : null}
    </>
  );
}

function ScheduleLoadingState() {
  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="h-10 w-72 animate-pulse rounded bg-surface-container-high" />
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-md border border-outline bg-surface-container"
          />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-md border border-outline bg-surface-container" />
    </div>
  );
}

function ScheduleErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <section className="flex flex-col items-start gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <h1 className="text-headline-md font-semibold text-on-surface">
        Schedule & Availability
      </h1>
      <p className="text-body-md text-on-surface-variant">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
      >
        Retry
      </button>
    </section>
  );
}

function ScheduleHeader({
  hasUnsaved,
  publishedAt,
  onSave,
  saveDisabled,
  saving,
}: {
  hasUnsaved: boolean;
  publishedAt: string | null;
  onSave: () => void;
  saveDisabled: boolean;
  saving: boolean;
}) {
  return (
    <section className="flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="text-headline-lg font-semibold text-on-surface">
          Schedule & Availability
        </h1>
        <p className="text-body-md text-on-surface-variant">
          Manage your clinic working hours and patient appointment availability.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {publishedAt && !hasUnsaved ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-1 text-label-sm font-semibold text-on-success-container">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
            Published
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
            Draft
          </span>
        )}
        {hasUnsaved ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container px-2.5 py-1 text-label-sm font-semibold text-on-warning-container">
            Unsaved Changes
          </span>
        ) : null}
        <button
          type="button"
          onClick={onSave}
          disabled={saveDisabled}
          className="inline-flex items-center gap-gutter-sm rounded bg-primary px-4 py-2.5 text-label-lg font-medium text-on-primary hover:bg-dark-teal disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden />
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </section>
  );
}

function SummaryRow({
  summary,
}: {
  summary: ReturnType<typeof computeScheduleSummary>;
}) {
  const items = [
    {
      label: "Working Days / Week",
      value: String(summary.workingDays),
      hint: "Clinic days",
      icon: CalendarCheck,
      iconClass: "bg-primary-container text-on-primary-container",
    },
    {
      label: "Total Hours / Week",
      value: summary.weeklyHours,
      hint: "Excl. breaks",
      icon: Clock,
      iconClass: "bg-secondary-container text-on-secondary-container",
    },
    {
      label: "Appointment Duration",
      value: summary.durationLabel,
      hint: "Per clinic visit",
      icon: Timer,
      iconClass: "bg-success-container text-on-success-container",
    },
    {
      label: "Upcoming Leave Days",
      value: String(summary.leaveDays),
      hint: "Scheduled off",
      icon: CalendarOff,
      iconClass: "bg-warning-container text-on-warning-container",
    },
  ];

  return (
    <section
      aria-label="Schedule Summary"
      className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-label-lg font-medium text-on-surface-variant">
              {item.label}
            </span>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded ${item.iconClass}`}
            >
              <item.icon className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="text-display-md font-semibold text-on-surface tabular-nums">
              {item.value}
            </span>
            <span className="truncate text-body-sm text-on-surface-variant">
              {item.hint}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}

function WeeklyScheduleSection({
  days,
  scheduleValid,
  onToggle,
  onStartChange,
  onEndChange,
  onAddBreak,
  onRemoveBreak,
  onBreakChange,
}: {
  days: WeeklyDaySchedule[];
  scheduleValid: boolean;
  onToggle: (index: number, enabled: boolean) => void;
  onStartChange: (index: number, start: string) => void;
  onEndChange: (index: number, end: string) => void;
  onAddBreak: (index: number) => void;
  onRemoveBreak: (dayIndex: number, breakIndex: number) => void;
  onBreakChange: (
    dayIndex: number,
    breakIndex: number,
    field: "start" | "end",
    value: string,
  ) => void;
}) {
  return (
    <section className="flex flex-col rounded-md border border-outline bg-surface-container">
      <div className="flex flex-col gap-2 border-b border-outline p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Weekly Working Schedule
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Configure clinic hours and daily breaks for each day of the week.
          </p>
        </div>
        {!scheduleValid ? (
          <span className="text-body-sm text-error">
            Please resolve invalid time ranges before saving.
          </span>
        ) : null}
      </div>
      <div className="divide-y divide-outline">
        {days.map((day, index) => (
          <WeeklyDayRow
            key={day.day}
            day={day}
            onToggle={(enabled) => onToggle(index, enabled)}
            onStartChange={(start) => onStartChange(index, start)}
            onEndChange={(end) => onEndChange(index, end)}
            onAddBreak={() => onAddBreak(index)}
            onRemoveBreak={(breakIndex) => onRemoveBreak(index, breakIndex)}
            onBreakChange={(breakIndex, field, value) =>
              onBreakChange(index, breakIndex, field, value)
            }
          />
        ))}
      </div>
    </section>
  );
}

function WeeklyDayRow({
  day,
  onToggle,
  onStartChange,
  onEndChange,
  onAddBreak,
  onRemoveBreak,
  onBreakChange,
}: {
  day: WeeklyDaySchedule;
  onToggle: (enabled: boolean) => void;
  onStartChange: (start: string) => void;
  onEndChange: (end: string) => void;
  onAddBreak: () => void;
  onRemoveBreak: (breakIndex: number) => void;
  onBreakChange: (
    breakIndex: number,
    field: "start" | "end",
    value: string,
  ) => void;
}) {
  return (
    <div
      className={`flex flex-col justify-between gap-gutter-md p-gutter-md lg:flex-row lg:items-center lg:px-gutter-lg ${day.enabled ? "" : "bg-surface-container-low/50"}`}
    >
      <div className="flex shrink-0 items-center justify-between lg:w-48">
        <DayToggle day={day} onToggle={onToggle} />
        <span
          className={`rounded-full px-2 py-0.5 text-label-sm font-semibold lg:hidden ${day.enabled ? "bg-secondary-container text-on-secondary-container" : "bg-surface-container-high text-on-surface"}`}
        >
          {day.enabled ? "Working" : "Off"}
        </span>
      </div>

      {day.enabled ? (
        <WorkingHoursEditor
          day={day}
          onStartChange={onStartChange}
          onEndChange={onEndChange}
          onAddBreak={onAddBreak}
          onRemoveBreak={onRemoveBreak}
          onBreakChange={onBreakChange}
        />
      ) : (
        <div className="flex-1 text-body-sm text-on-surface-variant">
          Clinic closed — no appointments scheduled
        </div>
      )}
    </div>
  );
}

function DayToggle({
  day,
  onToggle,
}: {
  day: WeeklyDaySchedule;
  onToggle: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={day.enabled}
        onChange={(e) => onToggle(e.target.checked)}
        aria-label={`Toggle ${day.day}`}
        className="h-4 w-4 rounded border-outline text-primary focus:ring-primary"
      />
      <span
        className={`text-label-lg font-medium ${day.enabled ? "text-on-surface" : "text-on-surface-variant"}`}
      >
        {day.day}
      </span>
    </div>
  );
}

function WorkingHoursEditor({
  day,
  onStartChange,
  onEndChange,
  onAddBreak,
  onRemoveBreak,
  onBreakChange,
}: {
  day: WeeklyDaySchedule;
  onStartChange: (start: string) => void;
  onEndChange: (end: string) => void;
  onAddBreak: () => void;
  onRemoveBreak: (breakIndex: number) => void;
  onBreakChange: (
    breakIndex: number,
    field: "start" | "end",
    value: string,
  ) => void;
}) {
  return (
    <div className="flex flex-1 flex-wrap items-center gap-gutter-sm">
      <TimeField label="Start" value={day.start} onChange={onStartChange} />
      <TimeField label="End" value={day.end} onChange={onEndChange} />

      <div className="flex flex-wrap items-center gap-2 lg:ml-4">
        {day.breaks.map((brk, breakIndex) => (
          <div
            key={`${day.day}-break-${breakIndex}`}
            className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container-low px-2.5 py-1"
          >
            <span className="text-label-sm font-medium text-on-surface-variant">
              Break:
            </span>
            <input
              type="time"
              value={brk.start}
              onChange={(e) =>
                onBreakChange(breakIndex, "start", e.target.value)
              }
              aria-label={`${day.day} break start`}
              className="border-0 bg-transparent p-0 text-body-sm text-on-surface tabular-nums focus:ring-0"
            />
            <span className="text-on-surface-variant">–</span>
            <input
              type="time"
              value={brk.end}
              onChange={(e) => onBreakChange(breakIndex, "end", e.target.value)}
              aria-label={`${day.day} break end`}
              className="border-0 bg-transparent p-0 text-body-sm text-on-surface tabular-nums focus:ring-0"
            />
            <button
              type="button"
              onClick={() => onRemoveBreak(breakIndex)}
              aria-label="Remove break"
              className="ml-1 text-error hover:opacity-80"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={onAddBreak}
          className="inline-flex items-center gap-1 rounded border border-dashed border-outline-strong px-2.5 py-1 text-label-sm font-medium text-primary hover:border-primary"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add Break
        </button>
      </div>
    </div>
  );
}

function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-label-sm font-medium text-on-surface-variant">
        {label}
      </label>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-outline bg-surface-container-low px-2.5 py-1.5 text-body-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
      />
    </div>
  );
}

function SlotSettingsSection({
  settings,
  onChange,
}: {
  settings: SlotSettings;
  onChange: (patch: Partial<SlotSettings>) => void;
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:col-span-7 lg:p-gutter-lg">
      <SectionIntro
        title="Appointment Slot Settings"
        subtitle="Control clinic visit duration, buffers, and booking rules."
      />
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        <SelectField
          label="Appointment Duration"
          value={String(settings.duration)}
          onChange={(value) => onChange({ duration: Number(value) })}
          options={[
            ["10", "10 minutes"],
            ["15", "15 minutes"],
            ["20", "20 minutes"],
            ["30", "30 minutes"],
            ["45", "45 minutes"],
            ["60", "60 minutes"],
          ]}
        />
        <SelectField
          label="Buffer Between Visits"
          value={String(settings.buffer)}
          onChange={(value) => onChange({ buffer: Number(value) })}
          options={[
            ["0", "No buffer"],
            ["5", "5 minutes"],
            ["10", "10 minutes"],
            ["15", "15 minutes"],
          ]}
        />
        <div>
          <label
            htmlFor="setting-max-apts"
            className="text-label-lg font-medium text-on-surface"
          >
            Max Appointments / Day
          </label>
          <input
            id="setting-max-apts"
            type="number"
            min={1}
            max={50}
            value={settings.maxAppointments}
            onChange={(e) =>
              onChange({ maxAppointments: Number(e.target.value) || 1 })
            }
            className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
        <SelectField
          label="Min Advance Booking"
          value={String(settings.minAdvanceHours)}
          onChange={(value) => onChange({ minAdvanceHours: Number(value) })}
          options={[
            ["1", "1 hour before"],
            ["2", "2 hours before"],
            ["4", "4 hours before"],
            ["24", "24 hours before"],
          ]}
        />
        <SelectField
          label="Max Advance Period"
          value={String(settings.maxAdvanceDays)}
          onChange={(value) => onChange({ maxAdvanceDays: Number(value) })}
          options={[
            ["14", "14 days ahead"],
            ["30", "30 days ahead"],
            ["60", "60 days ahead"],
            ["90", "90 days ahead"],
          ]}
        />
        <SameDayToggle
          checked={settings.sameDayBookings}
          onChange={(checked) => onChange({ sameDayBookings: checked })}
        />
      </div>
    </section>
  );
}

function SameDayToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between self-end rounded border border-outline bg-surface-container-low px-3 py-2.5">
      <div className="flex flex-col">
        <span className="text-label-lg font-medium text-on-surface">
          Same-Day Bookings
        </span>
        <span className="text-body-sm text-on-surface-variant">
          Allow clinic walk-in/same-day
        </span>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label="Allow same-day bookings"
        className="h-4 w-4 rounded border-outline text-primary focus:ring-primary"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <div>
      <label className="text-label-lg font-medium text-on-surface">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

function ClinicInfoSection({
  clinic,
  onEdit,
}: {
  clinic: ClinicInfo;
  onEdit: () => void;
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:col-span-5 lg:p-gutter-lg">
      <div className="flex items-center justify-between border-b border-outline pb-3">
        <SectionIntro
          title="Clinic Information"
          subtitle="Physical practice details"
          compact
        />
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
        >
          <Pencil className="h-3.5 w-3.5 text-primary" aria-hidden />
          Edit
        </button>
      </div>
      <div className="flex flex-col gap-3">
        <InfoRow label="Clinic Name" value={clinic.name} />
        <InfoRow label="Clinic Address" value={clinic.address} />
        <InfoRow label="Location" value={clinic.location} />
        <InfoRow label="Contact Information" value={clinic.contact} />
      </div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
        {label}
      </span>
      <p className="text-body-md text-on-surface">{value}</p>
    </div>
  );
}

function CalendarPreviewSection({
  days,
  bookedSlots,
}: {
  days: WeeklyDaySchedule[];
  bookedSlots: Record<string, string>;
}) {
  return (
    <section className="flex flex-col overflow-hidden rounded-md border border-outline bg-surface-container">
      <div className="flex flex-col gap-2 border-b border-outline p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Weekly Calendar Preview
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Live preview of available clinic slots, breaks, and booked visits.
          </p>
        </div>
        <Legend />
      </div>
      <div className="overflow-x-auto">
        <CalendarGrid days={days} bookedSlots={bookedSlots} />
      </div>
    </section>
  );
}

function Legend() {
  const items = [
    { className: "bg-secondary-container border-secondary/30", label: "Available" },
    { className: "bg-primary-container border-primary/30", label: "Booked" },
    {
      className: "bg-surface-container-high border-outline-strong",
      label: "Break",
    },
  ];
  return (
    <div className="flex flex-wrap items-center gap-3">
      {items.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1.5 text-label-sm font-medium text-on-surface-variant"
        >
          <span
            className={`h-3 w-3 rounded-sm border ${item.className}`}
            aria-hidden
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function CalendarGrid({
  days,
  bookedSlots,
}: {
  days: WeeklyDaySchedule[];
  bookedSlots: Record<string, string>;
}) {
  return (
    <div className="grid min-w-[820px] grid-cols-8 divide-x divide-outline">
      <div className="bg-surface-container-low">
        <TimeColumnHeader />
        {SCHEDULE_TIME_SLOTS.map((slot) => (
          <TimeColumnRow key={slot} slot={slot} />
        ))}
      </div>
      {days.map((day) => (
        <div key={day.day}>
          <div
            className={`flex h-11 items-center justify-between border-b border-outline px-3 text-label-sm font-medium ${day.enabled ? "text-on-surface" : "text-on-surface-variant"}`}
          >
            <span>{day.short}</span>
            <span>{day.enabled ? "Open" : "Off"}</span>
          </div>
          {SCHEDULE_TIME_SLOTS.map((slot) => (
            <SlotCell
              key={`${day.short}-${slot}`}
              day={day}
              slot={slot}
              bookedSlots={bookedSlots}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function TimeColumnHeader() {
  return (
    <div className="flex h-11 items-center border-b border-outline px-3 text-label-sm font-medium text-on-surface-variant">
      Time
    </div>
  );
}

function TimeColumnRow({ slot }: { slot: string }) {
  return (
    <div className="flex h-14 items-center border-b border-outline px-3 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
      {slot}
    </div>
  );
}

function SlotCell({
  day,
  slot,
  bookedSlots,
}: {
  day: WeeklyDaySchedule;
  slot: string;
  bookedSlots: Record<string, string>;
}) {
  const closedClass = "h-14 border-b border-outline bg-surface-container-low/60 p-1";

  if (!day.enabled) {
    return <div className={closedClass} />;
  }

  const slotMinutes = timeToMinutes(slot);
  const start = timeToMinutes(day.start);
  const end = timeToMinutes(day.end);

  if (slotMinutes < start || slotMinutes >= end) {
    return <div className={closedClass} />;
  }

  const isBreak = day.breaks.some((brk) => {
    const breakStart = timeToMinutes(brk.start);
    const breakEnd = timeToMinutes(brk.end);
    return slotMinutes >= breakStart && slotMinutes < breakEnd;
  });

  if (isBreak) {
    return (
      <div className="h-14 border-b border-outline p-1">
        <div className="flex h-full w-full items-center justify-center rounded border border-outline-strong bg-surface-container-high text-label-sm font-medium text-on-surface">
          Break
        </div>
      </div>
    );
  }

  const booked = bookedSlots[`${day.short}-${slot}`];
  if (booked) {
    return (
      <div className="h-14 border-b border-outline p-1">
        <div className="flex h-full w-full items-center truncate rounded border border-primary/20 bg-primary-container px-2 text-label-sm font-medium text-on-primary-container">
          {booked}
        </div>
      </div>
    );
  }

  return (
    <div className="h-14 border-b border-outline p-1">
      <div className="flex h-full w-full items-center justify-center rounded border border-secondary/20 bg-secondary-container/70 text-label-sm font-medium text-on-secondary-container">
        Available
      </div>
    </div>
  );
}

function LeaveSection({
  records,
  onAdd,
  onDelete,
}: {
  records: LeaveRecord[];
  onAdd: () => void;
  onDelete: (id: number) => void;
}) {
  return (
    <section className="flex flex-col rounded-md border border-outline bg-surface-container">
      <div className="flex flex-col gap-gutter-sm border-b border-outline p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Leave & Holidays
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Block clinic dates for planned leave or public holidays.
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-primary hover:bg-surface-container-low"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden />
          Add Leave
        </button>
      </div>

      {records.length === 0 ? (
        <div className="p-gutter-lg text-center text-body-sm text-on-surface-variant">
          No upcoming leave or holidays scheduled.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline bg-surface-container-low">
                {["Date(s)", "Duration", "Reason", "Status", "Action"].map(
                  (label, index) => (
                    <th
                      key={label}
                      scope="col"
                      className={`px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase ${index === 4 ? "text-right" : ""}`}
                    >
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {records.map((record) => (
                <tr
                  key={record.id}
                  className="transition-colors hover:bg-surface-container-low"
                >
                  <td className="px-gutter-md py-3 text-body-sm whitespace-nowrap text-on-surface tabular-nums">
                    {record.label}
                  </td>
                  <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
                    {record.duration}
                  </td>
                  <td className="px-gutter-md py-3 text-body-sm text-on-surface">
                    {record.reason}
                  </td>
                  <td className="px-gutter-md py-3">
                    <span className="inline-flex items-center rounded-full bg-secondary-container px-2 py-0.5 text-label-sm font-semibold text-on-secondary-container">
                      {record.status}
                    </span>
                  </td>
                  <td className="px-gutter-md py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(record.id)}
                      className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-medium text-error hover:bg-error-container"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function LeaveModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (
    record: Omit<LeaveRecord, "id" | "status"> & {
      days: number;
      label: string;
      duration: string;
    },
  ) => void;
}) {
  const [start, setStart] = useState("2026-12-25");
  const [end, setEnd] = useState("2026-12-25");
  const [leaveType, setLeaveType] = useState("Full Day");
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (end < start) {
      setError(true);
      return;
    }
    const days = countInclusiveDays(start, end);
    onSave({
      start,
      end,
      leaveType,
      reason: reason.trim() || "Planned leave",
      days,
      label: buildLeaveLabel(start, end),
      duration: buildLeaveDuration(days, leaveType),
    });
  }

  return (
    <ModalShell title="Add Leave" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-gutter-md p-gutter-lg">
        {error ? (
          <div className="rounded bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            End date must be on or after start date.
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
          <DateField label="Start Date" value={start} onChange={setStart} />
          <DateField label="End Date" value={end} onChange={setEnd} />
        </div>
        <div>
          <label className="text-label-lg font-medium text-on-surface">
            Leave Type
          </label>
          <select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value)}
            className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="Full Day">Full Day</option>
            <option value="Partial Day (Morning)">
              Partial Day (Morning)
            </option>
            <option value="Partial Day (Afternoon)">
              Partial Day (Afternoon)
            </option>
          </select>
        </div>
        <div>
          <label className="text-label-lg font-medium text-on-surface">
            Reason
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Cardiology CME Conference"
            className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
        <FormFooter onCancel={onClose} submitLabel="Save Leave" />
      </form>
    </ModalShell>
  );
}

function ClinicEditModal({
  clinic,
  onClose,
  onSave,
}: {
  clinic: ClinicInfo;
  onClose: () => void;
  onSave: (clinic: ClinicInfo) => void;
}) {
  const [draft, setDraft] = useState(clinic);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(draft);
  }

  return (
    <ModalShell title="Edit Clinic Information" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-gutter-md p-gutter-lg">
        {(["name", "address", "location", "contact"] as const).map((field) => (
          <div key={field}>
            <label className="text-label-lg font-medium capitalize text-on-surface">
              {field === "name" ? "Clinic Name" : field.replace(/([A-Z])/g, " $1")}
            </label>
            <input
              type="text"
              value={draft[field]}
              onChange={(e) =>
                setDraft((current) => ({ ...current, [field]: e.target.value }))
              }
              className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
        ))}
        <FormFooter onCancel={onClose} submitLabel="Save Clinic Info" />
      </form>
    </ModalShell>
  );
}

function DeleteLeaveModal({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="delete-leave-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/50 p-gutter-md"
    >
      <div className="flex w-full max-w-sm flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg shadow-lg">
        <h2
          id="delete-leave-title"
          className="text-headline-md font-semibold text-on-surface"
        >
          Remove Leave Entry?
        </h2>
        <p className="text-body-sm text-on-surface-variant">
          Patients will be able to book clinic appointments during these hours
          again.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-error px-4 py-2 text-label-lg font-medium text-on-error"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="schedule-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
    >
      <div className="w-full max-w-md overflow-hidden rounded-md border border-outline bg-surface-container shadow-lg">
        <div className="flex items-center justify-between border-b border-outline px-gutter-lg py-gutter-md">
          <h2
            id="schedule-modal-title"
            className="text-headline-md font-semibold text-on-surface"
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="text-label-lg font-medium text-on-surface">{label}</label>
      <input
        type="date"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
      />
    </div>
  );
}

function FormFooter({
  onCancel,
  submitLabel,
}: {
  onCancel: () => void;
  submitLabel: string;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-outline pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface"
      >
        Cancel
      </button>
      <button
        type="submit"
        className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
      >
        {submitLabel}
      </button>
    </div>
  );
}

function SectionIntro({
  title,
  subtitle,
  compact = false,
}: {
  title: string;
  subtitle: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div>
        <h2 className="text-headline-md font-semibold text-on-surface">{title}</h2>
        <p className="text-body-sm text-on-surface-variant">{subtitle}</p>
      </div>
    );
  }

  return (
    <div className="border-b border-outline pb-3">
      <h2 className="text-headline-md font-semibold text-on-surface">{title}</h2>
      <p className="text-body-sm text-on-surface-variant">{subtitle}</p>
    </div>
  );
}