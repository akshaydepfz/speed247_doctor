"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "../brand-logo";
import { PhoneAuthForm } from "../auth/phone-auth-form";

function buildVerifyHref(searchParams: URLSearchParams): string {
  const next = searchParams.get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return `/login/verify?next=${encodeURIComponent(next)}`;
  }
  return "/login/verify";
}

export function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <div className="relative flex min-h-screen flex-col bg-speed-white">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_80%_70%_at_50%_-30%,#d4e8f5_0%,transparent_72%)]"
        aria-hidden
      />

      <main className="app-main-narrow relative">
        <header className="animate-fade-in-up flex items-start justify-between gap-3">
          <BrandLogo />
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1e3a5f]">
            Doctor Portal
          </span>
        </header>

        <div className="animate-fade-in-up animation-delay-100 mt-10 flex flex-1 flex-col sm:mt-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
            Speed 24/7 Doctor
          </p>
          <h1 className="mt-2 text-[1.65rem] font-semibold leading-tight tracking-tight text-speed-text sm:text-[1.85rem] md:text-[2rem]">
            Welcome back, Doctor
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-speed-text-secondary">
            Sign in securely using your registered mobile number.
          </p>

          <PhoneAuthForm
            authFlow="login"
            idPrefix="login"
            submitLabel="Continue"
            onOtpSent={() => router.push(buildVerifyHref(searchParams))}
          />

          <p className="mt-6 text-center text-sm text-speed-text-secondary">
            New to Speed 24/7?{" "}
            <Link
              href="/register"
              className="font-medium text-speed-primary underline-offset-4 hover:underline"
            >
              Register as a doctor
            </Link>
          </p>

          <p className="mt-4 text-center text-xs leading-relaxed text-speed-text-secondary">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="text-speed-primary hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-speed-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>

          <Link
            href="/welcome"
            className="mt-10 inline-flex items-center justify-center gap-2 text-sm font-medium text-speed-text-secondary transition-colors hover:text-speed-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 rounded-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to welcome
          </Link>
        </div>
      </main>
    </div>
  );
}