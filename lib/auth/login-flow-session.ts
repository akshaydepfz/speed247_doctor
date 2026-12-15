const STORAGE_KEY = "speed247.doctor.login.pending";
const SESSION_TTL_MS = 15 * 60 * 1000;

export type PhoneAuthFlow = "login" | "register";

export type LoginPendingSession = {
  version: 1;
  mobileE164: string;
  countryDial: string;
  nationalDigits: string;
  authFlow: PhoneAuthFlow;
  savedAt: string;
};

function isBrowser() {
  return typeof window !== "undefined";
}

function isExpired(savedAt: string): boolean {
  const savedTime = Date.parse(savedAt);
  if (Number.isNaN(savedTime)) return true;
  return Date.now() - savedTime > SESSION_TTL_MS;
}

function isValid(value: unknown): value is LoginPendingSession {
  if (!value || typeof value !== "object") return false;
  const session = value as LoginPendingSession;
  return (
    session.version === 1 &&
    typeof session.mobileE164 === "string" &&
    session.mobileE164.startsWith("+") &&
    typeof session.countryDial === "string" &&
    typeof session.nationalDigits === "string" &&
    typeof session.savedAt === "string" &&
    (session.authFlow === "login" || session.authFlow === "register")
  );
}

export function saveLoginPendingSession(
  input: Omit<LoginPendingSession, "version" | "savedAt">,
): void {
  if (!isBrowser()) return;
  const session: LoginPendingSession = {
    version: 1,
    ...input,
    savedAt: new Date().toISOString(),
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function readLoginPendingSession(): LoginPendingSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValid(parsed)) {
      const legacy = parsed as Omit<LoginPendingSession, "authFlow"> & {
        authFlow?: PhoneAuthFlow;
      };
      if (
        legacy &&
        typeof legacy === "object" &&
        typeof legacy.mobileE164 === "string" &&
        !isExpired(legacy.savedAt ?? "")
      ) {
        return {
          version: 1,
          mobileE164: legacy.mobileE164,
          countryDial: legacy.countryDial,
          nationalDigits: legacy.nationalDigits,
          authFlow: legacy.authFlow === "register" ? "register" : "login",
          savedAt: legacy.savedAt,
        };
      }
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (isExpired(parsed.savedAt)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearLoginPendingSession(): void {
  if (!isBrowser()) return;
  sessionStorage.removeItem(STORAGE_KEY);
}

export function getPhoneAuthEntryPath(flow: PhoneAuthFlow): string {
  return flow === "register" ? "/register" : "/login";
}

export function getPhoneAuthVerifyPath(flow: PhoneAuthFlow): string {
  return flow === "register" ? "/register/verify" : "/login/verify";
}