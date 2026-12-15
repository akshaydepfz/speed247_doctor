import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { LoginScreen } from "../components/login/login-screen";

export const metadata: Metadata = {
  title: "Sign in | Speed 24/7 Doctor Portal",
  description:
    "Sign in securely with your registered mobile number and OTP verification.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-speed-white">
          <Loader2
            className="h-6 w-6 animate-spin text-speed-primary"
            aria-label="Loading"
          />
        </div>
      }
    >
      <LoginScreen />
    </Suspense>
  );
}