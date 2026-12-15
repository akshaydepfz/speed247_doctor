import { signOut } from "firebase/auth";
import {
  loginDoctorWithIdToken,
  type DoctorLoginResult,
} from "@/lib/api/doctor-auth";
import { getFirebaseAuth } from "@/lib/firebase";
import {
  clearDoctorProfileCache,
  saveDoctorProfileCache,
  toCachedDoctor,
} from "@/lib/auth/doctor-profile-cache";
import { clearLoginPendingSession } from "@/lib/auth/login-flow-session";

export type CompleteLoginResult =
  | { kind: "active"; doctorName: string }
  | { kind: "not_registered" }
  | { kind: "registration_required" }
  | { kind: "forbidden"; message: string }
  | { kind: "unauthorized"; message: string }
  | {
      kind: "api_error";
      message: string;
    }
  | {
      kind: "session_error";
      message: string;
    };

async function establishServerSession(idToken: string): Promise<boolean> {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
    credentials: "same-origin",
  });
  return response.ok;
}

function mapBackendResult(result: DoctorLoginResult): CompleteLoginResult {
  switch (result.kind) {
    case "active":
      return { kind: "active", doctorName: result.doctor.fullName };
    case "not_registered":
      return { kind: "not_registered" };
    case "registration_required":
      return { kind: "registration_required" };
    case "forbidden":
      return { kind: "forbidden", message: result.message };
    case "unauthorized":
      return { kind: "unauthorized", message: result.message };
    case "error":
      return { kind: "api_error", message: result.message };
    default:
      return {
        kind: "api_error",
        message: "Sign-in could not be completed.",
      };
  }
}

export async function completeDoctorLoginAfterOtp(): Promise<CompleteLoginResult> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    return {
      kind: "api_error",
      message: "Firebase sign-in did not complete. Please try again.",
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
  const mapped = mapBackendResult(backendResult);

  if (mapped.kind === "forbidden") {
    clearDoctorProfileCache();
    clearLoginPendingSession();
    try {
      await signOut(auth);
    } catch {
      /* ignore */
    }
    await fetch("/api/auth/session", { method: "DELETE", credentials: "same-origin" });
    return mapped;
  }

  if (mapped.kind === "not_registered") {
    clearLoginPendingSession();
    return mapped;
  }

  if (
    mapped.kind === "unauthorized" ||
    mapped.kind === "api_error"
  ) {
    return mapped;
  }

  const sessionOk = await establishServerSession(idToken);
  if (!sessionOk) {
    clearDoctorProfileCache();
    try {
      await signOut(auth);
    } catch {
      /* ignore */
    }
    return {
      kind: "session_error",
      message:
        "Your account was verified but the secure session could not be started. Try again.",
    };
  }

  if (backendResult.kind === "active") {
    saveDoctorProfileCache("active", toCachedDoctor(backendResult.doctor));
    clearLoginPendingSession();
    return { kind: "active", doctorName: backendResult.doctor.fullName };
  }

  if (backendResult.kind === "registration_required") {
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
    return { kind: "registration_required" };
  }

  return {
    kind: "api_error",
    message: "Sign-in could not be completed.",
  };
}

export async function logoutDoctor(): Promise<void> {
  clearDoctorProfileCache();
  clearLoginPendingSession();
  await fetch("/api/auth/session", { method: "DELETE", credentials: "same-origin" });
  const auth = getFirebaseAuth();
  await signOut(auth);
}