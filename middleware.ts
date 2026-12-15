import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  DOCTOR_SESSION_COOKIE,
  getSessionSecret,
  openDoctorSession,
} from "@/lib/auth/session-token";

const DASHBOARD_PREFIX = "/dashboard";
const ONBOARDING_PREFIX = "/onboarding";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isDashboard = pathname.startsWith(DASHBOARD_PREFIX);
  const isOnboarding = pathname.startsWith(ONBOARDING_PREFIX);

  if (!isDashboard && !isOnboarding) {
    return NextResponse.next();
  }

  const secret = getSessionSecret();
  const token = request.cookies.get(DOCTOR_SESSION_COOKIE)?.value;

  if (!secret || !token) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const session = await openDoctorSession(token, secret);
  if (!session) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.set(DOCTOR_SESSION_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  if (isDashboard && session.access !== "active") {
    const onboardingUrl = request.nextUrl.clone();
    onboardingUrl.pathname = "/onboarding/personal-details";
    return NextResponse.redirect(onboardingUrl);
  }

  if (
    isOnboarding &&
    session.access !== "active" &&
    session.access !== "onboarding" &&
    session.access !== "registering"
  ) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding/:path*"],
};