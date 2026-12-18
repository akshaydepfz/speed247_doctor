"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "../brand-logo";
import { PhoneAuthForm } from "../auth/phone-auth-form";

export function RegisterScreen() {
  const router = useRouter();

  return (
    <div className="relative flex min-h-screen flex-col bg-speed-bg">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_70%_80%_at_50%_-20%,var(--speed-mint)_0%,transparent_70%)]"
        aria-hidden
      />

      <main className="app-main-narrow relative">
        <header className="animate-fade-in-up flex items-start justify-between gap-3">
          <BrandLogo />
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-speed-text-secondary">
            Doctor Portal
          </span>
        </header>

        <div className="animate-fade-in-up animation-delay-100 mt-8 flex flex-1 flex-col pb-8 sm:mt-12 sm:pb-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-speed-primary">
            Account setup
          </p>
          <h1 className="mt-3 text-[1.5rem] font-semibold leading-tight tracking-tight text-speed-text sm:text-[1.75rem] md:text-[2rem]">
            Create your doctor account
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-speed-text-secondary">
            Verify your mobile number with a secure OTP to join Speed 24/7. We
            will guide you through professional registration after verification.
            No password required.
          </p>

          <PhoneAuthForm
            authFlow="register"
            idPrefix="register"
            submitLabel="Send verification code"
            onOtpSent={() => router.push("/register/verify")}
          />

          <p className="mt-6 text-center text-sm text-speed-text-secondary">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-medium text-speed-primary underline-offset-4 hover:underline"
            >
              Sign in to your account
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
            className="mt-10 inline-flex items-center justify-center gap-2 text-sm font-medium text-speed-text-secondary hover:text-speed-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to welcome
          </Link>
        </div>
      </main>
    </div>
  );
}