import { loginDoctorWithIdToken } from "@/lib/api/doctor-auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { startDoctorRegistrationSession } from "@/lib/auth/start-doctor-registration";
import {
  clearDoctorProfileCache,
  saveDoctorProfileCache,
  toCachedDoctor,
} from "@/lib/auth/doctor-profile-cache";
import { clearLoginPendingSession } from "@/lib/auth/login-flow-session";
import { signOut } from "firebase/auth";

export type CompleteRegistrationResult =
  | { kind: "onboarding" }
  | { kind: "already_active"; doctorName: string }
  | { kind: "forbidden"; message: string }
  | { kind: "unauthorized"; message: string }
  | { kind: "api_error"; message: string };

/**
 * After Firebase OTP on the registration path: confirm identity with the Go
 * login endpoint (no separate public registration API), then open onboarding.
 */
export async function completeRegistrationAfterOtp(): Promise<CompleteRegistrationResult> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    return {
      kind: "api_error",
      message: "Mobile verification did not complete. Please try again.",
    };
  }

  let idToken: string;
  try {
    idToken = await user.getIdToken();
  } catch {
    return {
      kind: "api_error",
      message: "Could not obtain a secure sign-in token. Please try again.",
    };
  }

  const backendResult = await loginDoctorWithIdToken(idToken);

  if (backendResult.kind === "unauthorized") {
    return { kind: "unauthorized", message: backendResult.message };
  }

  if (backendResult.kind === "forbidden") {
    clearDoctorProfileCache();
    clearLoginPendingSession();
    try {
      await signOut(auth);
    } catch {
      /* ignore */
    }
    await fetch("/api/auth/session", { method: "DELETE", credentials: "same-origin" });
    return { kind: "forbidden", message: backendResult.message };
  }

  if (backendResult.kind === "error") {
    return { kind: "api_error", message: backendResult.message };
  }

  if (backendResult.kind === "active") {
    saveDoctorProfileCache("active", toCachedDoctor(backendResult.doctor));
    const sessionOk = await establishServerSession(idToken);
    if (!sessionOk) {
      return {
        kind: "api_error",
        message:
          "This mobile number already has an active doctor account, but the session could not be started.",
      };
    }
    clearLoginPendingSession();
    return { kind: "already_active", doctorName: backendResult.doctor.fullName };
  }

  if (backendResult.kind === "registration_required") {
    const sessionOk = await establishServerSession(idToken);
    if (!sessionOk) {
      return {
        kind: "api_error",
        message:
          "Your identity was verified but the registration session could not be started.",
      };
    }
    const doctor = backendResult.doctor;
    saveDoctorProfileCache(
      "onboarding",
      doctor?.id
        ? {
            id: doctor.id,
            fullName: doctor.fullName ?? "Doctor",
            phoneNumber: doctor.phoneNumber ?? user.phoneNumber ?? "",
            accountStatus: doctor.accountStatus ?? "pending",
            role: doctor.role ?? "doctor",
          }
        : null,
    );
    clearLoginPendingSession();
    return { kind: "onboarding" };
  }

  const startResult = await startDoctorRegistrationSession();
  if (startResult.kind === "error") {
    return { kind: "api_error", message: startResult.message };
  }

  clearLoginPendingSession();
  return { kind: "onboarding" };
}

async function establishServerSession(idToken: string): Promise<boolean> {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
    credentials: "same-origin",
  });
  return response.ok;
}