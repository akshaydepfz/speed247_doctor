export const PANEL_ROUTE_PREFIXES = [
  "/appointments",
  "/patients",
  "/prescriptions",
  "/schedule",
  "/earnings",
  "/notifications",
  "/profile",
  "/settings",
  "/help",
] as const;

export function normalizePanelPathname(pathname: string): string {
  if (pathname === "/dashboard") return "/";
  if (pathname.startsWith("/dashboard/")) {
    return pathname.slice("/dashboard".length) || "/";
  }
  return pathname;
}

export function isPanelPath(pathname: string): boolean {
  const normalized = normalizePanelPathname(pathname);
  if (normalized === "/") return true;
  return PANEL_ROUTE_PREFIXES.some(
    (prefix) =>
      normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

export function isLegacyDashboardPath(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}