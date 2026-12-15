import type { Metadata } from "next";
import { RegistrationConfirmationScreen } from "@/app/components/onboarding/registration-confirmation-screen";

export const metadata: Metadata = {
  title: "Application submitted | Speed 24/7 Doctor Portal",
  description: "Your doctor registration application was submitted successfully.",
};

export default function OnboardingConfirmationPage() {
  return <RegistrationConfirmationScreen />;
}