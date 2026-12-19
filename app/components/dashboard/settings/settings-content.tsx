"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import { fetchDoctorProfile } from "@/lib/api/doctor-profile";
import { mapDoctorProfileApiToUi } from "@/lib/dashboard/doctor-profile-mapper";

type AccountView = {
  accountId: string;
  fullName: string;
  email: string;
  phone: string;
  accountStatus: string;
  registrationStatus: string;
  specialization: string;
  clinicName: string;
  designation: string;
  lastUpdated: string;
};

function formatStatusLabel(raw: string): string {
  return raw
    .trim()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function emptyAccount(): AccountView {
  return {
    accountId: "—",
    fullName: "—",
    email: "—",
    phone: "—",
    accountStatus: "—",
    registrationStatus: "—",
    specialization: "—",
    clinicName: "—",
    designation: "—",
    lastUpdated: "—",
  };
}

type ConfirmAction = {
  title: string;
  description: string;
  toast: string;
  onConfirm: () => void | Promise<void>;
};

export function SettingsContent() {
  const router = useRouter();
  const { logout, profileCache, firebaseUser } = useDoctorAuth();
  const [account, setAccount] = useState<AccountView>(emptyAccount);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);

  const applyFromCache = useCallback(() => {
    const cached = profileCache?.doctor;
    if (!cached) return;
    setAccount((current) => ({
      ...current,
      accountId: cached.id || current.accountId,
      fullName: cached.fullName || current.fullName,
      phone: cached.phoneNumber || current.phone,
      accountStatus: formatStatusLabel(cached.accountStatus),
    }));
  }, [profileCache]);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    applyFromCache();

    const result = await fetchDoctorProfile();
    if (result.kind === "success") {
      const mapped = mapDoctorProfileApiToUi(result.data);
      const data = result.data;
      setAccount({
        accountId: profileCache?.doctor?.id ?? "—",
        fullName: data.fullName?.trim() || "—",
        email:
          data.professionalEmail?.trim() ||
          firebaseUser?.email?.trim() ||
          "—",
        phone: data.phoneNumber?.trim() || profileCache?.doctor?.phoneNumber || "—",
        accountStatus: formatStatusLabel(data.accountStatus),
        registrationStatus: formatStatusLabel(data.registrationStatus),
        specialization: data.primarySpecialization?.trim() || "—",
        clinicName: data.hospitalClinicName?.trim() || "—",
        designation: data.currentDesignation?.trim() || "—",
        lastUpdated: mapped.meta.lastUpdated,
      });
      setLoading(false);
      return;
    }

    if (result.code === "not_configured") {
      applyFromCache();
      if (firebaseUser?.email) {
        setAccount((current) => ({ ...current, email: firebaseUser.email ?? current.email }));
      }
      setLoading(false);
      return;
    }

    setLoadError(result.message);
    setLoading(false);
  }, [applyFromCache, firebaseUser?.email, profileCache?.doctor?.id, profileCache?.doctor?.phoneNumber]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleConfirmProceed() {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);
    await action.onConfirm();
    setToast(action.toast);
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <header className="flex flex-col gap-1">
          <h1 className="text-headline-lg font-semibold text-on-surface">
            Settings
          </h1>
          <p className="text-body-md text-on-surface-variant">
            Your registered Speed 24/7 doctor account.
          </p>
        </header>

        {loadError ? (
          <div className="rounded-md border border-outline bg-surface-container p-gutter-md text-body-sm text-on-surface-variant">
            Could not load account details: {loadError}{" "}
            <button
              type="button"
              onClick={() => void loadAccount()}
              className="font-medium text-primary hover:underline"
            >
              Retry
            </button>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
            <div className="flex flex-col gap-gutter-sm border-b border-outline px-gutter-lg py-gutter-md sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-headline-md font-semibold text-on-surface">
                  Account
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Details from your verified doctor registration and profile.
                </p>
              </div>
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 text-label-lg font-medium text-primary hover:text-secondary"
              >
                Edit clinic profile
                <ExternalLink className="h-4 w-4" aria-hidden />
              </Link>
            </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16">
              <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden />
              <p className="text-body-sm text-on-surface-variant">
                Loading account…
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2">
              <AccountField label="Full name" value={account.fullName} />
              <AccountField
                label="Professional email"
                value={account.email}
                verified
              />
              <AccountField
                label="Registered phone"
                value={account.phone}
                verified
                mono
              />
              <AccountField
                label="Doctor account ID"
                value={account.accountId}
                mono
              />
              <AccountField
                label="Account status"
                value={account.accountStatus}
              />
              <AccountField
                label="Registration status"
                value={account.registrationStatus}
              />
              <AccountField
                label="Primary specialization"
                value={account.specialization}
              />
              <AccountField label="Clinic / practice" value={account.clinicName} />
              <AccountField label="Designation" value={account.designation} />
              <AccountField
                label="Profile last updated"
                value={account.lastUpdated}
              />
            </div>
          )}

          <div className="border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
            <p className="text-body-sm text-on-surface-variant">
              Name, phone, and registration credentials are managed during
              onboarding. To update clinic details, fees, or bio, use{" "}
              <Link href="/profile" className="font-medium text-primary hover:underline">
                Profile
              </Link>
              . For email or phone changes, contact{" "}
              <a
                href="mailto:help@speed24/7.com"
                className="font-medium text-primary hover:underline"
              >
                help@speed24/7.com
              </a>
              .
            </p>
          </div>
        </section>

        <section
          aria-label="Account Management"
          className="flex flex-col justify-between gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg sm:flex-row sm:items-center"
        >
          <div className="flex flex-col gap-0.5">
            <h2 className="text-title-md font-semibold text-on-surface">
              Session
            </h2>
            <span className="text-body-sm text-on-surface-variant">
              Sign out of this doctor portal on this device.
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              setConfirmAction({
                title: "Log out?",
                description:
                  "You will be signed out of your current Speed 24/7 doctor session.",
                toast: "Signed out",
                onConfirm: async () => {
                  await logout();
                  router.push("/welcome");
                },
              })
            }
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
          >
            Log out
          </button>
        </section>
      </main>

      {confirmAction ? (
        <ConfirmModal
          title={confirmAction.title}
          description={confirmAction.description}
          onCancel={() => setConfirmAction(null)}
          onConfirm={handleConfirmProceed}
        />
      ) : null}

      {toast ? <SettingsToast message={toast} /> : null}
    </>
  );
}

function AccountField({
  label,
  value,
  verified,
  mono,
}: {
  label: string;
  value: string;
  verified?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-label-lg font-medium text-on-surface">
            {label}
          </span>
          {verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 text-label-sm font-semibold text-on-success-container">
              <CheckCircle2 className="h-3 w-3" aria-hidden />
              Verified
            </span>
          ) : null}
        </div>
      <p
        className={`rounded border border-outline bg-surface-container-low px-3 py-2 text-body-md text-on-surface ${
          mono ? "font-[family-name:var(--font-jetbrains-mono)] text-mono-sm tabular-nums" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function ConfirmModal({
  title,
  description,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
    >
      <div className="flex w-full max-w-md flex-col gap-gutter-md rounded-lg border border-outline bg-surface-container p-gutter-lg shadow-sm">
        <div className="flex items-start gap-gutter-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning-container text-warning">
            <AlertTriangle className="h-4 w-4" aria-hidden />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              id="confirm-modal-title"
              className="text-title-md font-semibold text-on-surface"
            >
              {title}
            </h2>
            <p className="text-body-md text-on-surface-variant">{description}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-primary px-3.5 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingsToast({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="fixed right-5 bottom-5 z-50 rounded-md border border-outline bg-dark-teal px-gutter-md py-3 text-label-lg text-on-primary shadow-sm"
    >
      {message}
    </div>
  );
}