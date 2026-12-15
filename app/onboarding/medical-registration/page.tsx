import type { Metadata } from "next";
import { MedicalRegistrationForm } from "@/app/components/onboarding/medical-registration-form";

export const metadata: Metadata = {
  title: "Medical registration | Speed 24/7 Doctor Portal",
  description: "Enter your medical council registration details.",
};

export default function MedicalRegistrationPage() {
  return <MedicalRegistrationForm />;
}