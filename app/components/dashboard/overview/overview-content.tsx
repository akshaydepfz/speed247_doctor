"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CalendarSync,
  CalendarX,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Loader2,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { fetchDoctorAppointments } from "@/lib/api/doctor-appointments";
import { fetchDoctorEarnings } from "@/lib/api/doctor-earnings";
import { fetchDoctorNotifications } from "@/lib/api/doctor-notifications";
import { fetchDoctorPatients } from "@/lib/api/doctor-patients";
import {
  buildMockOverviewDashboard,
  buildOverviewFromApi,
  buildOverviewKpis,
  chartPointsForOverviewPeriod,
  formatOverviewSelectedDate,
  formatOverviewWeekRange,
  mapEarningsToOverviewSummary,
  todayIsoDate,
  type OverviewDashboardModel,
} from "@/lib/dashboard/doctor-overview-mapper";
import type { DoctorEarningsApi } from "@/lib/api/doctor-earnings";
import {
  type AppointmentStatus,
  type EarningsPeriod,
} from "@/lib/dashboard/mock-overview-data";
import {
  formatDoctorShortName,
  getGreeting,
} from "@/lib/dashboard/doctor-display";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import { AppointmentStatusBadge } from "../appointment-status-badge";
import { EarningsLineChart } from "../earnings-line-chart";
import { useDashboardUi } from "../dashboard-ui-context";

const ACTIVITY_ICONS = {
  prescription: {
    icon: FileCheck2,
    className: "bg-secondary-container text-on-secondary-container",
  },
  completed: {
    icon: CheckCircle2,
    className: "bg-success-container text-on-success-container",
  },
  booked: {
    icon: CalendarPlus,
    className: "bg-primary-container text-on-primary-container",
  },
  rescheduled: {
    icon: CalendarSync,
    className: "bg-warning-container text-on-warning-container",
  },
} as const;

const EMPTY_OVERVIEW: OverviewDashboardModel = {
  appointments: [],
  weekDays: [],
  kpis: {
    todayAppointments: 0,
    todayDeltaLabel: "—",
    totalPatients: 0,
    newPatientsMonthLabel: "—",
    pendingConsultations: 0,
    pendingLabel: "Awaiting completion",
    monthEarnings: "₹0",
    earningsDeltaLabel: "—",
  },
  earningsSummary: {
    monthly: "₹0",
    weekly: "₹0",
    pending: "₹0",
    paid: "₹0",
  },
  chartPoints: [],
  upcoming: [],
  activity: [],
};

export function OverviewContent() {
  const { profileCache, shellIdentity } = useDoctorAuth();
  const { globalSearch } = useDashboardUi();
  const [selectedDate, setSelectedDate] = useState(() => todayIsoDate());
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "all">(
    "all",
  );
  const [earningsPeriod, setEarningsPeriod] = useState<EarningsPeriod>("month");
  const [overview, setOverview] = useState<OverviewDashboardModel>(EMPTY_OVERVIEW);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const doctorName = formatDoctorShortName(
    shellIdentity?.fullName ?? profileCache?.doctor?.fullName,
  );
  const greeting = getGreeting();
  const searchQuery = globalSearch.trim().toLowerCase();

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const [apptsRes, patientsRes, earningsRes, notificationsRes] =
      await Promise.all([
        fetchDoctorAppointments(),
        fetchDoctorPatients(),
        fetchDoctorEarnings({ period: earningsPeriod }),
        fetchDoctorNotifications(),
      ]);

    if (
      apptsRes.kind === "error" &&
      apptsRes.code === "not_configured"
    ) {
      setOverview(buildMockOverviewDashboard(earningsPeriod));
      setLoading(false);
      return;
    }

    if (apptsRes.kind !== "success") {
      setOverview(EMPTY_OVERVIEW);
      setLoadError(apptsRes.message);
      setLoading(false);
      return;
    }

    const patients =
      patientsRes.kind === "success" ? patientsRes.data : null;
    const earnings =
      earningsRes.kind === "success" ? earningsRes.data : null;
    const notifications =
      notificationsRes.kind === "success"
        ? notificationsRes.data.notifications
        : [];

    setOverview(
      buildOverviewFromApi({
        appointmentSummaries: apptsRes.data,
        patients,
        earnings,
        notifications,
        earningsPeriod,
      }),
    );
    setLoading(false);
  }, [earningsPeriod]);

  const applyEarningsToOverview = useCallback(
    (earnings: DoctorEarningsApi | null, period: EarningsPeriod) => {
      setOverview((current) => {
        const kpiPatch = buildOverviewKpis({
          appointments: current.appointments,
          patients: null,
          earnings,
        });
        return {
          ...current,
          earningsSummary: mapEarningsToOverviewSummary(earnings, period),
          chartPoints: chartPointsForOverviewPeriod(earnings, period),
          kpis: {
            ...current.kpis,
            monthEarnings: kpiPatch.monthEarnings,
            earningsDeltaLabel: kpiPatch.earningsDeltaLabel,
          },
        };
      });
    },
    [],
  );

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const filteredAppointments = useMemo(() => {
    return overview.appointments.filter((item) => {
      const matchesDate = item.date === selectedDate;
      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;
      const matchesSearch =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery) ||
        item.id.toLowerCase().includes(searchQuery) ||
        item.bookingId.toLowerCase().includes(searchQuery);
      return matchesDate && matchesStatus && matchesSearch;
    });
  }, [overview.appointments, searchQuery, selectedDate, statusFilter]);

  const { kpis, earningsSummary, weekDays, upcoming, activity, chartPoints } =
    overview;

  function resetFilters() {
    setStatusFilter("all");
    setSelectedDate(todayIsoDate());
  }

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
      <section className="flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="text-headline-lg font-semibold text-on-surface">
            {greeting}, {doctorName}
          </h1>
          <p className="text-body-md text-on-surface-variant">
            Here&apos;s what&apos;s happening with your practice today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex items-center gap-gutter-sm rounded border border-outline bg-surface-container px-3 py-2">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
            <span className="text-label-lg font-medium text-on-surface tabular-nums">
              {formatOverviewSelectedDate(selectedDate)}
            </span>
          </div>
          <Link
            href="/schedule"
            className="inline-flex items-center justify-center gap-gutter-sm rounded bg-primary px-gutter-md py-gutter-sm text-label-lg font-medium text-on-primary transition-colors hover:bg-dark-teal focus-visible:ring-2 focus-visible:ring-secondary-mint focus-visible:outline-none"
          >
            <Clock className="h-4 w-4" aria-hidden />
            Manage Availability
          </Link>
        </div>
      </section>

      {loadError ? (
        <div className="rounded-md border border-outline bg-surface-container p-gutter-md text-body-sm text-on-surface-variant">
          Could not load overview: {loadError}{" "}
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="font-medium text-primary hover:underline"
          >
            Retry
          </button>
        </div>
      ) : null}

      <section
        aria-label="Key Statistics"
        className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          {
            label: "Today's Appointments",
            value: loading ? "—" : String(kpis.todayAppointments),
            delta: kpis.todayDeltaLabel,
            deltaClass: "text-secondary",
            icon: Calendar,
          },
          {
            label: "Total Patients",
            value: loading ? "—" : kpis.totalPatients.toLocaleString("en-IN"),
            delta: kpis.newPatientsMonthLabel,
            deltaClass: "text-secondary",
            icon: Users,
          },
          {
            label: "Pending Consultations",
            value: loading ? "—" : String(kpis.pendingConsultations),
            delta: kpis.pendingLabel,
            deltaClass: "text-on-surface-variant",
            icon: Clock,
          },
          {
            label: "Monthly Earnings",
            value: loading ? "—" : kpis.monthEarnings,
            delta: kpis.earningsDeltaLabel,
            deltaClass: "text-secondary",
            icon: Wallet,
          },
        ].map((kpi) => (
          <article
            key={kpi.label}
            className="flex h-full flex-col justify-between gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md"
          >
            <header className="flex items-center justify-between gap-gutter-sm">
              <span className="text-label-lg font-medium text-on-surface-variant">
                {kpi.label}
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline bg-surface-container-low text-primary">
                <kpi.icon className="h-4 w-4" aria-hidden />
              </span>
            </header>
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <span className="text-display-md font-semibold text-on-surface tabular-nums">
                {kpi.value}
              </span>
              <span
                className={`text-body-sm tabular-nums ${kpi.deltaClass}`}
              >
                {kpi.delta}
              </span>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg xl:col-span-8">
          <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
            <header className="flex flex-col gap-gutter-md border-b border-outline p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="text-headline-md font-semibold text-on-surface">
                  Today&apos;s Appointments
                </h2>
                <span className="inline-flex items-center justify-center rounded-full bg-surface-container-high px-2 py-0.5 text-label-sm font-semibold text-on-surface tabular-nums">
                  {filteredAppointments.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <select
                  aria-label="Filter appointments by status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as AppointmentStatus | "all",
                    )
                  }
                  className="rounded border border-outline bg-surface-container-low px-2.5 py-1.5 text-label-sm font-semibold text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                </select>
                <Link
                  href="/appointments"
                  className="inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-label-lg font-medium text-primary transition-colors hover:bg-secondary-container hover:text-on-secondary-container"
                >
                  View All
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            </header>

            {loading ? (
              <div className="flex items-center justify-center gap-2 p-gutter-xl text-body-sm text-on-surface-variant">
                <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
                Loading appointments…
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-gutter-sm p-gutter-xl text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
                  <CalendarX className="h-5 w-5" aria-hidden />
                </div>
                <div className="text-title-md font-semibold text-on-surface">
                  No appointments match your filter
                </div>
                <p className="max-w-sm text-body-sm text-on-surface-variant">
                  Try selecting another date on the weekly calendar or clearing
                  your search query.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-1 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-lg font-medium text-primary transition-colors hover:bg-surface-container-low"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-outline bg-surface-container-low">
                        {[
                          "Patient",
                          "Appointment Time",
                          "Consultation Type",
                          "Status",
                          "",
                        ].map((label) => (
                          <th
                            key={label || "actions"}
                            scope="col"
                            className={`py-2.5 text-label-sm font-semibold text-on-surface-variant uppercase ${
                              label === "Patient"
                                ? "px-gutter-lg"
                                : label === ""
                                  ? "px-gutter-lg text-right"
                                  : "px-gutter-md"
                            }`}
                          >
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline">
                      {filteredAppointments.map((item) => (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-surface-container-low"
                        >
                          <td className="px-gutter-lg py-3">
                            <div className="flex items-center gap-gutter-sm">
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-label-sm font-medium text-on-primary-container">
                                {item.initials}
                              </span>
                              <div>
                                <div className="text-label-lg font-medium text-on-surface">
                                  {item.name}
                                </div>
                                <div className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
                                  {item.bookingId}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-gutter-md py-3 text-body-md text-on-surface tabular-nums">
                            {item.time}
                          </td>
                          <td className="px-gutter-md py-3 text-body-sm text-on-surface-variant">
                            <span className="inline-flex items-center gap-1.5">
                              {item.type === "Video" ? (
                                <Video
                                  className="h-3.5 w-3.5 text-secondary"
                                  aria-hidden
                                />
                              ) : (
                                <Building2
                                  className="h-3.5 w-3.5 text-secondary"
                                  aria-hidden
                                />
                              )}
                              {item.type}
                            </span>
                          </td>
                          <td className="px-gutter-md py-3">
                            <AppointmentStatusBadge status={item.status} />
                          </td>
                          <td className="px-gutter-lg py-3 text-right">
                            <Link
                              href={`/appointments/${encodeURIComponent(item.id)}`}
                              className="text-label-lg font-medium text-primary transition-colors hover:text-secondary"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-outline md:hidden">
                  {filteredAppointments.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-gutter-sm p-gutter-md"
                    >
                      <div className="flex min-w-0 items-center gap-gutter-sm">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-label-sm font-medium text-on-primary-container">
                          {item.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-label-lg font-medium text-on-surface">
                            {item.name}
                          </div>
                          <div className="text-body-sm text-on-surface-variant tabular-nums">
                            {item.time} · {item.type}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-gutter-sm">
                        <AppointmentStatusBadge status={item.status} />
                        <Link
                          href={`/appointments/${encodeURIComponent(item.id)}`}
                          className="text-label-sm font-medium text-primary"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
            <header className="flex flex-col gap-gutter-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-headline-md font-semibold text-on-surface">
                  Earnings Overview
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Practice revenue and settlement summary
                </p>
              </div>
              <div
                className="inline-flex items-center self-start rounded border border-outline bg-surface-container-low p-0.5"
                role="tablist"
                aria-label="Earnings period"
              >
                {(["week", "month", "year"] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    role="tab"
                    aria-selected={earningsPeriod === period}
                    onClick={() => {
                      setEarningsPeriod(period);
                      void (async () => {
                        const earningsRes = await fetchDoctorEarnings({
                          period,
                        });
                        applyEarningsToOverview(
                          earningsRes.kind === "success"
                            ? earningsRes.data
                            : null,
                          period,
                        );
                      })();
                    }}
                    className={`rounded-sm px-3 py-1 text-label-sm font-semibold capitalize transition-colors ${
                      earningsPeriod === period
                        ? "border border-outline bg-surface-container text-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </header>

            <div className="grid grid-cols-2 gap-gutter-md border-y border-outline py-gutter-sm sm:grid-cols-4">
              {[
                ["Monthly Earnings", earningsSummary.monthly, "text-on-surface"],
                ["Weekly Earnings", earningsSummary.weekly, "text-on-surface"],
                ["Pending Settlement", earningsSummary.pending, "text-on-surface"],
                ["Paid Amount", earningsSummary.paid, "text-secondary"],
              ].map(([label, value, valueClass]) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <span className="text-label-sm font-semibold text-on-surface-variant uppercase">
                    {label}
                  </span>
                  <span
                    className={`text-title-md font-semibold tabular-nums ${valueClass}`}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <EarningsLineChart points={chartPoints} />
          </section>
        </div>

        <div className="flex flex-col gap-gutter-lg xl:col-span-4">
          <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="text-title-md font-semibold text-on-surface">
                  Appointment Calendar
                </h2>
                <span className="text-body-sm text-on-surface-variant tabular-nums">
                  {formatOverviewWeekRange(weekDays)}
                </span>
              </div>
            </header>
            <div
              className="grid grid-cols-7 gap-1.5"
              role="grid"
              aria-label="Weekly schedule"
            >
              {weekDays.map((day) => {
                const isSelected = day.date === selectedDate;
                return (
                  <button
                    key={day.date}
                    type="button"
                    data-date={day.date}
                    onClick={() => setSelectedDate(day.date)}
                    className={`flex flex-col items-center rounded border px-1 py-2 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary text-on-primary"
                        : "border-outline bg-surface-container-low text-on-surface hover:border-outline-strong"
                    }`}
                  >
                    <span
                      className={`text-label-sm font-semibold ${
                        isSelected
                          ? "text-on-primary/80"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {day.day}
                    </span>
                    <span className="mt-0.5 text-title-md font-semibold tabular-nums">
                      {day.num}
                    </span>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 text-label-sm font-semibold tabular-nums ${
                        isSelected ? "text-highlight-mint" : "text-secondary"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          day.count > 0
                            ? isSelected
                              ? "bg-highlight-mint"
                              : "bg-secondary-mint"
                            : "bg-outline-strong"
                        }`}
                      />
                      {day.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="text-title-md font-semibold text-on-surface">
                Upcoming Appointments
              </h2>
              <Link
                href="/schedule"
                className="text-label-lg font-medium text-primary transition-colors hover:text-secondary"
              >
                View Schedule
              </Link>
            </header>
            <ul className="flex flex-col divide-y divide-outline">
              {upcoming.map((item) => (
                <li
                  key={`${item.name}-${item.detail}`}
                  className="flex items-center justify-between gap-gutter-sm py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="truncate text-label-lg font-medium text-on-surface">
                      {item.name}
                    </div>
                    <div className="text-body-sm text-on-surface-variant tabular-nums">
                      {item.detail}
                    </div>
                  </div>
                  <AppointmentStatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md">
            <header className="border-b border-outline pb-gutter-sm">
              <h2 className="text-title-md font-semibold text-on-surface">
                Recent Patient Activity
              </h2>
            </header>
            <ol className="relative ml-3 flex flex-col gap-gutter-md border-l border-outline">
              {activity.map((item) => {
                const meta = ACTIVITY_ICONS[item.icon];
                const Icon = meta.icon;
                return (
                  <li key={`${item.name}-${item.time}`} className="relative pl-5">
                    <span
                      className={`absolute -left-3 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-surface-container ${meta.className}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden />
                    </span>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-label-lg font-medium text-on-surface">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-body-sm text-on-surface-variant">
                        {item.time}
                      </span>
                    </div>
                    <p className="text-body-sm text-on-surface-variant">
                      {item.description}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md">
            <h2 className="text-title-md font-semibold text-on-surface">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {[
                {
                  href: "/appointments",
                  label: "View Appointments",
                  icon: CalendarCheck,
                },
                {
                  href: "/schedule",
                  label: "Manage Availability",
                  icon: Clock,
                },
                {
                  href: "/patients",
                  label: "View Patients",
                  icon: Users,
                },
                {
                  href: "/prescriptions",
                  label: "Manage Prescriptions",
                  icon: FileText,
                },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-gutter-sm rounded border border-outline bg-surface-container-low p-gutter-sm text-left transition-colors hover:border-outline-strong hover:bg-surface-container"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-secondary-container text-on-secondary-container">
                    <action.icon className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <span className="text-label-sm font-semibold text-on-surface">
                    {action.label}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}