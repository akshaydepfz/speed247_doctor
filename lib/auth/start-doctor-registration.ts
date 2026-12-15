import { getFirebaseAuth } from "@/lib/firebase";
import { saveDoctorProfileCache } from "@/lib/auth/doctor-profile-cache";
import { clearLoginPendingSession } from "@/lib/auth/login-flow-session";
import { syncOnboardingFlowSteps } from "@/lib/onboarding/onboarding-persistence";

export type StartRegistrationResult =
  | { kind: "success" }
  | { kind: "error"; message: string };

export async function startDoctorRegistrationSession(): Promise<StartRegistrationResult> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    return {
      kind: "error",
      message: "Sign in with your mobile number before starting registration.",
    };
  }

  let idToken: string;
  try {
    idToken = await user.getIdToken();
  } catch {
    return {
      kind: "error",
      message: "Could not verify your sign-in session. Please try again.",
    };
  }

  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
    credentials: "same-origin",
  });

  if (!response.ok) {
    return {
      kind: "error",
      message:
        "Could not start a secure registration session. Try signing in again.",
    };
  }

  saveDoctorProfileCache("registering", {
    id: "pending",
    fullName: user.displayName ?? "Doctor",
    phoneNumber: user.phoneNumber ?? "",
    accountStatus: "draft",
    role: "doctor",
  });
  syncOnboardingFlowSteps();
  clearLoginPendingSession();
  return { kind: "success" };
}