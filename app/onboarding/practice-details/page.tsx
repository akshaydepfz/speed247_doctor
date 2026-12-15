import type { Metadata } from "next";
import { PracticeDetailsForm } from "@/app/components/onboarding/practice-details-form";

export const metadata: Metadata = {
  title: "Practice details | Speed 24/7 Doctor Portal",
  description: "Share how and where you practice medicine.",
};

export default function PracticeDetailsPage() {
  return <PracticeDetailsForm />;
}