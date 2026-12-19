"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  readDoctorProfileCache,
  clearDoctorProfileCache,
  saveDoctorProfileCache,
  type DoctorProfileCache,
} from "@/lib/auth/doctor-profile-cache";
import { logoutDoctor } from "@/lib/auth/complete-doctor-login";
import { fetchDoctorProfile } from "@/lib/api/doctor-profile";
import {
  formatDoctorRoleSubtitle,
  resolveDoctorDisplayName,
} from "@/lib/dashboard/doctor-display";

export type DoctorShellIdentity = {
  fullName: string;
  roleSubtitle: string;
  phoneNumber: string;
};

type DoctorAuthContextValue = {
  firebaseUser: User | null;
  profileCache: DoctorProfileCache | null;
  shellIdentity: DoctorShellIdentity | null;
  isShellIdentityLoading: boolean;
  isAuthReady: boolean;
  isFirebaseConfigured: boolean;
  logout: () => Promise<void>;
  refreshProfileCache: () => void;
  refreshShellIdentity: () => Promise<void>;
};

const DoctorAuthContext = createContext<DoctorAuthContextValue | null>(null);

export function DoctorAuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profileCache, setProfileCache] = useState<DoctorProfileCache | null>(
    null,
  );
  const [shellIdentity, setShellIdentity] = useState<DoctorShellIdentity | null>(
    null,
  );
  const [isShellIdentityLoading, setIsShellIdentityLoading] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(!isFirebaseConfigured());

  const refreshProfileCache = useCallback(() => {
    setProfileCache(readDoctorProfileCache());
  }, []);

  const refreshShellIdentity = useCallback(async () => {
    const cache = readDoctorProfileCache();
    const cachedName = cache?.doctor?.fullName?.trim() ?? "";
    const cachedPhone = cache?.doctor?.phoneNumber?.trim() ?? "";

    if (!cache?.doctor) {
      setShellIdentity(null);
      return;
    }

    setShellIdentity({
      fullName: cachedName || "Doctor",
      roleSubtitle: "Speed 24/7 Doctor",
      phoneNumber: cachedPhone || "Signed in",
    });
    setIsShellIdentityLoading(true);
    const result = await fetchDoctorProfile();
    if (result.kind === "success") {
      const profile = result.data;
      const fullName = resolveDoctorDisplayName({
        fullName: profile.fullName,
        professionalDisplayName: profile.professionalDisplayName,
      });
      const phoneNumber =
        profile.phoneNumber?.trim() || cachedPhone || "Signed in";
      const roleSubtitle = formatDoctorRoleSubtitle({
        primarySpecialization: profile.primarySpecialization,
        currentDesignation: profile.currentDesignation,
      });
      setShellIdentity({ fullName, roleSubtitle, phoneNumber });

      if (cache.doctor.fullName !== fullName) {
        saveDoctorProfileCache(cache.access, {
          ...cache.doctor,
          fullName,
        });
        setProfileCache(readDoctorProfileCache());
      }
      setIsShellIdentityLoading(false);
      return;
    }

    setShellIdentity({
      fullName: cachedName || "Doctor",
      roleSubtitle: "Speed 24/7 Doctor",
      phoneNumber: cachedPhone || "Signed in",
    });
    setIsShellIdentityLoading(false);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setIsAuthReady(true);
      return;
    }

    const auth = getFirebaseAuth();
    refreshProfileCache();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        clearDoctorProfileCache();
        setProfileCache(null);
        setShellIdentity(null);
      } else {
        refreshProfileCache();
        void refreshShellIdentity();
      }
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, [refreshProfileCache, refreshShellIdentity]);

  const logout = useCallback(async () => {
    await logoutDoctor();
    setFirebaseUser(null);
    setProfileCache(null);
    setShellIdentity(null);
  }, []);

  const value = useMemo(
    () => ({
      firebaseUser,
      profileCache,
      shellIdentity,
      isShellIdentityLoading,
      isAuthReady,
      isFirebaseConfigured: isFirebaseConfigured(),
      logout,
      refreshProfileCache,
      refreshShellIdentity,
    }),
    [
      firebaseUser,
      profileCache,
      shellIdentity,
      isShellIdentityLoading,
      isAuthReady,
      logout,
      refreshProfileCache,
      refreshShellIdentity,
    ],
  );

  return (
    <DoctorAuthContext.Provider value={value}>
      {children}
    </DoctorAuthContext.Provider>
  );
}

export function useDoctorAuth(): DoctorAuthContextValue {
  const context = useContext(DoctorAuthContext);
  if (!context) {
    throw new Error("useDoctorAuth must be used within DoctorAuthProvider.");
  }
  return context;
}