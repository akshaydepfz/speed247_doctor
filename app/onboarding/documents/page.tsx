import type { Metadata } from "next";
import { DocumentsOnboardingForm } from "@/app/components/onboarding/documents-onboarding-form";

export const metadata: Metadata = {
  title: "Documents | Speed 24/7 Doctor Portal",
  description:
    "Upload medical certificates and registration documents for Speed 24/7 verification.",
};

export default function DocumentsPage() {
  return <DocumentsOnboardingForm />;
}