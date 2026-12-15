const STORAGE_KEY = "speed247.doctor.registration.session";
const SESSION_TTL_MS = 30 * 60 * 1000;

export type RegistrationSession = {
  version: 1;
  mobileE164: string;
  mobileNational: string;
  fullName?: string;
  email?: string;
  savedAt: string;
};

function isBrowser() {
  return typeof window !== "undefined";
}

function isValidSession(value: unknown): value is RegistrationSession {
  if (!value || typeof value !== "object") return false;
  const session = value as RegistrationSession;
  return (
    session.version === 1 &&
    typeof session.mobileE164 === "string" &&
    session.mobileE164.startsWith("+91") &&
    typeof session.mobileNational === "string" &&
    typeof session.savedAt === "string"
  );
}

function isExpired(savedAt: string): boolean {
  const savedTime = Date.parse(savedAt);
  if (Number.isNaN(savedTime)) return true;
  return Date.now() - savedTime > SESSION_TTL_MS;
}

export function saveRegistrationSession(
  input: Omit<RegistrationSession, "version" | "savedAt">,
): void {
  if (!isBrowser()) return;

  const session: RegistrationSession = {
    version: 1,
    mobileE164: input.mobileE164,
    mobileNational: input.mobileNational,
    fullName: input.fullName,
    email: input.email,
    savedAt: new Date().toISOString(),
  };

  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function readRegistrationSession(): RegistrationSession | null {
  if (!isBrowser()) return null;

  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSession(parsed) || isExpired(parsed.savedAt)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearRegistrationSession(): void {
  if (!isBrowser()) return;
  sessionStorage.removeItem(STORAGE_KEY);
}