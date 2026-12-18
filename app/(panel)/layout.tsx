import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { DashboardShell } from "@/app/components/dashboard/dashboard-shell";

export const instant = false;

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: "500",
});

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <Suspense
        fallback={
          <div className="doctor-panel flex min-h-screen items-center justify-center bg-surface">
            <p className="text-body-sm text-on-surface-variant">Loading workspace…</p>
          </div>
        }
      >
        <DashboardShell>{children}</DashboardShell>
      </Suspense>
    </div>
  );
}