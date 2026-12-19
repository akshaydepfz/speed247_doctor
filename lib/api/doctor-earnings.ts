import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorEarningsUrl } from "./doctor-api-endpoints";

export type DoctorEarningsKpiApi = {
  totalEarningsInr: number;
  totalTrendPercent: number;
  monthEarningsInr: number;
  monthVisits: number;
  weekEarningsInr: number;
  weekVisits: number;
  pendingAmountInr: number;
  pendingCount: number;
};

export type DoctorEarningsChartPointApi = {
  label: string;
  value: number;
};

export type DoctorEarningsMethodBreakdownApi = {
  label: string;
  amountInr: number;
  count: number;
  method: string;
};

export type DoctorEarningsPendingApi = {
  patientName: string;
  appointmentId: string;
  bookingId: string;
  visitLabel: string;
  amountInr: number;
};

export type DoctorEarningsTransactionApi = {
  id: string;
  appointmentId: string;
  bookingId: string;
  patientKey: string;
  patientDisplayId: string;
  patientName: string;
  date: string;
  paymentStatus: string;
  method: string;
  amountInr: number;
  reference: string;
};

export type DoctorEarningsApi = {
  period: string;
  kpi: DoctorEarningsKpiApi;
  chart: Record<string, DoctorEarningsChartPointApi[]>;
  paymentBreakdown: DoctorEarningsMethodBreakdownApi[];
  monthSettledInr: number;
  pending: DoctorEarningsPendingApi[];
  transactions: DoctorEarningsTransactionApi[];
};

export type DoctorEarningsResult =
  | { kind: "success"; data: DoctorEarningsApi }
  | {
      kind: "error";
      code:
        | "not_configured"
        | "request_failed"
        | "forbidden"
        | "server_rejected";
      message: string;
    };

export type DoctorEarningsQuery = {
  period?: string;
  startDate?: string;
  endDate?: string;
};

async function readErrorMessage(response: Response): Promise<string> {
  const statusHint = ` (HTTP ${response.status})`;
  try {
    const body = (await response.json()) as {
      message?: string;
      error?: { message?: string };
    };
    if (body.error?.message) return body.error.message + statusHint;
    if (body.message) return body.message + statusHint;
  } catch {
    /* default */
  }
  return `Request failed${statusHint}.`;
}

function parseEnvelope(body: unknown): DoctorEarningsApi | null {
  const envelope = body as { data?: DoctorEarningsApi };
  if (!envelope?.data?.kpi) return null;
  const data = envelope.data;
  return {
    ...data,
    chart: data.chart ?? {},
    paymentBreakdown: data.paymentBreakdown ?? [],
    pending: data.pending ?? [],
    transactions: data.transactions ?? [],
  };
}

export async function fetchDoctorEarnings(
  query: DoctorEarningsQuery = {},
): Promise<DoctorEarningsResult> {
  const base = getDoctorEarningsUrl();
  if (!base) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Earnings API is not configured.",
    };
  }

  const params = new URLSearchParams();
  if (query.period?.trim()) params.set("period", query.period.trim());
  if (query.startDate?.trim()) params.set("startDate", query.startDate.trim());
  if (query.endDate?.trim()) params.set("endDate", query.endDate.trim());
  const qs = params.toString();
  const url = qs ? `${base}?${qs}` : base;

  try {
    const response = await authenticatedApiFetch(url, { method: "GET" });
    if (response.status === 403) {
      return {
        kind: "error",
        code: "forbidden",
        message: await readErrorMessage(response),
      };
    }
    if (!response.ok) {
      return {
        kind: "error",
        code: "server_rejected",
        message: await readErrorMessage(response),
      };
    }
    const parsed = parseEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Earnings response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load earnings.",
    };
  }
}