"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { BrandLogo } from "../brand-logo";
import { logoutDoctor } from "@/lib/auth/complete-doctor-login";

type OnboardingHeaderProps = {
  saveStatus: "idle" | "saving" | "saved" | "error";
  lastSavedLabel?: string | null;
};

export function OnboardingHeader({
  saveStatus,
  lastSavedLabel,
}: OnboardingHeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    await logoutDoctor();
    router.push("/login");
  }

  return (
    <header className="border-b border-speed-border bg-speed-white sm:sticky sm:top-0 sm:z-20">
      <div className="app-onboarding-header">
        <div className="flex min-w-0 items-start gap-3 sm:gap-6">
          <BrandLogo />
          <span className="hidden pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-speed-text-secondary md:inline">
            Doctor Portal
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4 md:gap-6">
          <p
            className="min-w-0 flex-1 text-xs leading-snug text-speed-text-secondary sm:flex-none"
            aria-live="polite"
            role="status"
          >
            {saveStatus === "saving" ? (
              "Saving progress…"
            ) : saveStatus === "saved" ? (
              <>
                Progress saved
                {lastSavedLabel ? (
                  <span className="hidden sm:inline"> · {lastSavedLabel}</span>
                ) : null}
              </>
            ) : saveStatus === "error" ? (
              "Could not save progress locally"
            ) : lastSavedLabel ? (
              <>
                <span className="sm:hidden">Saved · {lastSavedLabel}</span>
                <span className="hidden sm:inline">
                  Last saved · {lastSavedLabel}
                </span>
              </>
            ) : (
              <>
                <span className="sm:hidden">Saves on this device</span>
                <span className="hidden sm:inline">
                  Progress saves locally on this device
                </span>
              </>
            )}
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-speed-border bg-speed-white px-3 py-2 text-sm font-medium text-speed-text-secondary transition-colors hover:border-speed-primary/25 hover:text-speed-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}