"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  formControlShellClassName,
  formErrorClassName,
  formInputClassName,
  formLabelClassName,
} from "../form/input-styles";
import {
  SUPPORTED_COUNTRY_CODES,
  sanitizeNationalDigits,
  toE164,
} from "@/lib/phone/e164";
import {
  saveLoginPendingSession,
  type PhoneAuthFlow,
} from "@/lib/auth/login-flow-session";
import { sendLoginOtp } from "@/lib/firebase/phone-auth";
import { isFirebaseConfigured } from "@/lib/firebase";

type PhoneAuthFormProps = {
  authFlow: PhoneAuthFlow;
  onOtpSent: () => void;
  submitLabel?: string;
  idPrefix?: string;
};

export function PhoneAuthForm({
  authFlow,
  onOtpSent,
  submitLabel = "Continue",
  idPrefix = "phone-auth",
}: PhoneAuthFormProps) {
  const [countryDial, setCountryDial] = useState("+91");
  const [nationalDigits, setNationalDigits] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const selectedCountry =
    SUPPORTED_COUNTRY_CODES.find((c) => c.dial === countryDial) ??
    SUPPORTED_COUNTRY_CODES[0]!;

  async function handleContinue(event: React.FormEvent) {
    event.preventDefault();
    setFieldError(null);
    setSubmitError(null);

    if (!isFirebaseConfigured()) {
      setSubmitError(
        "Firebase is not configured. Add your Firebase Web App keys to .env.local.",
      );
      return;
    }

    const normalized = toE164(countryDial, nationalDigits);
    if (!normalized.ok) {
      setFieldError(normalized.message);
      return;
    }

    setIsSending(true);
    const otpResult = await sendLoginOtp(normalized.e164);
    setIsSending(false);

    if (otpResult.kind === "error") {
      setSubmitError(otpResult.message);
      return;
    }

    saveLoginPendingSession({
      mobileE164: normalized.e164,
      countryDial,
      nationalDigits: sanitizeNationalDigits(nationalDigits),
      authFlow,
    });

    onOtpSent();
  }

  const hasError = Boolean(fieldError);

  return (
    <form className="mt-8 space-y-6" onSubmit={handleContinue} noValidate>
      <div>
        <label htmlFor={`${idPrefix}-country`} className={formLabelClassName()}>
          Country code
        </label>
        <select
          id={`${idPrefix}-country`}
          value={countryDial}
          onChange={(event) => {
            setCountryDial(event.target.value);
            setFieldError(null);
          }}
          disabled={isSending}
          className="h-12 w-full rounded-[10px] border border-speed-border bg-speed-white px-3.5 text-sm font-medium text-speed-text shadow-sm transition-colors hover:border-speed-text-secondary/25 focus:border-speed-primary focus:outline-none focus:ring-[3px] focus:ring-speed-primary/12 disabled:opacity-60"
        >
          {SUPPORTED_COUNTRY_CODES.map((country) => (
            <option key={country.iso} value={country.dial}>
              {country.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-mobile`} className={formLabelClassName()}>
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
        <div className={formControlShellClassName(hasError)}>
          <span
            className="flex h-12 shrink-0 items-center border-r border-speed-border bg-speed-bg/80 px-3.5 text-sm font-semibold tabular-nums text-speed-text"
            aria-hidden
          >
            {countryDial}
          </span>
          <input
            id={`${idPrefix}-mobile`}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            disabled={isSending}
            aria-invalid={hasError}
            aria-describedby={fieldError ? `${idPrefix}-mobile-error` : undefined}
            maxLength={selectedCountry.nationalMaxLength}
            value={nationalDigits}
            onChange={(event) => {
              setNationalDigits(
                sanitizeNationalDigits(event.target.value).slice(
                  0,
                  selectedCountry.nationalMaxLength,
                ),
              );
              setFieldError(null);
              setSubmitError(null);
            }}
            placeholder="10-digit mobile number"
            className={formInputClassName()}
          />
        </div>
        {fieldError ? (
          <p
            id={`${idPrefix}-mobile-error`}
            role="alert"
            className={formErrorClassName()}
          >
            {fieldError}
          </p>
        ) : null}
      </div>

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
          submitLabel
        )}
      </button>
    </form>
  );
}