import type { DoctorEarningsApi } from "@/lib/api/doctor-earnings";
import type {
  ChartGranularity,
  ChartPoint,
  EarningsTransaction,
  PendingPayment,
  PaymentMethod,
  TransactionStatus,
} from "@/lib/dashboard/mock-earnings-data";
import {
  EARNINGS_KPI,
  EARNINGS_TRANSACTIONS,
  formatInr,
  MONTH_SETTLED_TOTAL,
  PAYMENT_BREAKDOWN,
  PENDING_PAYMENTS,
  REVENUE_CHART_DATA,
} from "@/lib/dashboard/mock-earnings-data";

export type EarningsPanelModel = {
  kpi: {
    totalEarnings: string;
    totalDelta: string;
    monthEarnings: string;
    monthVisits: string;
    weekEarnings: string;
    weekVisits: string;
    pendingAmount: string;
    pendingCount: string;
  };
  chart: Record<ChartGranularity, ChartPoint[]>;
  paymentBreakdown: {
    label: string;
    amount: string;
    width: number;
    barClass: string;
    meta: string;
  }[];
  monthSettledTotal: string;
  pendingPayments: PendingPayment[];
  transactions: EarningsTransaction[];
};

const METHOD_BAR_CLASS: Record<string, string> = {
  upi: "bg-secondary-mint",
  cash: "bg-primary",
  card: "bg-dark-teal",
};

function mapPaymentStatus(raw: string): TransactionStatus {
  switch (raw.trim().toLowerCase()) {
    case "pending":
      return "Pending";
    case "failed":
      return "Failed";
    default:
      return "Paid";
  }
}

function mapPaymentMethod(raw: string): PaymentMethod {
  switch (raw.trim().toLowerCase()) {
    case "cash":
      return "Cash";
    case "card":
      return "Card";
    default:
      return "UPI";
  }
}

function formatDisplayDate(iso: string): string {
  const parsed = Date.parse(`${iso}T12:00:00`);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

function formatTrend(percent: number): string {
  const sign = percent > 0 ? "+" : "";
  return `${sign}${percent}%`;
}

export function getMockEarningsPanel(): EarningsPanelModel {
  return {
    kpi: {
      totalEarnings: EARNINGS_KPI.totalEarnings.replace("$", "₹"),
      totalDelta: EARNINGS_KPI.totalDelta,
      monthEarnings: EARNINGS_KPI.monthEarnings.replace("$", "₹"),
      monthVisits: EARNINGS_KPI.monthVisits,
      weekEarnings: EARNINGS_KPI.weekEarnings.replace("$", "₹"),
      weekVisits: EARNINGS_KPI.weekVisits,
      pendingAmount: EARNINGS_KPI.pendingAmount.replace("$", "₹"),
      pendingCount: EARNINGS_KPI.pendingCount,
    },
    chart: REVENUE_CHART_DATA,
    paymentBreakdown: PAYMENT_BREAKDOWN.map((row) => ({
      label: row.label,
      amount: row.amount.replace("$", "₹"),
      width: row.width,
      barClass: row.barClass,
      meta: row.meta,
    })),
    monthSettledTotal: MONTH_SETTLED_TOTAL.replace("$", "₹"),
    pendingPayments: PENDING_PAYMENTS,
    transactions: EARNINGS_TRANSACTIONS,
  };
}

export function mapDoctorEarningsToPanel(data: DoctorEarningsApi): EarningsPanelModel {
  const { kpi } = data;

  const transactions: EarningsTransaction[] = data.transactions.map((tx) => ({
    id: tx.id,
    patientId: tx.patientDisplayId || tx.patientKey,
    patientName: tx.patientName,
    appointmentId: tx.appointmentId,
    aptId: tx.bookingId || tx.appointmentId,
    date: tx.date,
    dateLabel: formatDisplayDate(tx.date),
    amount: tx.amountInr,
    method: mapPaymentMethod(tx.method),
    status: mapPaymentStatus(tx.paymentStatus),
    ref: tx.reference,
  }));

  const granules: ChartGranularity[] = ["daily", "weekly", "monthly"];
  const chart = granules.reduce(
    (acc, key) => {
      acc[key] = (data.chart[key] ?? []).map((point) => ({
        label: point.label,
        value: point.value,
      }));
      return acc;
    },
    { daily: [], weekly: [], monthly: [] } as Record<
      ChartGranularity,
      ChartPoint[]
    >,
  );

  const totalBreakdown = data.paymentBreakdown.reduce(
    (sum, row) => sum + row.amountInr,
    0,
  );
  const paymentBreakdown = data.paymentBreakdown.map((row) => ({
    label: row.label,
    amount: formatInr(row.amountInr),
    width:
      totalBreakdown > 0
        ? Math.max(8, Math.round((row.amountInr / totalBreakdown) * 100))
        : 0,
    barClass: METHOD_BAR_CLASS[row.method] ?? "bg-primary",
    meta: `${row.count} transactions · Paid`,
  }));

  const pendingPayments: PendingPayment[] = data.pending.map((item) => ({
    patientName: item.patientName,
    appointmentId: item.appointmentId,
    aptId: item.bookingId || item.appointmentId,
    visitLabel: item.visitLabel,
    amount: item.amountInr,
  }));

  return {
    kpi: {
      totalEarnings: formatInr(kpi.totalEarningsInr),
      totalDelta: formatTrend(kpi.totalTrendPercent),
      monthEarnings: formatInr(kpi.monthEarningsInr),
      monthVisits: `${kpi.monthVisits} clinic visits`,
      weekEarnings: formatInr(kpi.weekEarningsInr),
      weekVisits: `${kpi.weekVisits} clinic visits`,
      pendingAmount: formatInr(kpi.pendingAmountInr),
      pendingCount: `${kpi.pendingCount} awaiting`,
    },
    chart,
    paymentBreakdown,
    monthSettledTotal: formatInr(data.monthSettledInr),
    pendingPayments,
    transactions,
  };
}