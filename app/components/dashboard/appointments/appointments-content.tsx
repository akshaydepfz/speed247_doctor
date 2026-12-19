"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CalendarX,
  CheckCircle2,
  Clock,
  LayoutList,
  Loader2,
  Search,
  Video,
} from "lucide-react";
import {
  confirmDoctorAppointment,
  fetchDoctorAppointments,
} from "@/lib/api/doctor-appointments";
import {
  mapSummaryToPanelAppointment,
} from "@/lib/dashboard/doctor-appointment-mapper";
import {
  APPOINTMENT_STATUS_TABS,
  filterAppointments,
  getAppointmentKpis,
  PANEL_APPOINTMENTS,
  type AppointmentStatusTab,
  type PanelAppointment,
} from "@/lib/dashboard/mock-appointments-data";
import { AppointmentStatusBadge } from "../appointment-status-badge";
import { useDashboardUi } from "../dashboard-ui-context";
import { AppointmentDetailDrawer } from "./appointment-detail-drawer";
import { AppointmentsCalendarView } from "./appointments-calendar-view";

export function AppointmentsContent() {
  const { globalSearch } = useDashboardUi();
  const [appointments, setAppointments] = useState<PanelAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [primaryActionLoading, setPrimaryActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppointmentStatusTab>("All");
  const [patientSearch, setPatientSearch] = useState("");
  const [dateRange, setDateRange] = useState<"all" | "today" | "upcoming">(
    "all",
  );
  const [typeFilter, setTypeFilter] = useState<"all" | "In-clinic" | "Video">(
    "all",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);
  const [isCalendarView, setIsCalendarView] = useState(false);
  const [selectedAptId, setSelectedAptId] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const searchTerm = [globalSearch, patientSearch].filter(Boolean).join(" ");

  const filtered = useMemo(
    () =>
      filterAppointments(appointments, {
        activeTab,
        searchTerm,
        dateRange,
        typeFilter,
      }),
    [activeTab, appointments, dateRange, searchTerm, typeFilter],
  );

  const kpis = useMemo(() => getAppointmentKpis(appointments), [appointments]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const page = Math.min(currentPage, totalPages);
  const startIdx = (page - 1) * rowsPerPage;
  const pageItems = filtered.slice(startIdx, startIdx + rowsPerPage);

  const selectedAppointment =
    appointments.find(
      (item) => item.aptId === selectedAptId || item.id === selectedAptId,
    ) ?? null;

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorAppointments();
    if (result.kind === "success") {
      const sorted = [...result.data].sort((a, b) => {
        const aCreated = Date.parse(a.createdAt ?? "");
        const bCreated = Date.parse(b.createdAt ?? "");
        if (Number.isFinite(aCreated) && Number.isFinite(bCreated)) {
          return aCreated - bCreated;
        }
        return 0;
      });
      setAppointments(sorted.map(mapSummaryToPanelAppointment));
      setLoading(false);
      return;
    }
    if (result.code === "not_configured") {
      setAppointments(PANEL_APPOINTMENTS);
      setLoading(false);
      return;
    }
    setAppointments([]);
    setLoadError(result.message);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, dateRange, typeFilter, searchTerm, rowsPerPage]);

  useEffect(() => {
    if (!selectedAptId) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedAptId]);

  function openDrawer(aptId: string) {
    setSelectedAptId(aptId);
    setShowCancelConfirm(false);
  }

  function closeDrawer() {
    setSelectedAptId(null);
    setShowCancelConfirm(false);
  }

  function clearFilters() {
    setActiveTab("All");
    setPatientSearch("");
    setDateRange("all");
    setTypeFilter("all");
    setCurrentPage(1);
  }

  function handleConfirmCancel() {
    if (!selectedAptId) return;
    setAppointments((items) =>
      items.map((item) =>
        item.aptId === selectedAptId || item.id === selectedAptId
          ? { ...item, status: "Cancelled", payment: "Refunded · $0.00" }
          : item,
      ),
    );
    setShowCancelConfirm(false);
  }

  async function handlePrimaryAction(appointment: PanelAppointment) {
    if (appointment.status !== "Pending") return;
    setPrimaryActionLoading(true);
    setActionMessage(null);
    const result = await confirmDoctorAppointment(appointment.id);
    setPrimaryActionLoading(false);
    if (result.kind !== "success") {
      setActionMessage(result.message);
      return;
    }
    setAppointments((items) =>
      items.map((item) =>
        item.id === appointment.id
          ? { ...item, status: "Confirmed" as const }
          : item,
      ),
    );
    setActionMessage("Appointment confirmed.");
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <AppointmentsLoadingState />
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <section className="flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="text-headline-lg font-semibold text-on-surface">
              Appointments
            </h1>
            <p className="text-body-md text-on-surface-variant">
              Manage your patient appointments and consultation schedule.
            </p>
            {loadError ? (
              <p className="text-body-sm text-error" role="alert">
                {loadError}{" "}
                <button
                  type="button"
                  className="font-medium text-primary underline hover:no-underline"
                  onClick={() => void loadAppointments()}
                >
                  Retry
                </button>
              </p>
            ) : null}
            {actionMessage ? (
              <p className="text-body-sm text-secondary" role="status">
                {actionMessage}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="inline-flex items-center gap-gutter-sm rounded border border-outline bg-surface-container px-3 py-2">
              <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
              <span className="text-label-lg font-medium text-on-surface tabular-nums">
                Dec 14 – Dec 20, 2026
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsCalendarView((value) => !value)}
              className="inline-flex items-center justify-center gap-gutter-sm rounded border border-outline bg-surface-container px-gutter-md py-gutter-sm text-label-lg font-medium text-on-surface transition-colors hover:border-outline-strong hover:bg-surface-container-low focus-visible:ring-2 focus-visible:ring-secondary-mint focus-visible:outline-none"
            >
              {isCalendarView ? (
                <LayoutList className="h-4 w-4 text-primary" aria-hidden />
              ) : (
                <CalendarRange className="h-4 w-4 text-primary" aria-hidden />
              )}
              {isCalendarView ? "List View" : "Calendar View"}
            </button>
            <Link
              href="/schedule"
              className="inline-flex items-center justify-center gap-gutter-sm rounded bg-primary px-gutter-md py-gutter-sm text-label-lg font-medium text-on-primary transition-colors hover:bg-dark-teal focus-visible:ring-2 focus-visible:ring-secondary-mint focus-visible:outline-none"
            >
              <CalendarClock className="h-4 w-4" aria-hidden />
              Manage Availability
            </Link>
          </div>
        </section>

        <section
          aria-label="Appointment Statistics"
          className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 xl:grid-cols-4"
        >
          {[
            {
              label: "Total Appointments",
              value: "",
              hint: "Selected period",
              hintClass: "text-secondary",
              icon: Calendar,
            },
            {
              label: "Today's Appointments",
              value: String(kpis.today),
              hint: "Dec 18, 2026",
              hintClass: "text-on-surface-variant",
              icon: CalendarCheck,
            },
            {
              label: "Pending Confirmation",
              value: String(kpis.pending),
              hint: "Awaiting action",
              hintClass: "text-warning",
              icon: Clock,
              iconClass: "text-warning",
            },
            {
              label: "Completed",
              value: String(kpis.completed),
              hint: "Consultations closed",
              hintClass: "text-secondary",
              icon: CheckCircle2,
              iconClass: "text-secondary",
            },
          ].map((kpi) => (
            <article
              key={kpi.label}
              className="flex h-full flex-col justify-between gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md"
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <span className="text-label-lg font-medium text-on-surface-variant">
                  {kpi.label}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline bg-surface-container-low text-primary">
                  <kpi.icon
                    className={`h-4 w-4 ${kpi.iconClass ?? "text-primary"}`}
                    aria-hidden
                  />
                </span>
              </header>
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <span className="text-display-md font-semibold text-on-surface tabular-nums">
                  {kpi.label === "Total Appointments"
                    ? filtered.length
                    : kpi.value}
                </span>
                <span className={`text-body-sm tabular-nums ${kpi.hintClass}`}>
                  {kpi.hint}
                </span>
              </div>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md">
          <div className="flex flex-col gap-gutter-md border-b border-outline pb-gutter-md lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap items-center gap-1 rounded border border-outline bg-surface-container-low p-1"
              role="tablist"
              aria-label="Appointment status tabs"
            >
              {APPOINTMENT_STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-sm px-3 py-1.5 text-label-sm font-semibold transition-colors ${
                    activeTab === tab
                      ? "bg-secondary-container text-on-secondary-container"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {filtered.length} appointment
              {filtered.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-gutter-sm sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                aria-hidden
              />
              <input
                type="search"
                value={patientSearch}
                onChange={(event) => setPatientSearch(event.target.value)}
                placeholder="Filter by patient name or ID..."
                aria-label="Filter by patient name or ID"
                className="w-full rounded border border-outline bg-surface-container-low py-1.5 pr-3 pl-9 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:ring-2 focus:ring-primary focus:outline-none"
              />
            </div>
            <div className="lg:col-span-3">
              <select
                aria-label="Filter by date range"
                value={dateRange}
                onChange={(event) =>
                  setDateRange(
                    event.target.value as "all" | "today" | "upcoming",
                  )
                }
                className="w-full rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="all">All Dates (Dec 14 – Dec 20)</option>
                <option value="today">Today (Dec 18, 2026)</option>
                <option value="upcoming">Next 48 Hours</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <select
                aria-label="Filter by consultation type"
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(
                    event.target.value as "all" | "In-clinic" | "Video",
                  )
                }
                className="w-full rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="all">All Consultation Types</option>
                <option value="In-clinic">In-clinic</option>
                <option value="Video">Video consultation</option>
              </select>
            </div>
            <div className="flex justify-end lg:col-span-2">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface sm:w-auto"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </section>

        {isCalendarView ? (
          <AppointmentsCalendarView
            onSelect={(appointment, aptId) => {
              if (appointment) openDrawer(appointment.aptId);
              else openDrawer(aptId);
            }}
            resolveAppointment={(aptId) =>
              appointments.find((item) => item.aptId === aptId)
            }
          />
        ) : (
          <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-gutter-sm p-gutter-xl text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
                  <CalendarX className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="text-title-md font-semibold text-on-surface">
                  No appointments found
                </h3>
                <p className="max-w-md text-body-sm text-on-surface-variant">
                  No appointments match the current status, date range, or search
                  criteria.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-1 rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-primary transition-colors hover:bg-surface-container-low"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className="hidden max-h-[560px] overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 z-10 border-b border-outline bg-surface-container-low">
                      <tr>
                        {[
                          "Patient",
                          "Appointment Date & Time",
                          "Type",
                          "Reason",
                          "Status",
                          "Action",
                        ].map((label) => (
                          <th
                            key={label}
                            scope="col"
                            className={`py-3 text-label-sm font-semibold text-on-surface-variant uppercase ${
                              label === "Patient"
                                ? "px-gutter-lg"
                                : label === "Action"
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
                      {pageItems.map((item) => (
                        <tr
                          key={item.aptId}
                          className="cursor-pointer transition-colors hover:bg-surface-container-low"
                          onClick={() => openDrawer(item.aptId)}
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
                                  {item.id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-gutter-md py-3">
                            <div className="text-label-lg font-medium text-on-surface tabular-nums">
                              {item.date}
                            </div>
                            <div className="text-body-sm text-on-surface-variant tabular-nums">
                              {item.time} · {item.duration}
                            </div>
                          </td>
                          <td className="px-gutter-md py-3">
                            <span className="inline-flex items-center gap-1.5 text-body-sm text-on-surface">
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
                              {item.type === "Video"
                                ? "Video consultation"
                                : "In-clinic"}
                            </span>
                          </td>
                          <td className="max-w-[220px] px-gutter-md py-3">
                            <span
                              className="block truncate text-body-sm text-on-surface-variant"
                              title={item.reason}
                            >
                              {item.reason}
                            </span>
                          </td>
                          <td className="px-gutter-md py-3">
                            <AppointmentStatusBadge status={item.status} />
                          </td>
                          <td className="px-gutter-lg py-3 text-right">
                            <button
                              type="button"
                              className="text-label-lg font-medium text-primary transition-colors hover:text-secondary"
                              onClick={(event) => {
                                event.stopPropagation();
                                openDrawer(item.aptId);
                              }}
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-outline md:hidden">
                  {pageItems.map((item) => (
                    <button
                      key={item.aptId}
                      type="button"
                      className="flex w-full flex-col gap-gutter-sm p-gutter-md text-left hover:bg-surface-container-low"
                      onClick={() => openDrawer(item.aptId)}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <div className="flex min-w-0 items-center gap-gutter-sm">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-label-sm font-medium text-on-primary-container">
                            {item.initials}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-label-lg font-medium text-on-surface">
                              {item.name}
                            </div>
                            <div className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
                              {item.id} · {item.date} {item.time}
                            </div>
                          </div>
                        </div>
                        <AppointmentStatusBadge status={item.status} />
                      </div>
                      <h3 className="line-clamp-2 text-body-sm text-on-surface-variant">
                        {item.reason}
                      </h3>
                    </button>
                  ))}
                </div>

                <footer className="flex flex-col gap-gutter-md border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-gutter-md">
                    <span className="text-body-sm text-on-surface-variant tabular-nums">
                      Showing {startIdx + 1}–
                      {Math.min(startIdx + rowsPerPage, filtered.length)} of{" "}
                      {filtered.length} results
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <label
                        htmlFor="rows-per-page"
                        className="text-body-sm text-on-surface-variant"
                      >
                        Rows:
                      </label>
                      <select
                        id="rows-per-page"
                        value={rowsPerPage}
                        onChange={(event) =>
                          setRowsPerPage(Number(event.target.value))
                        }
                        className="rounded border border-outline bg-surface-container px-2 py-1 text-label-sm font-semibold text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
                      >
                        {[8, 12, 25].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setCurrentPage((p) => p - 1)}
                      className="rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="px-3 py-1.5 text-label-sm font-semibold text-on-surface tabular-nums">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                      className="rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </footer>
              </>
            )}
          </section>
        )}
      </main>

      {selectedAptId ? (
        <AppointmentDetailDrawer
          appointment={selectedAppointment}
          showCancelConfirm={showCancelConfirm}
          primaryLoading={primaryActionLoading}
          onClose={closeDrawer}
          onRequestCancel={() => setShowCancelConfirm(true)}
          onAbortCancel={() => setShowCancelConfirm(false)}
          onConfirmCancel={handleConfirmCancel}
          onPrimaryAction={(item) => void handlePrimaryAction(item)}
        />
      ) : null}
    </>
  );
}

function AppointmentsLoadingState() {
  return (
    <div
      className="flex flex-col gap-gutter-lg"
      role="status"
      aria-busy
      aria-label="Loading appointments"
    >
      <div className="flex flex-col gap-gutter-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <div className="h-9 w-48 animate-pulse rounded bg-surface-container-high" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded bg-surface-container-high" />
        </div>
        <div className="flex gap-gutter-sm">
          <div className="h-10 w-40 animate-pulse rounded bg-surface-container-high" />
          <div className="h-10 w-32 animate-pulse rounded bg-surface-container-high" />
        </div>
      </div>
      <div className="flex items-center gap-gutter-sm text-body-sm text-on-surface-variant">
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
        Loading appointments…
      </div>
      <div className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-md border border-outline bg-surface-container"
          />
        ))}
      </div>
      <div className="h-14 animate-pulse rounded-md border border-outline bg-surface-container" />
      <div className="h-[420px] animate-pulse rounded-md border border-outline bg-surface-container" />
    </div>
  );
}