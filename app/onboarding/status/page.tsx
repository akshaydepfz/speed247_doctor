import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { RegistrationStatusPanel } from "@/app/components/onboarding/registration-status-panel";

export const metadata: Metadata = {
  title: "Registration status | Speed 24/7 Doctor Portal",
  description: "Track your Speed 24/7 doctor registration verification status.",
};

export default function OnboardingStatusPage() {
  return (
    <div className="min-h-screen bg-speed-white">
      <header className="border-b border-speed-border px-4 py-4 sm:px-6">
        <BrandLogo />
      </header>
      <main className="app-main-narrow">
        <div className="mt-10 max-w-xl">
          <h1 className="text-2xl font-semibold tracking-tight text-speed-text">
            Registration status
          </h1>
          <p className="mt-2 text-sm text-speed-text-secondary">
            Track verification progress for your doctor account application.
          </p>
        </div>
        <div className="mt-6 max-w-xl">
          <RegistrationStatusPanel />
        </div>
        <div className="mt-8 flex flex-col gap-3 text-sm">
          <Link
            href="/onboarding/personal-details"
            className="font-medium text-speed-primary hover:underline"
          >
            Continue doctor registration
          </Link>
          <Link
            href="/onboarding/review"
            className="text-speed-text-secondary hover:text-speed-text"
          >
            ← Back to application review
          </Link>
        </div>
      </main>
    </div>
  );
}