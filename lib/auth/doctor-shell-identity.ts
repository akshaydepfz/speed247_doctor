import { getFirebaseIdToken } from "@/lib/api/authenticated-fetch";
import { fetchDoctorProfile } from "@/lib/api/doctor-profile";
import {
  readDoctorProfileCache,
  saveDoctorProfileCache,
  type DoctorProfileCache,
} from "@/lib/auth/doctor-profile-cache";
import {
  formatDoctorRoleSubtitle,
  resolveDoctorDisplayName,
} from "@/lib/dashboard/doctor-display";
import { readPersonalDetailsDraft } from "@/lib/onboarding/onboarding-persistence";

export type DoctorShellIdentity = {
  fullName: string;
  roleSubtitle: string;
  phoneNumber: string;
  profilePhotoUrl: string | null;
};

async function waitForFirebaseToken(maxWaitMs = 6000): Promise<string | null> {
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    const token = await getFirebaseIdToken();
    if (token) return token;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return getFirebaseIdToken(true);
}

function readLocalNameHint(): string {
  return readPersonalDetailsDraft()?.fullLegalName?.trim() ?? "";
}

function readLocalPhotoHint(): string | null {
  return readPersonalDetailsDraft()?.profilePhotoUrl?.trim() || null;
}

function fallbackDisplayName(cache: DoctorProfileCache | null): string {
  const cached = cache?.doctor?.fullName?.trim();
  if (cached && cached.toLowerCase() !== "doctor") return cached;
  const local = readLocalNameHint();
  if (local) return local;
  return cached || local || "";
}

export async function loadDoctorShellIdentity(): Promise<DoctorShellIdentity | null> {
  const cache = readDoctorProfileCache();
  const cachedPhone = cache?.doctor?.phoneNumber?.trim() ?? "";
  const optimisticName = fallbackDisplayName(cache);

  if (!cache?.doctor) {
    const token = await waitForFirebaseToken(1500);
    if (!token) return null;
  }

  await waitForFirebaseToken();

  let result = await fetchDoctorProfile();
  if (result.kind === "error" && result.code === "request_failed") {
    await waitForFirebaseToken();
    result = await fetchDoctorProfile();
  }

  if (result.kind === "success") {
    const profile = result.data;
    const resolved = resolveDoctorDisplayName({
      fullName: profile.fullName,
      professionalDisplayName: profile.professionalDisplayName,
    });
    const fullName =
      resolved.toLowerCase() === "doctor"
        ? fallbackDisplayName(cache) || resolved
        : resolved;
    const phoneNumber =
      profile.phoneNumber?.trim() || cachedPhone || "Signed in";
    const profilePhotoUrl =
      profile.profilePhotoUrl?.trim() || readLocalPhotoHint();

    const identity: DoctorShellIdentity = {
      fullName: fullName || optimisticName || "Doctor",
      roleSubtitle: formatDoctorRoleSubtitle({
        primarySpecialization: profile.primarySpecialization,
        currentDesignation: profile.currentDesignation,
      }),
      phoneNumber,
      profilePhotoUrl: profilePhotoUrl || null,
    };

    if (cache?.doctor && fullName && cache.doctor.fullName !== fullName) {
      saveDoctorProfileCache(cache.access, {
        ...cache.doctor,
        fullName,
      });
    }
    return identity;
  }

  if (!cache?.doctor && !optimisticName) {
    return null;
  }

  return {
    fullName: optimisticName || "Doctor",
    roleSubtitle: "Speed 24/7 Doctor",
    phoneNumber: cachedPhone || "Signed in",
    profilePhotoUrl: readLocalPhotoHint(),
  };
}