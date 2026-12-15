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
  type DoctorProfileCache,
} from "@/lib/auth/doctor-profile-cache";
import { logoutDoctor } from "@/lib/auth/complete-doctor-login";

type DoctorAuthContextValue = {
  firebaseUser: User | null;
  profileCache: DoctorProfileCache | null;
  isAuthReady: boolean;
  isFirebaseConfigured: boolean;
  logout: () => Promise<void>;
  refreshProfileCache: () => void;
};

const DoctorAuthContext = createContext<DoctorAuthContextValue | null>(null);

export function DoctorAuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profileCache, setProfileCache] = useState<DoctorProfileCache | null>(
    null,
  );
  const [isAuthReady, setIsAuthReady] = useState(!isFirebaseConfigured());

  const refreshProfileCache = useCallback(() => {
    setProfileCache(readDoctorProfileCache());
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
      } else {
        refreshProfileCache();
      }
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, [refreshProfileCache]);

  const logout = useCallback(async () => {
    await logoutDoctor();
    setFirebaseUser(null);
    setProfileCache(null);
  }, []);

  const value = useMemo(
    () => ({
      firebaseUser,
      profileCache,
      isAuthReady,
      isFirebaseConfigured: isFirebaseConfigured(),
      logout,
      refreshProfileCache,
    }),
    [firebaseUser, profileCache, isAuthReady, logout, refreshProfileCache],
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