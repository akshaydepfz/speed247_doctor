import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorNotificationsUrl } from "./doctor-api-endpoints";

export type DoctorNotificationApi = {
  id: string;
  group: string;
  category: string;
  eventType: string;
  title: string;
  summary: string;
  message: string;
  timeAgo: string;
  createdAt: string;
  occurredAt: string;
  unread: boolean;
  patientName?: string;
  patientKey?: string;
  patientDisplayId?: string;
  appointmentId?: string;
  bookingId?: string;
  clinicLocation: string;
  actionLabel: string;
};

export type DoctorNotificationsListApi = {
  notifications: DoctorNotificationApi[];
  unreadCount: number;
};

export type DoctorNotificationsResult<T> =
  | { kind: "success"; data: T }
  | {
      kind: "error";
      code:
        | "not_configured"
        | "request_failed"
        | "forbidden"
        | "not_found"
        | "server_rejected";
      message: string;
    };

function notificationsBase(): string | undefined {
  return getDoctorNotificationsUrl();
}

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

export async function fetchDoctorNotifications(): Promise<
  DoctorNotificationsResult<DoctorNotificationsListApi>
> {
  const url = notificationsBase();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Notifications API is not configured.",
    };
  }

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
    const envelope = (await response.json()) as {
      data?: DoctorNotificationsListApi;
    };
    const data = envelope?.data;
    if (!data?.notifications) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Notifications response was missing expected fields.",
      };
    }
    return {
      kind: "success",
      data: {
        notifications: data.notifications,
        unreadCount: data.unreadCount ?? 0,
      },
    };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load notifications.",
    };
  }
}

export async function markDoctorNotificationsRead(options: {
  ids?: string[];
  all?: boolean;
}): Promise<DoctorNotificationsResult<{ success: boolean }>> {
  const base = notificationsBase();
  if (!base) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Notifications API is not configured.",
    };
  }

  try {
    const response = await authenticatedApiFetch(`${base}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ids: options.ids ?? [],
        all: Boolean(options.all),
      }),
    });
    if (!response.ok) {
      return {
        kind: "error",
        code: "server_rejected",
        message: await readErrorMessage(response),
      };
    }
    return { kind: "success", data: { success: true } };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not update notifications.",
    };
  }
}

export async function dismissDoctorNotification(
  notificationId: string,
): Promise<DoctorNotificationsResult<{ success: boolean }>> {
  const base = notificationsBase();
  if (!base) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Notifications API is not configured.",
    };
  }

  try {
    const response = await authenticatedApiFetch(
      `${base.replace(/\/$/, "")}/${encodeURIComponent(notificationId)}`,
      { method: "DELETE" },
    );
    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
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
    return { kind: "success", data: { success: true } };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not delete notification.",
    };
  }
}