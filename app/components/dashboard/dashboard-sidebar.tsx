"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, X } from "lucide-react";
import { DASHBOARD_NAV_GROUPS } from "@/lib/dashboard/navigation";
import {
  formatDoctorShortName,
  getInitials,
} from "@/lib/dashboard/doctor-display";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import { PanelBrandIcon } from "./panel-brand-icon";
import { useDashboardUi } from "./dashboard-ui-context";
import { DoctorAvatar } from "./doctor-avatar";

function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardSidebar() {
  const pathname = usePathname();
  const { profileCache, shellIdentity, isShellIdentityLoading } =
    useDoctorAuth();
  const {
    mobileNavOpen,
    setMobileNavOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useDashboardUi();

  const resolvedName =
    shellIdentity?.fullName?.trim() ||
    profileCache?.doctor?.fullName?.trim() ||
    "";
  const fullName =
    resolvedName && resolvedName.toLowerCase() !== "doctor"
      ? resolvedName
      : isShellIdentityLoading
        ? "…"
        : resolvedName || "Doctor";
  const initials = fullName === "…" ? "…" : getInitials(fullName);
  const shortName =
    fullName === "…" ? "…" : formatDoctorShortName(fullName);
  const roleSubtitle =
    shellIdentity?.roleSubtitle ?? "Speed 24/7 Doctor";

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-dark-teal/40 lg:hidden ${mobileNavOpen ? "" : "hidden"}`}
        aria-hidden
        onClick={() => setMobileNavOpen(false)}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-sidebar-width shrink-0 flex-col justify-between border-r border-outline bg-surface-container transition-all duration-200 lg:static lg:z-auto lg:h-full lg:max-h-dvh ${
          sidebarCollapsed ? "sidebar-collapsed w-[72px]" : ""
        } ${mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="flex h-header-height items-center justify-between border-b border-outline px-gutter-md">
            <Link
              href="/"
              className="flex min-w-0 items-center gap-gutter-sm"
              onClick={() => setMobileNavOpen(false)}
            >
              <PanelBrandIcon size={32} className="h-8 w-8" />
              <div className="brand-text flex min-w-0 flex-col">
                <span className="text-title-md font-semibold leading-tight text-on-surface">
                  Speed 24/7
                </span>
                <span className="text-label-sm font-semibold text-secondary">
                  Doctor Panel
                </span>
              </div>
            </Link>
            <button
              type="button"
              aria-label="Collapse sidebar"
              className="hidden h-7 w-7 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface lg:inline-flex"
              onClick={() => setSidebarCollapsed((value) => !value)}
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Close navigation"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface lg:hidden"
              onClick={() => setMobileNavOpen(false)}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <nav
            className="flex flex-col gap-gutter-lg p-gutter-md"
            aria-label="Sidebar Navigation"
          >
            {DASHBOARD_NAV_GROUPS.map((group) => (
              <div key={group.id} className="flex flex-col gap-gutter-xs">
                <span className="nav-group-label px-gutter-sm pb-gutter-xs text-label-sm font-semibold text-on-surface-variant uppercase">
                  {group.label}
                </span>
                {group.items.map((item) => {
                  const active = isNavActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileNavOpen(false)}
                      className={`nav-item flex items-center gap-gutter-sm rounded px-gutter-sm py-gutter-sm text-label-lg font-medium transition-colors ${
                        active
                          ? "bg-secondary-container text-on-secondary-container"
                          : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${active ? "text-secondary" : ""}`}
                        aria-hidden
                      />
                      <span className="nav-label flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="nav-label inline-flex items-center justify-center rounded-full bg-surface-container-high px-1.5 py-0.5 text-label-sm font-semibold text-on-surface tabular-nums">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-outline p-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <DoctorAvatar
              photoUrl={shellIdentity?.profilePhotoUrl}
              initials={initials}
              alt={fullName}
            />
            <div className="doctor-meta flex min-w-0 flex-col">
              <span className="truncate text-label-lg font-medium text-on-surface">
                {shortName}
              </span>
              <span className="truncate text-body-sm text-on-surface-variant">
                {roleSubtitle}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}