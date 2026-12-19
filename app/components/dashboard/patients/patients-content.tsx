"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  HeartPulse,
  Loader2,
  RotateCcw,
  Search,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import {
  fetchDoctorPatientDetail,
  fetchDoctorPatients,
} from "@/lib/api/doctor-patients";
import {
  mapDetailToPanelPatient,
  mapSummaryToPanelPatient,
} from "@/lib/dashboard/doctor-patient-mapper";
import {
  filterPatients,
  getPatientById,
  PANEL_PATIENTS,
  sortPatients,
  type PatientSortKey,
  type PanelPatient,
} from "@/lib/dashboard/mock-patients-data";
import type { DoctorPatientStatsApi } from "@/lib/api/doctor-patients";
import { useDashboardUi } from "../dashboard-ui-context";
import { PatientProfileDrawer } from "./patient-profile-drawer";
import { PatientStatusBadge } from "./patient-status-badge";

const ROWS_PER_PAGE = 8;

const EMPTY_STATS: DoctorPatientStatsApi = {
  totalPatients: 0,
  newThisMonth: 0,
  activePatients: 0,
  followUpsDue: 0,
};

export function PatientsContent() {
  const { globalSearch } = useDashboardUi();
  const [patients, setPatients] = useState<PanelPatient[]>([]);
  const [stats, setStats] = useState<DoctorPatientStatsApi>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [headerSearch, setHeaderSearch] = useState("");
  const [filterSearch, setFilterSearch] = useState("");
  const [gender, setGender] = useState("all");
  const [ageGroup, setAgeGroup] = useState("all");
  const [lastVisit, setLastVisit] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<PatientSortKey>("name");
  const [sortDesc, setSortDesc] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null,
  );
  const [drawerPatient, setDrawerPatient] = useState<PanelPatient | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const searchTerm = [globalSearch, headerSearch, filterSearch]
    .filter(Boolean)
    .join(" ");

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorPatients();
    if (result.kind === "success") {
      setPatients(result.data.patients.map(mapSummaryToPanelPatient));
      setStats(result.data.stats);
      setLoading(false);
      return;
    }
    if (result.code === "not_configured") {
      setPatients(PANEL_PATIENTS);
      setStats({
        totalPatients: PANEL_PATIENTS.length,
        newThisMonth: PANEL_PATIENTS.filter((p) => p.daysAgo <= 30).length,
        activePatients: PANEL_PATIENTS.filter((p) => p.status === "Active")
          .length,
        followUpsDue: PANEL_PATIENTS.filter((p) => p.status === "Follow-up Due")
          .length,
      });
      setLoading(false);
      return;
    }
    setPatients([]);
    setStats(EMPTY_STATS);
    setLoadError(result.message);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  const filtered = useMemo(() => {
    const list = filterPatients(patients, {
      searchTerm,
      gender,
      ageGroup,
      lastVisit,
      status,
    });
    return sortPatients(list, sortKey, sortDesc);
  }, [ageGroup, gender, lastVisit, patients, searchTerm, sortDesc, sortKey, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * ROWS_PER_PAGE;
  const pageItems = filtered.slice(startIdx, startIdx + ROWS_PER_PAGE);

  useEffect(() => setPage(1), [searchTerm, gender, ageGroup, lastVisit, status]);

  useEffect(() => {
    if (!selectedPatientId) {
      setDrawerPatient(null);
      setDrawerLoading(false);
      return;
    }

    const summary =
      patients.find((p) => p.id === selectedPatientId) ??
      getPatientById(selectedPatientId) ??
      null;
    if (!summary) {
      setDrawerPatient(null);
      return;
    }

    setDrawerPatient(summary);
    setDrawerLoading(true);
    let cancelled = false;

    void (async () => {
      const result = await fetchDoctorPatientDetail(selectedPatientId);
      if (cancelled) return;

      if (result.kind === "success") {
        setDrawerPatient(mapDetailToPanelPatient(result.data));
      } else if (
        result.code === "not_configured" ||
        result.code === "not_found"
      ) {
        const mock = getPatientById(selectedPatientId);
        if (mock) setDrawerPatient(mock);
      }

      setDrawerLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedPatientId, patients]);

  useEffect(() => {
    if (!selectedPatientId) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedPatientId]);

  function clearFilters() {
    setHeaderSearch("");
    setFilterSearch("");
    setGender("all");
    setAgeGroup("all");
    setLastVisit("all");
    setStatus("all");
    setPage(1);
  }

  function toggleSort(key: PatientSortKey) {
    if (sortKey === key) {
      setSortDesc((value) => !value);
    } else {
      setSortKey(key);
      setSortDesc(false);
    }
  }

  function exportCsv() {
    const rows = [
      [
        "Patient ID",
        "Name",
        "Age",
        "Gender",
        "Phone",
        "Last Visit",
        "Total Visits",
        "Status",
      ],
      ...filtered.map((p) => [
        p.displayId ?? p.id,
        p.name,
        String(p.age),
        p.gender,
        p.phone,
        p.lastVisitLabel,
        String(p.totalVisits),
        p.status,
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "speed-24-7-patients.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <section className="flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="text-headline-lg font-semibold text-on-surface">
              Patients
            </h1>
            <p className="text-body-md text-on-surface-variant">
              View and manage your clinic patient records and visit histories.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                aria-hidden
              />
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Quick find patient..."
                aria-label="Quick find patient"
                className="w-full rounded border border-outline bg-surface-container py-2 pr-3 pl-9 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-gutter-sm rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface transition-colors hover:bg-surface-container-low focus-visible:ring-2 focus:ring-primary focus-visible:outline-none"
            >
              <Download className="h-4 w-4 text-on-surface-variant" aria-hidden />
              Export CSV
            </button>
          </div>
        </section>

        <KpiRow stats={stats} loading={loading} />

        <section className="flex flex-col rounded-md border border-outline bg-surface-container">
          <div className="flex flex-col gap-gutter-md border-b border-outline p-gutter-md lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-gutter-sm">
              <div className="relative w-full sm:w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                  aria-hidden
                />
                <input
                  type="search"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Name, phone, or Patient ID..."
                  aria-label="Filter patients by name, phone number, or patient ID"
                  className="w-full rounded border border-outline bg-surface-container-low py-1.5 pr-3 pl-9 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
              <FilterSelect
                label="gender"
                value={gender}
                onChange={setGender}
                options={[
                  ["all", "All Genders"],
                  ["Female", "Female"],
                  ["Male", "Male"],
                ]}
              />
              <FilterSelect
                label="age"
                value={ageGroup}
                onChange={setAgeGroup}
                options={[
                  ["all", "All Ages"],
                  ["18-30", "18 – 30 yrs"],
                  ["31-50", "31 – 50 yrs"],
                  ["51-65", "51 – 65 yrs"],
                  ["65+", "65+ yrs"],
                ]}
              />
              <FilterSelect
                label="last visit"
                value={lastVisit}
                onChange={setLastVisit}
                options={[
                  ["all", "Last Visit: Any Time"],
                  ["7d", "Last 7 Days"],
                  ["30d", "Last 30 Days"],
                  ["90d", "Last 90 Days"],
                  ["older", "90+ Days Ago"],
                ]}
              />
              <FilterSelect
                label="status"
                value={status}
                onChange={setStatus}
                options={[
                  ["all", "All Statuses"],
                  ["Active", "Active"],
                  ["Follow-up Due", "Follow-up Due"],
                  ["Inactive", "Inactive"],
                ]}
              />
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-label-lg font-medium text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Clear Filters
              </button>
            </div>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              Showing {pageItems.length} of {filtered.length} patients
            </span>
          </div>

          {loadError ? (
            <LoadErrorState message={loadError} onRetry={() => void loadPatients()} />
          ) : loading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <EmptyState onClear={clearFilters} />
          ) : (
            <>
              <PatientTable
                patients={pageItems}
                onSort={toggleSort}
                onSelect={setSelectedPatientId}
                onOpenProfile={(id) => setSelectedPatientId(id)}
              />
              <PatientMobileList
                patients={pageItems}
                onSelect={setSelectedPatientId}
              />
              <PaginationFooter
                page={currentPage}
                totalPages={totalPages}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
              />
            </>
          )}
        </section>
      </main>

      {drawerPatient ? (
        <PatientProfileDrawer
          patient={drawerPatient}
          loading={drawerLoading}
          onClose={() => setSelectedPatientId(null)}
        />
      ) : null}
    </>
  );
}

function formatKpi(n: number): string {
  return n.toLocaleString("en-US");
}

function KpiRow({
  stats,
  loading,
}: {
  stats: DoctorPatientStatsApi;
  loading: boolean;
}) {
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date());

  const kpis = [
    {
      label: "Total Patients",
      value: formatKpi(stats.totalPatients),
      hint: "From clinic bookings",
      hintClass: "text-on-surface-variant",
      icon: Users,
      iconClass: "bg-primary-container text-on-primary-container",
    },
    {
      label: "New This Month",
      value: formatKpi(stats.newThisMonth),
      hint: monthLabel,
      hintClass: "text-on-surface-variant",
      icon: UserPlus,
      iconClass: "bg-secondary-container text-on-secondary-container",
    },
    {
      label: "Active Patients",
      value: formatKpi(stats.activePatients),
      hint: "Visited ≤ 90d",
      hintClass: "text-on-surface-variant",
      icon: HeartPulse,
      iconClass: "bg-success-container text-on-success-container",
    },
    {
      label: "Follow-ups Due",
      value: formatKpi(stats.followUpsDue),
      hint: "Upcoming / recall",
      hintClass: "bg-warning-container text-on-warning-container",
      icon: CalendarCheck,
      iconClass: "bg-warning-container text-on-warning-container",
    },
  ];

  return (
    <section
      aria-label="Patient Overview Statistics"
      className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
    >
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-label-lg font-medium text-on-surface-variant">
              {kpi.label}
            </span>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded ${kpi.iconClass}`}
            >
              <kpi.icon className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-display-md font-semibold text-on-surface tabular-nums">
              {loading ? "—" : kpi.value}
            </span>
            <span
              className={`text-label-sm font-semibold whitespace-nowrap tabular-nums ${kpi.hintClass.includes("bg-") ? `inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${kpi.hintClass}` : `text-body-sm ${kpi.hintClass}`}`}
            >
              {kpi.hint}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[][];
}) {
  return (
    <select
      aria-label={`Filter by ${label}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:bg-surface-container focus:ring-2 focus:ring-primary focus:outline-none"
    >
      {options.map(([val, text]) => (
        <option key={val} value={val}>
          {text}
        </option>
      ))}
    </select>
  );
}

function SortButton({
  label,
  sortKey,
  onSort,
}: {
  label: string;
  sortKey: PatientSortKey;
  onSort: (key: PatientSortKey) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className="inline-flex items-center gap-1 rounded hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
    >
      <span>{label}</span>
      <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}

function PatientTable({
  patients,
  onSort,
  onSelect,
  onOpenProfile,
}: {
  patients: PanelPatient[];
  onSort: (key: PatientSortKey) => void;
  onSelect: (id: string) => void;
  onOpenProfile: (id: string) => void;
}) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left" aria-label="Patient records table">
        <thead>
          <tr className="border-b border-outline bg-surface-container-low">
            {[
              { label: "Patient", sort: "name" as const },
              { label: "Patient ID" },
              { label: "Age / Gender" },
              { label: "Phone Number" },
              { label: "Last Visit", sort: "lastVisit" as const },
              { label: "Total Appointments", sort: "visits" as const },
              { label: "Status" },
              { label: "Actions", alignRight: true },
            ].map((col) => (
              <th
                key={col.label}
                scope="col"
                className={`px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase ${col.alignRight ? "text-right" : ""}`}
              >
                {col.sort ? (
                  <SortButton label={col.label} sortKey={col.sort} onSort={onSort} />
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline">
          {patients.map((patient) => (
            <tr
              key={patient.id}
              className="cursor-pointer transition-colors hover:bg-surface-container-low"
              onClick={() => onSelect(patient.id)}
            >
              <td className="px-gutter-md py-3">
                <PatientCell patient={patient} />
              </td>
              <td className="px-gutter-md py-3 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
                {patient.displayId ?? patient.id}
              </td>
              <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
                {patient.age} yrs · {patient.gender}
              </td>
              <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
                {patient.phone}
              </td>
              <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
                {patient.lastVisitLabel}
              </td>
              <td className="px-gutter-md py-3 text-body-sm text-on-surface tabular-nums">
                {patient.totalVisits}
              </td>
              <td className="px-gutter-md py-3">
                <PatientStatusBadge status={patient.status} />
              </td>
              <td className="px-gutter-md py-3 text-right">
                <button
                  type="button"
                  className="text-label-lg font-medium text-primary hover:text-secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenProfile(patient.id);
                  }}
                >
                  View Profile
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PatientCell({ patient }: { patient: PanelPatient }) {
  return (
    <div className="flex items-center gap-gutter-sm">
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-label-sm font-medium text-on-primary-container">
        {patient.initials}
      </span>
      <span className="text-label-lg font-medium text-on-surface">
        {patient.name}
      </span>
    </div>
  );
}

function PatientMobileList({
  patients,
  onSelect,
}: {
  patients: PanelPatient[];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="divide-y divide-outline md:hidden">
      {patients.map((patient) => (
        <button
          key={patient.id}
          type="button"
          className="flex w-full flex-col gap-gutter-sm p-gutter-md text-left hover:bg-surface-container-low"
          onClick={() => onSelect(patient.id)}
        >
          <div className="flex items-center justify-between gap-2">
            <PatientCell patient={patient} />
            <PatientStatusBadge status={patient.status} />
          </div>
          <p className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant">
            {patient.displayId ?? patient.id} · Last visit {patient.lastVisitLabel}
          </p>
        </button>
      ))}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm px-gutter-md py-16 text-center">
      <Loader2
        className="h-8 w-8 animate-spin text-primary"
        aria-hidden
      />
      <p className="text-body-sm text-on-surface-variant">Loading patients…</p>
    </div>
  );
}

function LoadErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm px-gutter-md py-12 text-center">
      <h2 className="text-title-md font-semibold text-on-surface">
        Could not load patients
      </h2>
      <p className="max-w-md text-body-sm text-on-surface-variant">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        Retry
      </button>
    </div>
  );
}

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm px-gutter-md py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-outline bg-surface-container-low text-on-surface-variant">
        <UserX className="h-5 w-5" aria-hidden />
      </div>
      <h2 className="text-title-md font-semibold text-on-surface">
        No matching patients found
      </h2>
      <p className="max-w-sm text-body-sm text-on-surface-variant">
        Try adjusting your search query or clearing active filters to view your
        clinic patient records.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-2 inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        Clear Filters
      </button>
    </div>
  );
}

function PaginationFooter({
  page,
  totalPages,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-sm border-t border-outline bg-surface-container-low px-gutter-md py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-body-sm text-on-surface-variant tabular-nums">
        Page {page} of {totalPages}
      </span>
      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          disabled={page <= 1}
          onClick={onPrev}
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-semibold text-on-surface-variant hover:bg-surface-container-low disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={onNext}
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-semibold text-on-surface-variant hover:bg-surface-container-low disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}