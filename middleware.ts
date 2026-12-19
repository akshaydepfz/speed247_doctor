import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  isLegacyDashboardPath,
  isPanelPath,
  normalizePanelPathname,
} from "@/lib/dashboard/panel-routes";
import { readPanelSession } from "@/lib/auth/panel-session";

const ONBOARDING_PREFIX = "/onboarding";

function safeRelativeNext(path: string | null): string | null {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return null;
  return path;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isLegacyDashboardPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = normalizePanelPathname(pathname);
    return NextResponse.redirect(url);
  }

  const { session, devBypass } = await readPanelSession(request);
  const isPanel = isPanelPath(pathname);
  const isOnboarding = pathname.startsWith(ONBOARDING_PREFIX);
  const isLogin = pathname === "/login" || pathname.startsWith("/login/");

  if (isLogin && devBypass) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (isLogin && session) {
    const url = request.nextUrl.clone();
    if (session.access === "active") {
      const next = safeRelativeNext(request.nextUrl.searchParams.get("next"));
      const target =
        next && isPanelPath(normalizePanelPathname(next))
          ? normalizePanelPathname(next)
          : "/";
      url.pathname = target;
      url.search = "";
      return NextResponse.redirect(url);
    }
    url.pathname =
      session.access === "registering"
        ? "/onboarding/status"
        : "/onboarding/personal-details";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (isOnboarding && session?.access === "active") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (!isPanel && !isOnboarding) {
    return NextResponse.next();
  }

  if (devBypass) {
    return NextResponse.next();
  }

  if (!session) {
    const returnPath = pathname;
    const url = request.nextUrl.clone();
    if (returnPath === "/") {
      url.pathname = "/welcome";
      url.search = "";
    } else {
      url.pathname = "/login";
      url.searchParams.set("next", returnPath);
    }
    return NextResponse.redirect(url);
  }

  if (isPanel && session.access !== "active") {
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
  matcher: [
    "/",
    "/login",
    "/login/:path*",
    "/appointments/:path*",
    "/patients/:path*",
    "/prescriptions/:path*",
    "/schedule/:path*",
    "/earnings/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/help/:path*",
    "/dashboard/:path*",
    "/onboarding/:path*",
  ],
};