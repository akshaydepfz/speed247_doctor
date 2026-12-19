"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  HelpCircle,
  LogOut,
  Menu,
  Search,
  Settings,
  UserRound,
} from "lucide-react";
import { getDashboardNavMeta } from "@/lib/dashboard/navigation";
import {
  formatDoctorShortName,
  getInitials,
} from "@/lib/dashboard/doctor-display";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import { useDashboardUi } from "./dashboard-ui-context";
import { DoctorAvatar } from "./doctor-avatar";

export function DashboardHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { profileCache, shellIdentity, isShellIdentityLoading, logout } =
    useDoctorAuth();
  const { setMobileNavOpen, globalSearch, setGlobalSearch } = useDashboardUi();
  const { breadcrumb } = getDashboardNavMeta(pathname);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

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
  const phoneLine =
    shellIdentity?.phoneNumber ||
    profileCache?.doctor?.phoneNumber ||
    "Signed in";
  const initials = fullName === "…" ? "…" : getInitials(fullName);
  const shortName =
    fullName === "…" ? "…" : formatDoctorShortName(fullName);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  async function handleSignOut() {
    setProfileOpen(false);
    await logout();
    router.replace("/login");
  }

  return (
    <header className="z-20 flex h-header-height shrink-0 items-center justify-between gap-gutter-md border-b border-outline bg-surface-container px-gutter-md lg:px-gutter-lg">
      <div className="flex min-w-0 items-center gap-gutter-md">
        <button
          type="button"
          aria-label="Open navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded border border-outline bg-surface-container text-on-surface hover:bg-surface-container-low lg:hidden"
          onClick={() => setMobileNavOpen(true)}
        >
          <Menu className="h-4 w-4" aria-hidden />
        </button>
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-gutter-sm text-label-lg font-medium"
        >
          {breadcrumb.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="flex items-center gap-gutter-sm">
              {index > 0 ? (
                <span className="text-outline-strong">/</span>
              ) : null}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span
                  className={
                    index === breadcrumb.length - 1
                      ? "text-on-surface"
                      : "text-on-surface-variant"
                  }
                >
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
        <div className="relative hidden w-64 sm:block md:w-80">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
            aria-hidden
          />
          <input
            type="search"
            value={globalSearch}
            onChange={(event) => setGlobalSearch(event.target.value)}
            placeholder="Search patients, appointments..."
            aria-label="Search patients, appointments"
            className="w-full rounded border border-outline bg-surface-container-low py-1.5 pr-3 pl-9 text-body-sm text-on-surface transition-colors placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        <Link
          href="/notifications"
          aria-label="Notifications (3 unread)"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded border border-outline bg-surface-container text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-secondary-mint focus-visible:outline-none"
        >
          <Bell className="h-4 w-4" aria-hidden />
          <span
            className="absolute top-2 right-2 h-2 w-2 rounded-full bg-secondary-mint ring-2 ring-surface-container"
            aria-hidden
          />
        </Link>

        <Link
          href="/help"
          aria-label="Help and documentation"
          className="hidden h-9 w-9 items-center justify-center rounded border border-outline bg-surface-container text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-secondary-mint focus-visible:outline-none sm:inline-flex"
        >
          <HelpCircle className="h-4 w-4" aria-hidden />
        </Link>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            aria-expanded={profileOpen}
            aria-haspopup="true"
            className="inline-flex items-center gap-gutter-sm rounded border border-outline bg-surface-container py-1 pr-2 pl-1.5 transition-colors hover:bg-surface-container-low"
            onClick={() => setProfileOpen((open) => !open)}
          >
            <DoctorAvatar
              photoUrl={shellIdentity?.profilePhotoUrl}
              initials={initials}
              alt={fullName}
              className="h-7 w-7"
              textClassName="text-label-sm"
            />
            <span className="hidden text-label-lg font-medium text-on-surface md:inline">
              {shortName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-on-surface-variant" aria-hidden />
          </button>

          {profileOpen ? (
            <div className="absolute right-0 z-30 mt-2 w-52 rounded-md border border-outline bg-surface-container py-1 shadow-sm">
              <div className="border-b border-outline px-3 py-2">
                <div className="text-label-lg font-medium text-on-surface">
                  {fullName}
                </div>
                <div className="text-body-sm text-on-surface-variant">
                  {phoneLine}
                </div>
              </div>
              <Link
                href="/profile"
                className="flex items-center gap-2 px-3 py-2 text-body-sm text-on-surface hover:bg-surface-container-low"
                onClick={() => setProfileOpen(false)}
              >
                <UserRound className="h-3.5 w-3.5 text-on-surface-variant" />
                My Profile
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-2 px-3 py-2 text-body-sm text-on-surface hover:bg-surface-container-low"
                onClick={() => setProfileOpen(false)}
              >
                <Settings className="h-3.5 w-3.5 text-on-surface-variant" />
                Practice Settings
              </Link>
              <div className="mt-1 border-t border-outline pt-1">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-body-sm text-error hover:bg-error-container"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}