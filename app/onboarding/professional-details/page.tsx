import type { Metadata } from "next";
import { ProfessionalDetailsForm } from "@/app/components/onboarding/professional-details-form";

export const metadata: Metadata = {
  title: "Professional details | Speed 24/7 Doctor Portal",
  description:
    "Share your medical qualifications and practice experience for Speed 24/7 onboarding.",
};

export default function ProfessionalDetailsPage() {
  return <ProfessionalDetailsForm />;
}