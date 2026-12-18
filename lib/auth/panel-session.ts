import type { NextRequest } from "next/server";
import {
  DOCTOR_SESSION_COOKIE,
  getSessionSecret,
  openDoctorSession,
  type DoctorSessionPayload,
} from "@/lib/auth/session-token";

export function isDevPanelSessionBypassEnabled(): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  if (getSessionSecret()) return false;
  return process.env.AUTH_SESSION_BYPASS !== "false";
}

export async function readPanelSession(
  request: NextRequest,
): Promise<{
  secret: string | undefined;
  session: DoctorSessionPayload | null;
  devBypass: boolean;
}> {
  if (isDevPanelSessionBypassEnabled()) {
    return { secret: undefined, session: null, devBypass: true };
  }

  const secret = getSessionSecret();
  const token = request.cookies.get(DOCTOR_SESSION_COOKIE)?.value;

  if (!secret || !token) {
    return { secret, session: null, devBypass: false };
  }

  const session = await openDoctorSession(token, secret);
  return { secret, session, devBypass: false };
}