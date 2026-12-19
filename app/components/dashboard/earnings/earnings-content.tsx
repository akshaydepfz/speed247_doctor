"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  ChevronsUpDown,
  Clock,
  Download,
  Loader2,
  Receipt,
  RotateCcw,
  Search,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { fetchDoctorEarnings } from "@/lib/api/doctor-earnings";
import {
  getMockEarningsPanel,
  mapDoctorEarningsToPanel,
  type EarningsPanelModel,
} from "@/lib/dashboard/doctor-earnings-mapper";
import {
  filterTransactions,
  formatInr,
  transactionsToCsv,
  type EarningsTransaction,
  type PaymentMethod,
  type SortDirection,
  type TransactionSortKey,
  type TransactionStatus,
} from "@/lib/dashboard/mock-earnings-data";
import { useDashboardUi } from "../dashboard-ui-context";
import { RevenueTrendChart } from "./revenue-trend-chart";
import { TransactionDetailDrawer } from "./transaction-detail-drawer";
import { TransactionStatusBadge } from "./transaction-status-badge";

function appointmentHref(tx: EarningsTransaction): string {
  const id = tx.appointmentId ?? tx.aptId;
  return `/appointments/${encodeURIComponent(id)}`;
}

export function EarningsContent() {
  const { globalSearch } = useDashboardUi();
  const [panel, setPanel] = useState<EarningsPanelModel>(() =>
    getMockEarningsPanel(),
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [period, setPeriod] = useState("this-month");
  const [showCustomRange, setShowCustomRange] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [appliedCustomStart, setAppliedCustomStart] = useState("");
  const [appliedCustomEnd, setAppliedCustomEnd] = useState("");

  const [localSearch, setLocalSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TransactionStatus>(
    "all",
  );
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>("all");
  const [sortKey, setSortKey] = useState<TransactionSortKey>("date");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  const searchTerm = [globalSearch, localSearch].filter(Boolean).join(" ");

  const transactions = panel.transactions;

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, {
        searchTerm,
        status: statusFilter,
        method: methodFilter,
        sortKey,
        sortDir,
      }),
    [methodFilter, searchTerm, sortDir, sortKey, statusFilter, transactions],
  );

  const selectedTx =
    transactions.find((tx) => tx.id === selectedTxId) ?? null;

  const loadEarnings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorEarnings({
      period,
      startDate:
        period === "custom" ? appliedCustomStart || undefined : undefined,
      endDate: period === "custom" ? appliedCustomEnd || undefined : undefined,
    });
    if (result.kind === "success") {
      setPanel(mapDoctorEarningsToPanel(result.data));
      setLoading(false);
      return;
    }
    if (result.code === "not_configured") {
      setPanel(getMockEarningsPanel());
      setLoading(false);
      return;
    }
    setPanel({
      ...getMockEarningsPanel(),
      transactions: [],
      pendingPayments: [],
    });
    setLoadError(result.message);
    setLoading(false);
  }, [appliedCustomEnd, appliedCustomStart, period]);

  useEffect(() => {
    void loadEarnings();
  }, [loadEarnings]);

  useEffect(() => {
    setShowCustomRange(period === "custom");
  }, [period]);

  useEffect(() => {
    if (!selectedTxId) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedTxId]);

  function toggleSort(key: TransactionSortKey) {
    if (sortKey === key) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir("desc");
  }

  function clearFilters() {
    setLocalSearch("");
    setStatusFilter("all");
    setMethodFilter("all");
    setSortKey("date");
    setSortDir("desc");
  }

  function exportReport() {
    const blob = new Blob([transactionsToCsv(filtered)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "earnings-transactions.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <section className="flex flex-col gap-gutter-md lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="text-headline-lg font-semibold text-on-surface">
              Earnings & Payments
            </h1>
            <p className="text-body-md text-on-surface-variant">
              Track your clinic consultation revenue and payment history.
            </p>
          </div>
          <HeaderPeriodControls
            period={period}
            onPeriodChange={setPeriod}
            onExport={exportReport}
          />
        </section>

        {showCustomRange ? (
          <section className="flex flex-wrap items-center gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md">
            <span className="text-label-lg font-medium text-on-surface">
              Custom Range:
            </span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Start date"
              className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
            <span className="text-on-surface-variant">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label="End date"
              className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setAppliedCustomStart(customStart);
                setAppliedCustomEnd(customEnd);
              }}
              className="rounded bg-primary px-3.5 py-1.5 text-label-sm font-medium text-on-primary"
            >
              Apply
            </button>
          </section>
        ) : null}

        {loadError ? (
          <div className="rounded-md border border-outline bg-surface-container p-gutter-md text-body-sm text-on-surface-variant">
            Could not load earnings: {loadError}{" "}
            <button
              type="button"
              onClick={() => void loadEarnings()}
              className="font-medium text-primary hover:underline"
            >
              Retry
            </button>
          </div>
        ) : null}

        <KpiRow kpi={panel.kpi} loading={loading} />

        <div className="grid grid-cols-1 items-stretch gap-gutter-lg xl:grid-cols-12">
          <RevenueTrendChart dataByGranularity={panel.chart} />
          <PaymentBreakdownCard
            breakdown={panel.paymentBreakdown}
            monthSettled={panel.monthSettledTotal}
            loading={loading}
          />
        </div>

        <PendingPaymentsSection
          items={panel.pendingPayments}
          loading={loading}
        />

        <TransactionsSection
          items={filtered}
          total={transactions.length}
          loading={loading}
          localSearch={localSearch}
          onSearchChange={setLocalSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          methodFilter={methodFilter}
          onMethodChange={setMethodFilter}
          onClear={clearFilters}
          onSort={toggleSort}
          onOpen={setSelectedTxId}
        />
      </main>

      {selectedTx ? (
        <TransactionDetailDrawer
          transaction={selectedTx}
          onClose={() => setSelectedTxId(null)}
        />
      ) : null}
    </>
  );
}

function HeaderPeriodControls({
  period,
  onPeriodChange,
  onExport,
}: {
  period: string;
  onPeriodChange: (value: string) => void;
  onExport: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-gutter-sm">
      <select
        aria-label="Select date period"
        value={period}
        onChange={(e) => onPeriodChange(e.target.value)}
        className="rounded border border-outline bg-surface-container px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
      >
        <option value="this-month">This Month</option>
        <option value="today">Today</option>
        <option value="this-week">This Week</option>
        <option value="last-month">Last Month</option>
        <option value="custom">Custom Date Range</option>
      </select>
      <select
        aria-label="Select month"
        className="rounded border border-outline bg-surface-container px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
      >
        <option value="2026-12">December 2026</option>
        <option value="2026-11">November 2026</option>
        <option value="2026-10">October 2026</option>
      </select>
      <button
        type="button"
        onClick={onExport}
        className="inline-flex items-center gap-gutter-sm rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
      >
        <Download className="h-4 w-4 text-primary" aria-hidden />
        Export Report
      </button>
    </div>
  );
}

function KpiRow({
  kpi,
  loading,
}: {
  kpi: EarningsPanelModel["kpi"];
  loading: boolean;
}) {
  const items = [
    {
      label: "Total Earnings",
      value: kpi.totalEarnings,
      hint: kpi.totalDelta,
      hintBadge: true,
      icon: Wallet,
      iconClass: "bg-primary-container text-on-primary-container",
    },
    {
      label: "This Month",
      value: kpi.monthEarnings,
      hint: kpi.monthVisits,
      icon: Calendar,
      iconClass: "bg-secondary-container text-on-secondary-container",
    },
    {
      label: "This Week",
      value: kpi.weekEarnings,
      hint: kpi.weekVisits,
      icon: TrendingUp,
      iconClass: "bg-success-container text-on-success-container",
    },
    {
      label: "Pending Payments",
      value: kpi.pendingAmount,
      hint: kpi.pendingCount,
      hintBadge: true,
      hintWarning: true,
      icon: Clock,
      iconClass: "bg-warning-container text-on-warning-container",
    },
  ];

  return (
    <section
      aria-label="Earnings Overview"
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
              {loading ? "—" : item.value}
            </span>
            {item.hintBadge ? (
              <span
                className={`whitespace-nowrap rounded-full px-2 py-0.5 text-label-sm font-semibold tabular-nums ${
                  item.hintWarning
                    ? "bg-warning-container text-on-warning-container"
                    : "bg-secondary-container text-on-secondary-container"
                }`}
              >
                {item.hint}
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

function PaymentBreakdownCard({
  breakdown,
  monthSettled,
  loading,
}: {
  breakdown: EarningsPanelModel["paymentBreakdown"];
  monthSettled: string;
  loading: boolean;
}) {
  return (
    <section className="flex flex-col justify-between gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:col-span-4 lg:p-gutter-lg">
      <div>
        <h2 className="text-headline-md font-semibold text-on-surface">
          Payment Breakdown
        </h2>
        <p className="text-body-sm text-on-surface-variant">
          By clinic payment method
        </p>
      </div>
      <div className="flex flex-col gap-gutter-md">
        {breakdown.length === 0 && !loading ? (
          <p className="text-body-sm text-on-surface-variant">
            Paid visits this month will appear here.
          </p>
        ) : null}
        {breakdown.map((row) => (
          <div key={row.label} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-label-lg font-medium text-on-surface">
                {row.label}
              </span>
              <span className="text-label-lg font-medium text-on-surface tabular-nums">
                {row.amount}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-low">
              <div
                className={`h-full rounded-full ${row.barClass}`}
                style={{ width: `${row.width}%` }}
              />
            </div>
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              {row.meta}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-outline pt-3">
        <span className="text-body-sm text-on-surface-variant">
          Total Settled (Month)
        </span>
        <span className="text-title-md font-semibold text-on-surface tabular-nums">
          {loading ? "—" : monthSettled}
        </span>
      </div>
    </section>
  );
}

function PendingPaymentsSection({
  items,
  loading,
}: {
  items: EarningsPanelModel["pendingPayments"];
  loading: boolean;
}) {
  return (
    <section className="flex flex-col rounded-md border border-outline bg-surface-container">
      <div className="flex items-center justify-between gap-2 border-b border-outline p-gutter-md lg:px-gutter-lg">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Pending Payments
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Clinic consultations awaiting payment confirmation
          </p>
        </div>
        <span className="rounded-full bg-warning-container px-2.5 py-0.5 text-label-sm font-semibold text-on-warning-container tabular-nums">
          {loading ? "—" : `${items.length} Pending`}
        </span>
      </div>
      <div className="divide-y divide-outline">
        {!loading && items.length === 0 ? (
          <p className="p-gutter-md text-body-sm text-on-surface-variant lg:px-gutter-lg">
            No pending consultation payments right now.
          </p>
        ) : null}
        {items.map((item) => (
          <div
            key={item.aptId}
            className="flex flex-col gap-2 p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg"
          >
            <div className="flex flex-col">
              <span className="text-label-lg font-medium text-on-surface">
                {item.patientName} ·{" "}
                <Link
                  href={`/appointments/${encodeURIComponent(item.appointmentId ?? item.aptId)}`}
                  className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary hover:underline tabular-nums"
                >
                  {item.aptId}
                </Link>
              </span>
              <span className="text-body-sm text-on-surface-variant tabular-nums">
                {item.visitLabel}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-title-md font-semibold text-on-surface tabular-nums">
                {formatInr(item.amount)}
              </span>
              <TransactionStatusBadge status="Pending" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TransactionsSection({
  items,
  total,
  localSearch,
  onSearchChange,
  statusFilter,
  onStatusChange,
  methodFilter,
  onMethodChange,
  onClear,
  onSort,
  onOpen,
  loading,
}: {
  items: EarningsTransaction[];
  total: number;
  loading: boolean;
  localSearch: string;
  onSearchChange: (value: string) => void;
  statusFilter: "all" | TransactionStatus;
  onStatusChange: (value: "all" | TransactionStatus) => void;
  methodFilter: "all" | PaymentMethod;
  onMethodChange: (value: "all" | PaymentMethod) => void;
  onClear: () => void;
  onSort: (key: TransactionSortKey) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <section className="flex flex-col rounded-md border border-outline bg-surface-container">
      <div className="flex flex-col gap-gutter-md border-b border-outline p-gutter-md lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-gutter-sm">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
              aria-hidden
            />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Patient or Transaction ID..."
              aria-label="Search transactions"
              className="w-full rounded border border-outline bg-surface-container-low py-1.5 pr-3 pl-9 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by payment status"
            value={statusFilter}
            onChange={(e) =>
              onStatusChange(e.target.value as typeof statusFilter)
            }
            className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
          <select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) =>
              onMethodChange(e.target.value as typeof methodFilter)
            }
            className="rounded border border-outline bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="all">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
          </select>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-label-lg font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Clear Filters
          </button>
        </div>
        <span className="text-body-sm text-on-surface-variant tabular-nums">
          Showing {items.length} of {total} transactions
        </span>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 px-gutter-md py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          <p className="text-body-sm text-on-surface-variant">
            Loading transactions…
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-gutter-md py-12 text-center">
          <Receipt className="h-6 w-6 text-on-surface-variant" aria-hidden />
          <h3 className="text-title-md font-semibold text-on-surface">
            No transactions found
          </h3>
          <p className="text-body-sm text-on-surface-variant">
            Try clearing active filters to see all clinic payment records.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline bg-surface-container-low">
                  <th
                    scope="col"
                    className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
                  >
                    Transaction ID
                  </th>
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
                    Appointment ID
                  </th>
                  <SortHeader label="Date" onClick={() => onSort("date")} />
                  <SortHeader
                    label="Amount"
                    onClick={() => onSort("amount")}
                  />
                  <th
                    scope="col"
                    className="px-gutter-md py-3 text-label-sm font-semibold text-on-surface-variant uppercase"
                  >
                    Method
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
                {items.map((tx) => (
                  <TxRow key={tx.id} tx={tx} onOpen={() => onOpen(tx.id)} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-outline md:hidden">
            {items.map((tx) => (
              <TxMobileCard key={tx.id} tx={tx} onOpen={() => onOpen(tx.id)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function SortHeader({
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

function TxRow({
  tx,
  onOpen,
}: {
  tx: EarningsTransaction;
  onOpen: () => void;
}) {
  return (
    <tr className="transition-colors hover:bg-surface-container-low">
      <td className="px-gutter-md py-3.5 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
        {tx.id}
      </td>
      <td className="px-gutter-md py-3.5">
        <div className="flex flex-col">
          <span className="text-label-lg font-medium text-on-surface">
            {tx.patientName}
          </span>
          <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
            {tx.patientId}
          </span>
        </div>
      </td>
      <td className="px-gutter-md py-3.5">
        <Link
          href={appointmentHref(tx)}
          className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface hover:text-primary tabular-nums"
        >
          {tx.aptId}
        </Link>
      </td>
      <td className="px-gutter-md py-3.5 text-body-sm whitespace-nowrap text-on-surface tabular-nums">
        {tx.dateLabel}
      </td>
      <td className="px-gutter-md py-3.5 text-label-lg font-medium text-on-surface tabular-nums">
        {formatInr(tx.amount)}
      </td>
      <td className="px-gutter-md py-3.5 text-body-sm text-on-surface">
        {tx.method}
      </td>
      <td className="px-gutter-md py-3.5">
        <TransactionStatusBadge status={tx.status} />
      </td>
      <td className="px-gutter-md py-3.5 text-right">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1 rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-medium text-on-surface hover:bg-surface-container-low"
        >
          View Details
        </button>
      </td>
    </tr>
  );
}

function TxMobileCard({
  tx,
  onOpen,
}: {
  tx: EarningsTransaction;
  onOpen: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 p-gutter-md">
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-primary tabular-nums">
          {tx.id}
        </span>
        <TransactionStatusBadge status={tx.status} />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-label-lg font-medium text-on-surface">
          {tx.patientName}
        </span>
        <span className="text-title-md font-semibold text-on-surface tabular-nums">
          {formatInr(tx.amount)}
        </span>
      </div>
      <div className="text-body-sm text-on-surface-variant tabular-nums">
        {tx.aptId} · {tx.dateLabel} · {tx.method}
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="w-full rounded border border-outline bg-surface-container py-1.5 text-label-sm font-medium text-on-surface"
      >
        View Details
      </button>
    </div>
  );
}