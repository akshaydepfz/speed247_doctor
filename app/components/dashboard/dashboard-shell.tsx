"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import { DashboardUiProvider } from "./dashboard-ui-context";
import { DashboardHeader } from "./dashboard-header";
import { DashboardSidebar } from "./dashboard-sidebar";

export function DashboardShell({ children }: { children: ReactNode }) {
  const { isAuthReady, firebaseUser, refreshShellIdentity } = useDoctorAuth();

  useEffect(() => {
    if (!isAuthReady || !firebaseUser) return;
    void refreshShellIdentity();
  }, [firebaseUser, isAuthReady, refreshShellIdentity]);

  if (!isAuthReady) {
    return (
      <div className="doctor-panel flex min-h-screen items-center justify-center bg-surface font-[family-name:var(--font-inter)]">
        <p className="text-body-sm text-on-surface-variant">Loading workspace…</p>
      </div>
    );
  }

  return (
    <DashboardUiProvider>
      <div className="doctor-panel flex h-dvh overflow-hidden bg-surface font-[family-name:var(--font-inter)] text-on-surface antialiased">
        <DashboardSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <DashboardHeader />
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </div>
    </DashboardUiProvider>
  );
}