"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronsUpDown,
  Eye,
  FileEdit,
  FilePlus2,
  FileText,
  FileX,
  Loader2,
  Pencil,
  Printer,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  createDoctorPrescription,
  fetchDoctorPrescriptions,
  updateDoctorPrescription,
} from "@/lib/api/doctor-prescriptions";
import { fetchDoctorPatients } from "@/lib/api/doctor-patients";
import {
  mapApiPrescription,
  mapApiPrescriptions,
  mapFormToWriteApi,
  mapPrescriptionStats,
  type PrescriptionKpiView,
} from "@/lib/dashboard/doctor-prescription-mapper";
import {
  filterPrescriptions,
  medicinesSummary,
  PANEL_PRESCRIPTIONS,
  PRESCRIPTION_KPI_BASE,
  type PanelPrescription,
  type PrescriptionFormSubmit,
  type PrescriptionSortKey,
  type SortDirection,
} from "@/lib/dashboard/mock-prescriptions-data";
import { useDashboardUi } from "../dashboard-ui-context";
import { PrescriptionDetailsModal } from "./prescription-details-modal";
import {
  PrescriptionFormPanel,
  type PrescriptionPatientOption,
} from "./prescription-form-panel";
import { PrescriptionStatusBadge } from "./prescription-status-badge";

const DEFAULT_KPIS: PrescriptionKpiView = {
  total: PRESCRIPTION_KPI_BASE.total,
  thisMonth: PRESCRIPTION_KPI_BASE.thisMonth,
  monthLabel: PRESCRIPTION_KPI_BASE.monthLabel,
  today: PRESCRIPTION_KPI_BASE.today,
  drafts: 0,
};

export function PrescriptionsContent() {
  const { globalSearch } = useDashboardUi();
  const [prescriptions, setPrescriptions] = useState<PanelPrescription[]>([]);
  const [kpis, setKpis] = useState<PrescriptionKpiView>(DEFAULT_KPIS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [patientOptions, setPatientOptions] = useState<
    PrescriptionPatientOption[]
  >([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [dateRange, setDateRange] = useState<"all" | "today" | "7d" | "30d">(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState<"all" | "Issued" | "Draft">(
    "all",
  );
  const [sortKey, setSortKey] = useState<PrescriptionSortKey>("date");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingRx, setEditingRx] = useState<PanelPrescription | null>(null);
  const [viewRxId, setViewRxId] = useState<string | null>(null);
  const [issuePending, setIssuePending] = useState<PrescriptionFormSubmit | null>(
    null,
  );

  const searchTerm = [globalSearch, localSearch].filter(Boolean).join(" ");

  const filtered = useMemo(
    () =>
      filterPrescriptions(prescriptions, {
        searchTerm,
        dateRange,
        status: statusFilter,
        sortKey,
        sortDir,
      }),
    [dateRange, prescriptions, searchTerm, sortDir, sortKey, statusFilter],
  );

  const loadPrescriptions = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorPrescriptions();
    if (result.kind === "success") {
      setPrescriptions(mapApiPrescriptions(result.data.prescriptions));
      setKpis(mapPrescriptionStats(result.data.stats));
      setLoading(false);
      return;
    }
    if (result.code === "not_configured") {
      setPrescriptions(PANEL_PRESCRIPTIONS);
      setKpis({
        ...DEFAULT_KPIS,
        drafts: PANEL_PRESCRIPTIONS.filter((rx) => rx.status === "Draft").length,
      });
      setLoading(false);
      return;
    }
    setPrescriptions([]);
    setLoadError(result.message);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPrescriptions();
  }, [loadPrescriptions]);

  const loadPatientsForForm = useCallback(async () => {
    setPatientsLoading(true);
    const result = await fetchDoctorPatients();
    if (result.kind === "success") {
      setPatientOptions(
        result.data.patients.map((patient) => ({
          patientKey: patient.id,
          displayId: patient.displayId,
          name: patient.fullName,
        })),
      );
    } else {
      setPatientOptions([]);
    }
    setPatientsLoading(false);
  }, []);

  useEffect(() => {
    if (!formOpen) return;
    void loadPatientsForForm();
  }, [formOpen, loadPatientsForForm]);

  const viewedRx =
    prescriptions.find((rx) => rx.recordId === viewRxId) ?? null;

  useEffect(() => {
    if (!formOpen && !viewRxId && !issuePending) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [formOpen, issuePending, viewRxId]);

  function toggleSort(key: PrescriptionSortKey) {
    if (sortKey === key) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("desc");
  }

  function clearFilters() {
    setLocalSearch("");
    setDateRange("all");
    setStatusFilter("all");
    setSortKey("date");
    setSortDir("desc");
  }

  function openCreateForm() {
    setEditingRx(null);
    setFormOpen(true);
  }

  function openEditForm(rx: PanelPrescription) {
    setEditingRx(rx);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingRx(null);
  }

  async function persistPrescription(
    payload: PrescriptionFormSubmit,
    status: "Draft" | "Issued",
  ): Promise<boolean> {
    setSaving(true);
    setActionError(null);
    const body = mapFormToWriteApi(payload, status);
    const result = payload.recordId
      ? await updateDoctorPrescription(payload.recordId, body)
      : await createDoctorPrescription(body);

    if (result.kind !== "success") {
      setActionError(result.message);
      setSaving(false);
      return false;
    }

    const mapped = mapApiPrescription(result.data);
    setPrescriptions((items) => {
      const exists = items.some((rx) => rx.recordId === mapped.recordId);
      if (exists) {
        return items.map((rx) =>
          rx.recordId === mapped.recordId ? mapped : rx,
        );
      }
      return [mapped, ...items];
    });
    await loadPrescriptions();
    setSaving(false);
    return true;
  }

  async function saveDraft(payload: PrescriptionFormSubmit) {
    const ok = await persistPrescription(payload, "Draft");
    if (ok) closeForm();
  }

  function requestIssue(payload: PrescriptionFormSubmit) {
    setIssuePending(payload);
  }

  async function confirmIssue() {
    if (!issuePending) return;
    const ok = await persistPrescription(issuePending, "Issued");
    setIssuePending(null);
    if (ok) closeForm();
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <section className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="text-headline-lg font-semibold text-on-surface">
              Prescriptions
            </h1>
            <p className="text-body-md text-on-surface-variant">
              Create and manage patient prescriptions for clinic consultations.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-gutter-sm rounded bg-primary px-4 py-2.5 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden />
            Create Prescription
          </button>
        </section>

        {loadError ? (
          <div className="rounded-md border border-outline bg-surface-container p-gutter-md text-body-sm text-on-surface-variant">
            Could not load prescriptions: {loadError}{" "}
            <button
              type="button"
              onClick={() => void loadPrescriptions()}
              className="font-medium text-primary hover:underline"
            >
              Retry
            </button>
          </div>
        ) : null}

        {actionError ? (
          <div
            role="alert"
            className="rounded-md border border-error/30 bg-error-container p-gutter-md text-body-sm text-on-error-container"
          >
            {actionError}
          </div>
        ) : null}

        <KpiRow kpis={kpis} />

        <section className="flex flex-col rounded-md border border-outline bg-surface-container">
          <div className="flex flex-col gap-gutter-md border-b border-outline p-gutter-md lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-gutter-sm">
              <SearchField value={localSearch} onChange={setLocalSearch} />
              <select
                aria-label="Filter by date range"
                value={dateRange}
                onChange={(e) =>
                  setDateRange(e.target.value as typeof dateRange)
                }
                className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
              <select
                aria-label="Filter by prescription status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as typeof statusFilter)
                }
                className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="Issued">Issued</option>
                <option value="Draft">Draft</option>
              </select>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-label-lg font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Clear Filters
              </button>
            </div>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              {loading
                ? "Loading prescriptions…"
                : `Showing ${filtered.length} of ${prescriptions.length} prescriptions`}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-gutter-xl text-center">
              <FileX className="h-6 w-6 text-on-surface-variant" aria-hidden />
              <p className="text-body-sm text-on-surface-variant">
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Loading…
                  </span>
                ) : (
                  "No prescriptions match the selected filters."
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-outline bg-surface-container-low">
                      <SortableHeader
                        label="Prescription ID"
                        onClick={() => toggleSort("id")}
                      />
                      <th
                        scope="col"
                        className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
                      >
                        Patient
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
                      >
                        Appointment
                      </th>
                      <SortableHeader
                        label="Created Date"
                        onClick={() => toggleSort("date")}
                      />
                      <th
                        scope="col"
                        className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
                      >
                        Medicines
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-md py-3 text-right text-label-sm font-semibold text-on-surface-variant uppercase"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {filtered.map((rx) => (
                      <PrescriptionTableRow
                        key={rx.id}
                        rx={rx}
                        onView={() => setViewRxId(rx.recordId)}
                        onEdit={() => openEditForm(rx)}
                        onPrint={() => setViewRxId(rx.recordId)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="divide-y divide-outline md:hidden">
                {filtered.map((rx) => (
                  <PrescriptionMobileCard
                    key={rx.id}
                    rx={rx}
                    onView={() => setViewRxId(rx.recordId)}
                    onEdit={() => openEditForm(rx)}
                    onPrint={() => setViewRxId(rx.recordId)}
                  />
                ))}
              </div>
            </>
          )}

          {filtered.length > 0 ? (
            <div className="border-t border-outline p-gutter-md text-body-sm text-on-surface-variant">
              Showing 1–{filtered.length} of {filtered.length} results
            </div>
          ) : null}
        </section>
      </main>

      {formOpen ? (
        <PrescriptionFormPanel
          editing={editingRx}
          patients={patientOptions}
          patientsLoading={patientsLoading}
          saving={saving}
          onClose={closeForm}
          onSaveDraft={(payload) => void saveDraft(payload)}
          onIssueRequest={requestIssue}
        />
      ) : null}

      {viewedRx ? (
        <PrescriptionDetailsModal
          prescription={viewedRx}
          onClose={() => setViewRxId(null)}
        />
      ) : null}

      {issuePending ? (
        <IssueConfirmModal
          onCancel={() => setIssuePending(null)}
          onConfirm={() => void confirmIssue()}
        />
      ) : null}
    </>
  );
}

function KpiRow({ kpis }: { kpis: PrescriptionKpiView }) {
  const items = [
    {
      label: "Total Prescriptions",
      value: String(kpis.total),
      hint: "All records",
      icon: FileText,
      iconClass: "bg-primary-container text-on-primary-container",
    },
    {
      label: "This Month",
      value: String(kpis.thisMonth),
      hint: kpis.monthLabel,
      icon: Calendar,
      iconClass: "bg-secondary-container text-on-secondary-container",
    },
    {
      label: "Prescriptions Today",
      value: String(kpis.today),
      hint: "Written today",
      icon: CheckCircle2,
      iconClass: "bg-success-container text-on-success-container",
    },
    {
      label: "Draft Prescriptions",
      value: String(kpis.drafts),
      hint: "Pending issue",
      icon: FileEdit,
      iconClass: "bg-warning-container text-on-warning-container",
      hintBadge: true,
    },
  ];

  return (
    <section
      aria-label="Prescription Overview"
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
            {item.hintBadge ? (
              <span className="whitespace-nowrap rounded-full bg-warning-container px-2 py-0.5 text-label-sm font-semibold text-on-warning-container">
                Pending issue
              </span>
            ) : (
              <span className="truncate text-body-sm text-on-surface-variant">
                {item.hint}
              </span>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full sm:w-72">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search patient name or RX ID..."
        aria-label="Search prescriptions by patient name or prescription ID"
        className="w-full rounded border border-outline bg-surface-container-low py-1.5 pr-3 pl-9 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:ring-2 focus:ring-primary focus:outline-none"
      />
    </div>
  );
}

function SortableHeader({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <th
      scope="col"
      className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
    >
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 hover:text-on-surface"
      >
        <span>{label}</span>
        <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden />
      </button>
    </th>
  );
}

function PrescriptionTableRow({
  rx,
  onView,
  onEdit,
  onPrint,
}: {
  rx: PanelPrescription;
  onView: () => void;
  onEdit: () => void;
  onPrint: () => void;
}) {
  return (
    <tr className="transition-colors hover:bg-surface-container-low">
      <td className="px-gutter-md py-3.5 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
        {rx.id}
      </td>
      <td className="px-gutter-md py-3.5">
        <div className="flex flex-col">
          <Link
            href={`/patients/${encodeURIComponent(rx.patientKey)}`}
            className="text-label-lg font-medium text-on-surface hover:text-primary"
          >
            {rx.patientName}
          </Link>
          <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
            {rx.patientId}
          </span>
        </div>
      </td>
      <td className="px-gutter-md py-3.5">
        {rx.appointmentId ? (
          <Link
            href={`/appointments/${encodeURIComponent(rx.appointmentId)}`}
            className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface hover:text-primary tabular-nums"
          >
            {rx.appointmentLabel || "—"}
          </Link>
        ) : (
          <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
            —
          </span>
        )}
      </td>
      <td className="px-gutter-md py-3.5 text-body-sm text-on-surface tabular-nums whitespace-nowrap">
        {rx.dateLabel}
      </td>
      <td className="px-gutter-md py-3.5 text-body-sm text-on-surface tabular-nums">
        {medicinesSummary(rx)}
      </td>
      <td className="px-gutter-md py-3.5">
        <PrescriptionStatusBadge status={rx.status} />
      </td>
      <td className="px-gutter-md py-3.5 text-right">
        <RowActions rx={rx} onView={onView} onEdit={onEdit} onPrint={onPrint} />
      </td>
    </tr>
  );
}

function PrescriptionMobileCard({
  rx,
  onView,
  onEdit,
  onPrint,
}: {
  rx: PanelPrescription;
  onView: () => void;
  onEdit: () => void;
  onPrint: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 p-gutter-md">
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
          {rx.id}
        </span>
        <PrescriptionStatusBadge status={rx.status} />
      </div>
      <div>
        <Link
          href={`/patients/${encodeURIComponent(rx.patientKey)}`}
          className="text-label-lg font-medium text-on-surface"
        >
          {rx.patientName}
        </Link>
        <p className="text-body-sm text-on-surface-variant">
          {rx.dateLabel} · {medicinesSummary(rx)}
        </p>
      </div>
      <RowActions rx={rx} onView={onView} onEdit={onEdit} onPrint={onPrint} />
    </div>
  );
}

function RowActions({
  rx,
  onView,
  onEdit,
  onPrint,
}: {
  rx: PanelPrescription;
  onView: () => void;
  onEdit: () => void;
  onPrint: () => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={onView}
        className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
      >
        <Eye className="h-3.5 w-3.5 text-primary" aria-hidden />
        View
      </button>
      {rx.status === "Draft" ? (
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
        >
          <Pencil className="h-3.5 w-3.5 text-secondary" aria-hidden />
          Edit
        </button>
      ) : null}
      <button
        type="button"
        onClick={onPrint}
        className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
      >
        <Printer className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden />
        Print
      </button>
    </div>
  );
}

function IssueConfirmModal({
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
      aria-labelledby="confirm-issue-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-dark-teal/50 p-gutter-md"
    >
      <div className="flex w-full max-w-md flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg shadow-lg">
        <h2
          id="confirm-issue-title"
          className="text-headline-md font-semibold text-on-surface"
        >
          Issue Prescription?
        </h2>
        <p className="text-body-sm text-on-surface-variant">
          Once issued, this prescription will be finalized for the patient&apos;s
          clinic record and cannot be edited.
        </p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface"
          >
            Go Back
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
          >
            Confirm & Issue
          </button>
        </div>
      </div>
    </div>
  );
}