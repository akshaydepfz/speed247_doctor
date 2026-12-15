import type { User } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { readRegistrationSession } from "@/lib/registration/registration-session";
import type { PersonalDetailsDraft } from "@/lib/onboarding/onboarding-persistence";

export type OnboardingVerifiedAccount = {
  mobileE164: string;
  email: string;
  fullNameHint: string | null;
  source: "firebase" | "registration_session";
};

function isBrowser() {
  return typeof window !== "undefined";
}

export function readFirebaseUser(): User | null {
  if (!isBrowser()) return null;
  try {
    return getFirebaseAuth().currentUser;
  } catch {
    return null;
  }
}

export function resolveOnboardingAccount(
  personalDraft?: PersonalDetailsDraft | null,
): OnboardingVerifiedAccount | null {
  const firebaseUser = readFirebaseUser();
  const registration = readRegistrationSession();

  if (firebaseUser?.phoneNumber) {
    return {
      mobileE164: firebaseUser.phoneNumber,
      email:
        personalDraft?.professionalEmail?.trim() ||
        firebaseUser.email?.trim() ||
        registration?.email?.trim() ||
        "",
      fullNameHint:
        personalDraft?.fullLegalName ||
        firebaseUser.displayName ||
        registration?.fullName ||
        null,
      source: "firebase",
    };
  }

  if (registration?.mobileE164) {
    return {
      mobileE164: registration.mobileE164,
      email:
        personalDraft?.professionalEmail?.trim() ||
        registration.email?.trim() ||
        "",
      fullNameHint: registration.fullName ?? null,
      source: "registration_session",
    };
  }

  return null;
}