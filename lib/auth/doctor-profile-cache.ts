import type { DoctorProfile } from "@/lib/api/doctor-auth";

const STORAGE_KEY = "speed247.doctor.profile";

export type CachedDoctorProfile = Pick<
  DoctorProfile,
  "id" | "fullName" | "phoneNumber" | "accountStatus" | "role"
>;

export type DoctorPortalAccess = "active" | "onboarding" | "registering";

export type DoctorProfileCache = {
  version: 1;
  access: DoctorPortalAccess;
  doctor: CachedDoctorProfile | null;
  savedAt: string;
};

function isBrowser() {
  return typeof window !== "undefined";
}

function isValid(value: unknown): value is DoctorProfileCache {
  if (!value || typeof value !== "object") return false;
  const cache = value as DoctorProfileCache;
  return (
    cache.version === 1 &&
    (cache.access === "active" ||
      cache.access === "onboarding" ||
      cache.access === "registering") &&
    typeof cache.savedAt === "string"
  );
}

export function saveDoctorProfileCache(
  access: DoctorPortalAccess,
  doctor: CachedDoctorProfile | null,
): void {
  if (!isBrowser()) return;
  const payload: DoctorProfileCache = {
    version: 1,
    access,
    doctor,
    savedAt: new Date().toISOString(),
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function readDoctorProfileCache(): DoctorProfileCache | null {
  if (!isBrowser()) return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValid(parsed)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearDoctorProfileCache(): void {
  if (!isBrowser()) return;
  sessionStorage.removeItem(STORAGE_KEY);
}

export function toCachedDoctor(doctor: DoctorProfile): CachedDoctorProfile {
  return {
    id: doctor.id,
    fullName: doctor.fullName,
    phoneNumber: doctor.phoneNumber,
    accountStatus: doctor.accountStatus,
    role: doctor.role,
  };
}