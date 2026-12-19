"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { BrandLogo } from "../brand-logo";
import { OtpInput } from "../otp/otp-input";
import { formErrorClassName } from "../form/input-styles";
import { maskIndianMobile } from "@/lib/phone/mask-mobile";
import {
  clearLoginPendingSession,
  getPhoneAuthEntryPath,
  readLoginPendingSession,
  type LoginPendingSession,
} from "@/lib/auth/login-flow-session";
import {
  peekConfirmationPhone,
  takeConfirmationResult,
} from "@/lib/auth/firebase-confirmation-store";
import {
  resetPhoneAuthState,
  sendLoginOtp,
  verifyLoginOtp,
} from "@/lib/firebase/phone-auth";
import { completeDoctorLoginAfterOtp } from "@/lib/auth/complete-doctor-login";
import { completeRegistrationAfterOtp } from "@/lib/auth/complete-registration-after-otp";
import { startDoctorRegistrationSession } from "@/lib/auth/start-doctor-registration";
import { useDoctorAuth } from "../auth/doctor-auth-provider";
import {
  isPanelPath,
  normalizePanelPathname,
} from "@/lib/dashboard/panel-routes";

const RESEND_COOLDOWN_SECONDS = 60;

type OtpStatus =
  | { type: "idle" }
  | { type: "otp_error"; message: string }
  | { type: "backend_error"; message: string }
  | { type: "not_registered"; message: string }
  | { type: "forbidden"; message: string }
  | { type: "notice"; message: string }
  | { type: "no_session"; message: string };

function maskPhone(e164: string): string {
  if (e164.startsWith("+91")) {
    return maskIndianMobile(e164);
  }
  const visible = e164.slice(-4);
  return `${e164.slice(0, 4)} •••• ${visible}`;
}

function safeDashboardRedirect(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    const normalized = normalizePanelPathname(next);
    if (isPanelPath(normalized)) {
      return normalized;
    }
  }
  return "/";
}

export function LoginOtpScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshProfileCache, refreshShellIdentity } = useDoctorAuth();
  const [session, setSession] = useState<LoginPendingSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [otp, setOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [status, setStatus] = useState<OtpStatus>({ type: "idle" });
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    setSession(readLoginPendingSession());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const runBackendLogin = useCallback(async () => {
    const loginResult = await completeDoctorLoginAfterOtp();
    refreshProfileCache();
    void refreshShellIdentity();

    switch (loginResult.kind) {
      case "active":
        router.replace(safeDashboardRedirect(searchParams.get("next")));
        return;
      case "registration_required":
        router.replace("/onboarding/status");
        return;
      case "not_registered":
        setStatus({
          type: "not_registered",
          message:
            "Your mobile number is not registered as a doctor yet. Continue below to complete registration with your verified mobile identity.",
        });
        return;
      case "forbidden":
        setStatus({ type: "forbidden", message: loginResult.message });
        return;
      case "unauthorized":
        setStatus({
          type: "backend_error",
          message: loginResult.message,
        });
        return;
      case "session_error":
      case "api_error":
        setStatus({
          type: "backend_error",
          message: loginResult.message,
        });
        return;
      default:
        setStatus({
          type: "backend_error",
          message: "Sign-in could not be completed.",
        });
    }
  }, [refreshProfileCache, refreshShellIdentity, router, searchParams]);

  const handleVerify = useCallback(async () => {
    if (isVerifying) return;

    if (!session) {
      setStatus({
        type: "no_session",
        message: "Enter your mobile number on the previous screen first.",
      });
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setStatus({
        type: "otp_error",
        message: "Enter the complete 6-digit verification code.",
      });
      return;
    }

    if (
      peekConfirmationPhone() &&
      peekConfirmationPhone() !== session.mobileE164
    ) {
      setStatus({
        type: "otp_error",
        message: "Verification session mismatch. Request a new code.",
      });
      return;
    }

    setIsVerifying(true);
    setStatus({ type: "idle" });

    const confirmation = takeConfirmationResult(session.mobileE164);
    const otpResult = await verifyLoginOtp(
      session.mobileE164,
      otp,
      confirmation,
    );

    if (otpResult.kind === "error") {
      setIsVerifying(false);
      setStatus({ type: "otp_error", message: otpResult.message });
      return;
    }

    if (session.authFlow === "register") {
      const registerResult = await completeRegistrationAfterOtp();
      setIsVerifying(false);

      switch (registerResult.kind) {
        case "onboarding":
          refreshProfileCache();
          void refreshShellIdentity();
          router.replace("/onboarding/personal-details");
          return;
        case "already_active":
          refreshProfileCache();
          void refreshShellIdentity();
          router.replace("/");
          return;
        case "forbidden":
          setStatus({ type: "forbidden", message: registerResult.message });
          return;
        case "unauthorized":
        case "api_error":
          setStatus({
            type: "backend_error",
            message: registerResult.message,
          });
          return;
        default:
          setStatus({
            type: "backend_error",
            message: "Registration could not continue.",
          });
          return;
      }
    }

    await runBackendLogin();
    setIsVerifying(false);
  }, [
    isVerifying,
    otp,
    refreshProfileCache,
    refreshShellIdentity,
    router,
    runBackendLogin,
    session,
  ]);

  async function handleResend() {
    if (!session || secondsLeft > 0 || isResending) return;

    setIsResending(true);
    setStatus({ type: "idle" });

    await resetPhoneAuthState();
    const result = await sendLoginOtp(session.mobileE164);

    setIsResending(false);

    if (result.kind === "error") {
      setStatus({ type: "otp_error", message: result.message });
      return;
    }

    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    setOtp("");
    setStatus({
      type: "notice",
      message: "A new verification code was sent to your mobile number.",
    });
  }

  const entryPath = session
    ? getPhoneAuthEntryPath(session.authFlow)
    : "/login";
  const isRegisterFlow = session?.authFlow === "register";

  async function handleChangeNumber() {
    await resetPhoneAuthState();
    const flow = session?.authFlow ?? "login";
    clearLoginPendingSession();
    router.push(getPhoneAuthEntryPath(flow));
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-speed-white">
        <Loader2
          className="h-6 w-6 animate-spin text-speed-primary"
          aria-label="Loading"
        />
      </div>
    );
  }

  const hasSession = Boolean(session);
  const maskedMobile = session
    ? maskPhone(session.mobileE164)
    : "+91 ••••••••••";

  const showOtpError = status.type === "otp_error";
  const showBackendError =
    status.type === "backend_error" ||
    status.type === "forbidden" ||
    status.type === "not_registered" ||
    status.type === "no_session";

  return (
    <div
      className={`relative flex min-h-screen flex-col ${isRegisterFlow ? "bg-speed-bg" : "bg-speed-white"}`}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_80%_70%_at_50%_-30%,#d4e8f5_0%,transparent_72%)]"
        aria-hidden
      />

      <main className="app-main-narrow relative">
        <header className="animate-fade-in-up flex items-start justify-between gap-3">
          <BrandLogo />
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-speed-text-secondary">
            {isRegisterFlow ? "Doctor registration" : "Secure sign-in"}
          </span>
        </header>

        <div className="animate-fade-in-up animation-delay-100 mt-10 flex flex-1 flex-col sm:mt-12">
          <h1 className="text-[1.5rem] font-semibold leading-tight tracking-tight text-speed-text sm:text-[1.75rem]">
            {isRegisterFlow ? "Verify your mobile" : "Enter verification code"}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-speed-text-secondary">
            {isRegisterFlow
              ? "Enter the 6-digit code we sent to start your doctor registration."
              : "We sent a 6-digit code via SMS to your mobile number. Enter it below to continue."}
          </p>

          {!hasSession ? (
            <div className="mt-5 rounded-[10px] border border-speed-border bg-speed-mint/35 px-4 py-3 text-sm leading-relaxed text-speed-text">
              No mobile number in this session.{" "}
              <Link
                href={entryPath}
                className="font-medium text-speed-primary underline-offset-4 hover:underline"
              >
                {isRegisterFlow ? "Return to registration" : "Return to sign in"}
              </Link>
              .
            </div>
          ) : null}

          <div className="mt-6 rounded-[10px] border border-speed-border bg-speed-bg/50 px-4 py-3">
            <p
              className={`text-sm font-medium tabular-nums text-speed-text ${!hasSession ? "opacity-50" : ""}`}
            >
              {maskedMobile}
            </p>
            <button
              type="button"
              onClick={handleChangeNumber}
              className="mt-1.5 text-sm font-medium text-speed-primary underline-offset-4 hover:text-speed-primary-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 rounded-sm"
            >
              Change number
            </button>
          </div>

          <div className="mt-8">
            <OtpInput
              value={otp}
              onChange={(value) => {
                setOtp(value);
                if (status.type === "otp_error") {
                  setStatus({ type: "idle" });
                }
              }}
              onComplete={() => {
                void handleVerify();
              }}
              disabled={isVerifying || !hasSession}
              error={showOtpError}
            />
            {showOtpError ? (
              <p
                role="alert"
                className={`mt-3 text-center ${formErrorClassName()}`}
              >
                {status.message}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleVerify}
            disabled={isVerifying || otp.length !== 6 || !hasSession}
            className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a5f] px-5 text-[15px] font-medium text-speed-white shadow-sm transition-all duration-200 hover:bg-[#162d4a] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Verifying…
              </>
            ) : isRegisterFlow ? (
              "Verify & continue registration"
            ) : (
              "Verify & sign in"
            )}
          </button>

          <div className="mt-5 text-center text-sm text-speed-text-secondary">
            {secondsLeft > 0 ? (
              <p>
                Resend code in{" "}
                <span className="font-medium tabular-nums text-speed-text">
                  {secondsLeft}s
                </span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending || !hasSession}
                className="font-medium text-speed-primary underline-offset-4 transition-colors hover:text-speed-primary-deep hover:underline disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 rounded-sm"
              >
                {isResending ? "Sending…" : "Resend OTP"}
              </button>
            )}
          </div>

          {status.type === "notice" ? (
            <p
              role="status"
              className="mt-4 rounded-lg border border-speed-border bg-speed-white px-4 py-3 text-sm leading-relaxed text-speed-text"
            >
              {status.message}
            </p>
          ) : null}

          {showBackendError ? (
            <BackendAlert
              message={status.message}
              variant={status.type}
              onStartRegistration={async () => {
                const result = await startDoctorRegistrationSession();
                refreshProfileCache();
                if (result.kind === "success") {
                  router.replace("/onboarding/personal-details");
                  return;
                }
                setStatus({
                  type: "backend_error",
                  message: result.message,
                });
              }}
            />
          ) : null}

          <Link
            href={entryPath}
            className="mt-8 inline-flex items-center justify-center gap-2 text-sm font-medium text-speed-text-secondary transition-colors hover:text-speed-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 rounded-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to mobile number
          </Link>
        </div>
      </main>
    </div>
  );
}

function BackendAlert({
  message,
  variant,
  onStartRegistration,
}: {
  message: string;
  variant: OtpStatus["type"];
  onStartRegistration: () => Promise<void>;
}) {
  const isRegisterCta = variant === "not_registered";
  const [isStarting, setIsStarting] = useState(false);

  return (
    <div
      role="alert"
      className="mt-4 rounded-lg border border-speed-primary-deep/20 bg-speed-mint/40 px-4 py-3 text-sm leading-relaxed text-speed-text"
    >
      <p>{message}</p>
      {isRegisterCta ? (
        <button
          type="button"
          disabled={isStarting}
          onClick={() => {
            setIsStarting(true);
            void onStartRegistration().finally(() => setIsStarting(false));
          }}
          className="mt-3 inline-flex text-sm font-medium text-speed-primary underline-offset-4 hover:underline disabled:opacity-60"
        >
          {isStarting ? "Starting registration…" : "Continue doctor registration"}
        </button>
      ) : null}
    </div>
  );
}