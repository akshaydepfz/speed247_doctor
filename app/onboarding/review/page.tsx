import type { Metadata } from "next";
import { ReviewSubmitForm } from "@/app/components/onboarding/review-submit-form";

export const metadata: Metadata = {
  title: "Review & submit | Speed 24/7 Doctor Portal",
  description:
    "Review and submit your Speed 24/7 doctor application for verification.",
};

export default function ReviewPage() {
  return <ReviewSubmitForm />;
}