"use client";

import type { ReactNode } from "react";
import { DoctorAuthProvider } from "./components/auth/doctor-auth-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return <DoctorAuthProvider>{children}</DoctorAuthProvider>;
}