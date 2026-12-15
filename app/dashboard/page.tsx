"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Stethoscope } from "lucide-react";
import { BrandLogo } from "../components/brand-logo";
import { useDoctorAuth } from "../components/auth/doctor-auth-provider";

export default function DoctorDashboardPage() {
  const router = useRouter();
  const { profileCache, firebaseUser, isAuthReady, logout } = useDoctorAuth();

  const displayName =
    profileCache?.doctor?.fullName ??
    firebaseUser?.displayName ??
    "Doctor";

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  if (!isAuthReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-speed-bg">
        <p className="text-sm text-speed-text-secondary">Loading workspace…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-speed-bg">
      <header className="border-b border-speed-border bg-speed-white">
        <div className="app-main-wide flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 py-2 text-sm font-medium text-speed-text transition-colors hover:border-speed-primary/30 hover:text-speed-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </button>
        </div>
      </header>

      <main className="app-main-wide">
        <section className="mt-6 rounded-2xl border border-speed-border bg-speed-white p-8 shadow-sm sm:p-10">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-speed-mint text-speed-primary-deep">
              <Stethoscope className="h-6 w-6" aria-hidden />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
                Doctor dashboard
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-speed-text sm:text-3xl">
                Welcome, {displayName}
              </h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-speed-text-secondary">
                You are signed in with a verified Speed247 doctor account. Manage
                appointments, patient connections, and practice tools from here as
                features roll out.
              </p>
              {profileCache?.doctor?.phoneNumber ? (
                <p className="mt-4 text-sm text-speed-text-secondary">
                  Signed in as{" "}
                  <span className="font-medium tabular-nums text-speed-text">
                    {profileCache.doctor.phoneNumber}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-speed-text-secondary">
          Need to update your profile?{" "}
          <Link
            href="/onboarding/personal-details"
            className="font-medium text-speed-primary underline-offset-4 hover:underline"
          >
            Continue onboarding
          </Link>
        </p>
      </main>
    </div>
  );
}