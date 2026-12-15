import {
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  clearRecaptchaVerifier,
  getOrCreateRecaptchaVerifier,
} from "@/lib/firebase/recaptcha";
import {
  clearConfirmationResult,
  storeConfirmationResult,
  takeConfirmationResult,
} from "@/lib/auth/firebase-confirmation-store";

export type PhoneAuthErrorCode =
  | "not_configured"
  | "invalid_phone"
  | "too_many_requests"
  | "quota_exceeded"
  | "network"
  | "captcha_failed"
  | "duplicate_request"
  | "unknown";

export type SendOtpResult =
  | { kind: "success"; confirmation: ConfirmationResult }
  | { kind: "error"; code: PhoneAuthErrorCode; message: string };

export type VerifyOtpResult =
  | { kind: "success" }
  | { kind: "error"; code: PhoneAuthErrorCode; message: string };

let sendInFlight = false;

function mapFirebaseAuthError(error: unknown): {
  code: PhoneAuthErrorCode;
  message: string;
} {
  const firebaseError = error as { code?: string; message?: string };
  const code = firebaseError.code ?? "";

  switch (code) {
    case "auth/invalid-phone-number":
      return {
        code: "invalid_phone",
        message: "This phone number is not valid. Check the number and try again.",
      };
    case "auth/too-many-requests":
      return {
        code: "too_many_requests",
        message: "Too many attempts. Please wait a few minutes and try again.",
      };
    case "auth/quota-exceeded":
      return {
        code: "quota_exceeded",
        message: "SMS quota exceeded. Please try again later or contact support.",
      };
    case "auth/network-request-failed":
      return {
        code: "network",
        message: "Network error. Check your connection and try again.",
      };
    case "auth/captcha-check-failed":
    case "auth/missing-recaptcha-token":
      return {
        code: "captcha_failed",
        message: "Security verification failed. Refresh the page and try again.",
      };
    case "auth/invalid-verification-code":
      return {
        code: "unknown",
        message: "The verification code is incorrect. Please try again.",
      };
    case "auth/code-expired":
      return {
        code: "unknown",
        message: "This verification code has expired. Request a new code.",
      };
    default:
      return {
        code: "unknown",
        message:
          firebaseError.message ??
          "Could not send the verification code. Please try again.",
      };
  }
}

export async function sendLoginOtp(phoneE164: string): Promise<SendOtpResult> {
  if (!isFirebaseConfigured()) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Firebase is not configured. Contact your administrator.",
    };
  }

  if (sendInFlight) {
    return {
      kind: "error",
      code: "duplicate_request",
      message: "A verification code is already being sent. Please wait.",
    };
  }

  sendInFlight = true;

  try {
    const auth = getFirebaseAuth();
    await clearRecaptchaVerifier();
    const verifier = getOrCreateRecaptchaVerifier(auth);
    const confirmation = await signInWithPhoneNumber(
      auth,
      phoneE164,
      verifier,
    );
    storeConfirmationResult(phoneE164, confirmation);
    return { kind: "success", confirmation };
  } catch (error) {
    await clearRecaptchaVerifier();
    const mapped = mapFirebaseAuthError(error);
    return { kind: "error", ...mapped };
  } finally {
    sendInFlight = false;
  }
}

export async function verifyLoginOtp(
  phoneE164: string,
  otp: string,
  confirmation?: ConfirmationResult | null,
): Promise<VerifyOtpResult> {
  const activeConfirmation =
    confirmation ?? takeConfirmationResult(phoneE164);

  if (!activeConfirmation) {
    return {
      kind: "error",
      code: "unknown",
      message:
        "Your verification session expired. Go back and request a new code.",
    };
  }

  try {
    await activeConfirmation.confirm(otp);
    clearConfirmationResult();
    await clearRecaptchaVerifier();
    return { kind: "success" };
  } catch (error) {
    const firebaseError = error as { code?: string };
    if (firebaseError.code === "auth/invalid-verification-code") {
      return {
        kind: "error",
        code: "unknown",
        message: "The verification code is incorrect. Please try again.",
      };
    }
    if (firebaseError.code === "auth/code-expired") {
      return {
        kind: "error",
        code: "unknown",
        message: "This verification code has expired. Request a new code.",
      };
    }
    return { kind: "error", ...mapFirebaseAuthError(error) };
  }
}

export async function resetPhoneAuthState(): Promise<void> {
  clearConfirmationResult();
  await clearRecaptchaVerifier();
}