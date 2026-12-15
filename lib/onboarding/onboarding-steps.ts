export const ONBOARDING_STEPS = [
  {
    key: "personalInformation",
    label: "Personal",
    path: "/onboarding/personal-details",
  },
  {
    key: "medicalRegistration",
    label: "Medical reg.",
    path: "/onboarding/medical-registration",
  },
  {
    key: "professionalDetails",
    label: "Professional",
    path: "/onboarding/professional-details",
  },
  {
    key: "practiceDetails",
    label: "Practice",
    path: "/onboarding/practice-details",
  },
  {
    key: "documents",
    label: "Documents",
    path: "/onboarding/documents",
  },
  {
    key: "reviewSubmit",
    label: "Review",
    path: "/onboarding/review",
  },
] as const;

export type OnboardingWizardStepKey = (typeof ONBOARDING_STEPS)[number]["key"];

export function getStepIndex(step: OnboardingWizardStepKey): number {
  return ONBOARDING_STEPS.findIndex((entry) => entry.key === step);
}