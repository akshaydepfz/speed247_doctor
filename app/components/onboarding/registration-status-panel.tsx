"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import { promoteActiveDoctorSession } from "@/lib/auth/promote-active-doctor-session";
import { fetchDoctorRegistrationStatus } from "@/lib/api/doctor-registration-status";
import {
  readApplicationSubmission,
  updateApplicationStatusFromServer,
  type RegistrationLifecycleStatus,
} from "@/lib/onboarding/onboarding-persistence";

const STATUS_COPY: Record<
  RegistrationLifecycleStatus,
  { title: string; body: string; tone: "neutral" | "success" | "warning" }
> = {
  draft: {
    title: "Draft",
    body: "Your registration is saved locally. Complete all steps and submit when ready.",
    tone: "neutral",
  },
  submitted: {
    title: "Submitted",
    body: "Your application was sent for processing. Verification has not started yet.",
    tone: "neutral",
  },
  pending_verification: {
    title: "Pending verification",
    body: "Our team is reviewing your medical registration and documents.",
    tone: "warning",
  },
  approved: {
    title: "Approved",
    body: "Your doctor account is approved. You can sign in to access the dashboard.",
    tone: "success",
  },
  rejected: {
    title: "Rejected",
    body: "Your application was not approved. Contact support or update your details and resubmit if allowed.",
    tone: "warning",
  },
};

type RegistrationStatusPanelProps = {
  initialStatus?: RegistrationLifecycleStatus;
  initialMessage?: string | null;
};

export function RegistrationStatusPanel({
  initialStatus = "draft",
  initialMessage,
}: RegistrationStatusPanelProps) {
  const router = useRouter();
  const { refreshProfileCache } = useDoctorAuth();
  const [status, setStatus] = useState<RegistrationLifecycleStatus>(initialStatus);
  const [message, setMessage] = useState<string | null>(initialMessage ?? null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [backendConfigured, setBackendConfigured] = useState(true);
  const [openingDashboard, setOpeningDashboard] = useState(false);

  useEffect(() => {
    const local = readApplicationSubmission();
    if (local?.status) setStatus(local.status);
    if (local?.backendStatusMessage) setMessage(local.backendStatusMessage);
  }, []);

  async function syncStatus() {
    setIsSyncing(true);
    setSyncError(null);
    const result = await fetchDoctorRegistrationStatus();
    setIsSyncing(false);

    if (result.kind === "error") {
      setBackendConfigured(result.code !== "not_configured");
      setSyncError(result.message);
      return;
    }

    setStatus(result.status);
    setMessage(result.message ?? null);
    updateApplicationStatusFromServer(result.status, result.message);

    if (result.status === "approved") {
      const promoted = await promoteActiveDoctorSession();
      if (promoted.kind === "active") {
        refreshProfileCache();
        router.replace("/");
      }
    }
  }

  async function openDashboard() {
    setOpeningDashboard(true);
    setSyncError(null);
    const promoted = await promoteActiveDoctorSession();
    setOpeningDashboard(false);
    if (promoted.kind === "active") {
      refreshProfileCache();
      router.replace("/");
      return;
    }
    if (promoted.kind === "error") {
      setSyncError(promoted.message);
      return;
    }
    setSyncError(
      "Your portal access is not active yet. An admin must set account_status to active, then sign in again.",
    );
  }

  const copy = STATUS_COPY[status];
  const toneClass =
    copy.tone === "success"
      ? "border-speed-primary/30 bg-speed-mint/40"
      : copy.tone === "warning"
        ? "border-amber-200 bg-amber-50/80"
        : "border-speed-border bg-speed-white";

  return (
    <section
      className={`rounded-[10px] border p-5 sm:p-6 ${toneClass}`}
      aria-live="polite"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1e3a5f]">
            Registration status
          </p>
          <h2 className="mt-1 text-lg font-semibold text-speed-text">
            {copy.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-speed-text-secondary">
            {message || copy.body}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void syncStatus()}
          disabled={isSyncing}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-speed-border bg-speed-white px-3 text-xs font-medium text-speed-text"
        >
          {isSyncing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          )}
          Refresh
        </button>
      </div>

      {!backendConfigured ? (
        <p className="mt-4 text-xs text-speed-text-secondary">
          Live status sync requires{" "}
          <code className="rounded bg-speed-bg px-1">
            GET /api/v1/doctor/registration/status
          </code>{" "}
          on the Go backend (or NEXT_PUBLIC_DOCTOR_REGISTRATION_STATUS_URL).
          Until then, status reflects your local submission record only.
        </p>
      ) : null}

      {syncError ? (
        <p role="alert" className="mt-3 text-xs text-speed-primary-deep">
          {syncError}
        </p>
      ) : null}

      {status === "approved" ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void openDashboard()}
            disabled={openingDashboard}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-speed-primary-deep px-4 text-sm font-medium text-speed-white"
          >
            {openingDashboard ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : null}
            Go to dashboard
          </button>
          <Link
            href="/login?next=/"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text"
          >
            Sign in again
          </Link>
        </div>
      ) : null}
    </section>
  );
}