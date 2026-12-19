"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { BrandLogo } from "../brand-logo";
import { readApplicationSubmission } from "@/lib/onboarding/onboarding-persistence";
import { RegistrationStatusPanel } from "./registration-status-panel";

export function RegistrationConfirmationScreen() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const submission = hydrated ? readApplicationSubmission() : null;

  return (
    <div className="min-h-screen bg-speed-white">
      <header className="border-b border-speed-border px-4 py-4 sm:px-6">
        <BrandLogo />
      </header>
      <main className="app-main-narrow">
        <div className="mt-10 rounded-2xl border border-speed-border bg-speed-bg/40 p-8 text-center shadow-sm">
          <CheckCircle2
            className="mx-auto h-12 w-12 text-speed-primary"
            aria-hidden
          />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-speed-text">
            Application submitted
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-speed-text-secondary">
            Thank you for completing your Speed 24/7 doctor registration. Our
            verification team will review your credentials. You will not be
            auto-approved; status updates appear below when the backend is
            connected.
          </p>
        </div>

        <div className="mt-8">
          <RegistrationStatusPanel
            initialStatus={submission?.status ?? "submitted"}
            initialMessage={submission?.backendStatusMessage}
          />
        </div>

        <ConfirmationLinks />
      </main>
    </div>
  );
}

function ConfirmationLinks() {
  return (
    <div className="mt-10 flex flex-col gap-3 text-center text-sm">
      <Link
        href="/onboarding/status"
        className="font-medium text-speed-primary underline-offset-4 hover:underline"
      >
        View registration status
      </Link>
      <Link
        href="/welcome"
        className="text-speed-text-secondary hover:text-speed-text"
      >
        Return to welcome screen
      </Link>
    </div>
  );
}