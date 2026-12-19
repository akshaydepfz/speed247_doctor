"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { promoteActiveDoctorSession } from "@/lib/auth/promote-active-doctor-session";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";

/**
 * If Firebase + backend report an active doctor, send the user to the dashboard.
 */
export function ActiveAccountRedirect({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { refreshProfileCache, isAuthReady } = useDoctorAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isAuthReady || checked) return;
    if (!isFirebaseConfigured()) {
      setChecked(true);
      return;
    }

    const user = getFirebaseAuth().currentUser;
    if (!user) {
      setChecked(true);
      return;
    }

    let cancelled = false;

    void (async () => {
      const result = await promoteActiveDoctorSession();
      if (cancelled) return;
      setChecked(true);
      if (result.kind === "active") {
        refreshProfileCache();
        router.replace("/");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [checked, isAuthReady, refreshProfileCache, router]);

  return <>{children}</>;
}