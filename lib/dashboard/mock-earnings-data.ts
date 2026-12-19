export type TransactionStatus = "Paid" | "Pending" | "Failed";
export type PaymentMethod = "UPI" | "Cash" | "Card";
export type ChartGranularity = "daily" | "weekly" | "monthly";

export type EarningsTransaction = {
  id: string;
  patientId: string;
  patientName: string;
  /** Internal appointment UUID for deep links */
  appointmentId?: string;
  aptId: string;
  date: string;
  dateLabel: string;
  amount: number;
  method: PaymentMethod;
  status: TransactionStatus;
  ref: string;
};

export type ChartPoint = { label: string; value: number };

export type PendingPayment = {
  patientName: string;
  appointmentId?: string;
  aptId: string;
  visitLabel: string;
  amount: number;
};

export const EARNINGS_KPI = {
  totalEarnings: "$18,420",
  totalDelta: "+12.4%",
  monthEarnings: "$4,680",
  monthVisits: "39 clinic visits",
  weekEarnings: "$1,140",
  weekVisits: "9 clinic visits",
  pendingAmount: "$360",
  pendingCount: "3 awaiting",
};

export const PAYMENT_BREAKDOWN = [
  {
    label: "UPI Payments",
    amount: "$2,580.00",
    width: 55,
    barClass: "bg-secondary-mint",
    meta: "21 transactions · Paid",
  },
  {
    label: "Cash Payments",
    amount: "$1,320.00",
    width: 28,
    barClass: "bg-primary",
    meta: "11 transactions · Paid",
  },
  {
    label: "Card / POS",
    amount: "$780.00",
    width: 17,
    barClass: "bg-dark-teal",
    meta: "7 transactions · Paid",
  },
] as const;

export const MONTH_SETTLED_TOTAL = "$4,680.00";

export const PENDING_PAYMENTS: PendingPayment[] = [
  {
    patientName: "Priya Nair",
    aptId: "APT-8844",
    visitLabel: "Clinic Visit · Dec 18, 2026",
    amount: 150,
  },
  {
    patientName: "Robert Lin",
    aptId: "APT-8848",
    visitLabel: "Clinic Visit · Dec 19, 2026",
    amount: 95,
  },
  {
    patientName: "Sophia Alverez",
    aptId: "APT-8839",
    visitLabel: "Clinic Visit · Dec 17, 2026",
    amount: 115,
  },
];

export const REVENUE_CHART_DATA: Record<ChartGranularity, ChartPoint[]> = {
  daily: [
    { label: "Dec 12", value: 540 },
    { label: "Dec 13", value: 420 },
    { label: "Dec 14", value: 680 },
    { label: "Dec 15", value: 840 },
    { label: "Dec 16", value: 620 },
    { label: "Dec 17", value: 760 },
    { label: "Dec 18", value: 920 },
  ],
  weekly: [
    { label: "Wk 1", value: 1120 },
    { label: "Wk 2", value: 1380 },
    { label: "Wk 3", value: 1040 },
    { label: "Wk 4", value: 1140 },
  ],
  monthly: [
    { label: "Jul", value: 3820 },
    { label: "Aug", value: 4100 },
    { label: "Sep", value: 3950 },
    { label: "Oct", value: 4290 },
    { label: "Nov", value: 4480 },
    { label: "Dec", value: 4680 },
  ],
};

export const EARNINGS_TRANSACTIONS: EarningsTransaction[] = [
  {
    id: "TXN-90241",
    patientId: "PT-2190",
    patientName: "Claire Bennett",
    aptId: "APT-8855",
    date: "2026-12-16",
    dateLabel: "Dec 16, 2026",
    amount: 120,
    method: "UPI",
    status: "Paid",
    ref: "UPI-44819204",
  },
  {
    id: "TXN-90238",
    patientId: "PT-2041",
    patientName: "Marcus Vance",
    aptId: "APT-8842",
    date: "2026-12-15",
    dateLabel: "Dec 15, 2026",
    amount: 120,
    method: "Card",
    status: "Paid",
    ref: "POS-991024",
  },
  {
    id: "TXN-90231",
    patientId: "PT-1984",
    patientName: "Elena Rostova",
    aptId: "APT-8810",
    date: "2026-12-12",
    dateLabel: "Dec 12, 2026",
    amount: 150,
    method: "UPI",
    status: "Paid",
    ref: "UPI-44810021",
  },
  {
    id: "TXN-90224",
    patientId: "PT-2103",
    patientName: "David Chen",
    aptId: "APT-8701",
    date: "2026-12-03",
    dateLabel: "Dec 03, 2026",
    amount: 120,
    method: "Cash",
    status: "Paid",
    ref: "CSH-00291",
  },
  {
    id: "TXN-90219",
    patientId: "PT-1984",
    patientName: "Priya Nair",
    aptId: "APT-8844",
    date: "2026-12-18",
    dateLabel: "Dec 18, 2026",
    amount: 150,
    method: "UPI",
    status: "Pending",
    ref: "Awaiting confirmation",
  },
  {
    id: "TXN-90210",
    patientId: "PT-1620",
    patientName: "Robert Thorne",
    aptId: "APT-8320",
    date: "2026-11-28",
    dateLabel: "Nov 28, 2026",
    amount: 140,
    method: "Card",
    status: "Failed",
    ref: "DECLINED-05",
  },
];

export type TransactionSortKey = "date" | "amount";
export type SortDirection = "asc" | "desc";

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** @deprecated Use formatInr — clinic earnings are in INR */
export function formatUsd(amount: number): string {
  return formatInr(amount);
}

export function filterTransactions(
  items: EarningsTransaction[],
  options: {
    searchTerm: string;
    status: "all" | TransactionStatus;
    method: "all" | PaymentMethod;
    sortKey: TransactionSortKey;
    sortDir: SortDirection;
  },
): EarningsTransaction[] {
  const q = options.searchTerm.trim().toLowerCase();

  let list = items.filter((tx) => {
    if (
      q &&
      !tx.patientName.toLowerCase().includes(q) &&
      !tx.id.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (options.status !== "all" && tx.status !== options.status) return false;
    if (options.method !== "all" && tx.method !== options.method) return false;
    return true;
  });

  list = [...list].sort((a, b) => {
    const cmp =
      options.sortKey === "amount"
        ? a.amount - b.amount
        : a.date.localeCompare(b.date);
    return options.sortDir === "asc" ? cmp : -cmp;
  });

  return list;
}

export function transactionsToCsv(items: EarningsTransaction[]): string {
  const header =
    "Transaction ID,Patient,Patient ID,Appointment,Date,Amount,Method,Status,Reference";
  const rows = items.map(
    (tx) =>
      `${tx.id},${tx.patientName},${tx.patientId},${tx.aptId},${tx.dateLabel},${tx.amount},${tx.method},${tx.status},${tx.ref}`,
  );
  return [header, ...rows].join("\n");
}