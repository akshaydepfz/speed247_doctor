import type { Metadata } from "next";
import { PersonalDetailsForm } from "@/app/components/onboarding/personal-details-form";

export const metadata: Metadata = {
  title: "Personal information | Speed 24/7 Doctor Portal",
  description:
    "Complete your personal profile as part of Speed 24/7 doctor onboarding.",
};

export default function PersonalDetailsPage() {
  return <PersonalDetailsForm />;
}