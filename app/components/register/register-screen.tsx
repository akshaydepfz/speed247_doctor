"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import { BrandLogo } from "../brand-logo";
import { TextField } from "../form/text-field";
import {
  formErrorClassName,
  formLabelClassName,
} from "../form/input-styles";
import {
  SUPPORTED_COUNTRY_CODES,
  sanitizeNationalDigits,
  toE164,
} from "@/lib/phone/e164";
import { saveLoginPendingSession } from "@/lib/auth/login-flow-session";
import { sendLoginOtp } from "@/lib/firebase/phone-auth";
import { isFirebaseConfigured } from "@/lib/firebase";
import { saveRegistrationSession } from "@/lib/registration/registration-session";
import {
  registerEntrySchema,
  type RegisterEntryFormValues,
} from "@/lib/validation/register-entry-schema";

const DEFAULT_COUNTRY = "+91";

export function RegisterScreen() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterEntryFormValues>({
    resolver: zodResolver(registerEntrySchema),
    defaultValues: {
      fullName: "",
      email: "",
      nationalDigits: "",
      acceptTerms: false,
    },
    mode: "onTouched",
  });

  async function onSubmit(values: RegisterEntryFormValues) {
    setSubmitError(null);

    if (!isFirebaseConfigured()) {
      setSubmitError(
        "Firebase is not configured. Add your Firebase Web App keys to .env.local.",
      );
      return;
    }

    const normalized = toE164(DEFAULT_COUNTRY, values.nationalDigits);
    if (!normalized.ok) {
      setSubmitError(normalized.message);
      return;
    }

    setIsSending(true);
    const otpResult = await sendLoginOtp(normalized.e164);
    setIsSending(false);

    if (otpResult.kind === "error") {
      setSubmitError(otpResult.message);
      return;
    }

    saveRegistrationSession({
      mobileE164: normalized.e164,
      mobileNational: sanitizeNationalDigits(values.nationalDigits),
      fullName: values.fullName.trim(),
      email: values.email.trim().toLowerCase(),
    });

    saveLoginPendingSession({
      mobileE164: normalized.e164,
      countryDial: DEFAULT_COUNTRY,
      nationalDigits: sanitizeNationalDigits(values.nationalDigits),
      authFlow: "register",
    });

    router.push("/register/verify");
  }

  const indiaMax =
    SUPPORTED_COUNTRY_CODES.find((c) => c.dial === DEFAULT_COUNTRY)
      ?.nationalMaxLength ?? 10;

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
            Register as a doctor
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-speed-text-secondary">
            Enter your professional details and mobile number. We will send a
            one-time code to verify your phone, then guide you through
            registration.
          </p>

          <form
            className="mt-8 space-y-5"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <TextField
              id="register-full-name"
              label="Full legal name"
              required
              autoComplete="name"
              disabled={isSending}
              error={errors.fullName?.message}
              {...register("fullName")}
            />

            <TextField
              id="register-email"
              label="Professional email"
              type="email"
              required
              autoComplete="email"
              disabled={isSending}
              error={errors.email?.message}
              {...register("email")}
            />

            <div>
              <label
                htmlFor="register-mobile"
                className={formLabelClassName()}
              >
                <span className="inline-flex items-center gap-1">
                  Mobile number
                  <span
                    className="text-[11px] font-normal text-speed-text-secondary"
                    aria-hidden
                  >
                    (required)
                  </span>
                </span>
              </label>
              <div className="mt-1.5 flex">
                <span
                  className="flex h-12 shrink-0 items-center rounded-l-[10px] border border-r-0 border-speed-border bg-speed-bg/80 px-3.5 text-sm font-semibold tabular-nums text-speed-text"
                  aria-hidden
                >
                  {DEFAULT_COUNTRY}
                </span>
                <input
                  id="register-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  disabled={isSending}
                  maxLength={indiaMax}
                  aria-invalid={Boolean(errors.nationalDigits)}
                  className="h-12 min-w-0 flex-1 rounded-r-[10px] border border-speed-border bg-speed-white px-3.5 text-sm text-speed-text shadow-sm focus:border-speed-primary focus:outline-none focus:ring-[3px] focus:ring-speed-primary/12 disabled:opacity-60"
                  {...register("nationalDigits", {
                    onChange: (event) => {
                      event.target.value = sanitizeNationalDigits(
                        event.target.value,
                      ).slice(0, indiaMax);
                    },
                  })}
                  placeholder="10-digit mobile number"
                />
              </div>
              {errors.nationalDigits?.message ? (
                <p role="alert" className={formErrorClassName()}>
                  {errors.nationalDigits.message}
                </p>
              ) : null}
            </div>

            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-speed-text-secondary">
              <input
                type="checkbox"
                disabled={isSending}
                className="mt-0.5 h-4 w-4 rounded border-speed-border text-speed-primary focus:ring-speed-primary"
                {...register("acceptTerms")}
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="text-speed-primary hover:underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="text-speed-primary hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errors.acceptTerms?.message ? (
              <p role="alert" className={formErrorClassName()}>
                {errors.acceptTerms.message}
              </p>
            ) : null}

            {submitError ? (
              <p role="alert" className={formErrorClassName()}>
                {submitError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSending}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-speed-primary-deep px-5 text-[15px] font-medium text-speed-white shadow-sm transition-all duration-200 hover:bg-speed-primary hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Sending verification code…
                </>
              ) : (
                "Send verification code"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-speed-text-secondary">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-medium text-speed-primary underline-offset-4 hover:underline"
            >
              Sign in to your account
            </Link>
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