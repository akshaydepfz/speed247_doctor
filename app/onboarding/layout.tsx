import { ActiveAccountRedirect } from "@/app/components/onboarding/active-account-redirect";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ActiveAccountRedirect>{children}</ActiveAccountRedirect>;
}