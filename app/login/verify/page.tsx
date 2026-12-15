import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { LoginOtpScreen } from "../../components/login/login-otp-screen";

export const metadata: Metadata = {
  title: "Verify OTP | Speed 24/7 Doctor Portal",
  description: "Enter the verification code sent to your mobile number.",
};

export default function LoginVerifyPage() {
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
      <LoginOtpScreen />
    </Suspense>
  );
}