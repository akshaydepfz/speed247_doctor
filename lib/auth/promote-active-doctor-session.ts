import { completeDoctorLoginAfterOtp } from "@/lib/auth/complete-doctor-login";

export type PromoteActiveSessionResult =
  | { kind: "active" }
  | { kind: "not_active" }
  | { kind: "error"; message: string };

/**
 * Re-checks the Go login endpoint and refreshes the httpOnly session cookie.
 * Use after admin activates an account or when onboarding may be stale.
 */
export async function promoteActiveDoctorSession(): Promise<PromoteActiveSessionResult> {
  const result = await completeDoctorLoginAfterOtp();
  if (result.kind === "active") {
    return { kind: "active" };
  }
  if (
    result.kind === "registration_required" ||
    result.kind === "not_registered"
  ) {
    return { kind: "not_active" };
  }
  return {
    kind: "error",
    message: result.message,
  };
}