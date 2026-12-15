"use client";

import Link from "next/link";
import {
  ONBOARDING_STEPS,
  getStepIndex,
  type OnboardingWizardStepKey,
} from "@/lib/onboarding/onboarding-steps";
import type { StepStatus } from "@/lib/onboarding/onboarding-persistence";

type OnboardingStepperProps = {
  currentStep: OnboardingWizardStepKey;
  steps: Record<string, StepStatus>;
};

export function OnboardingStepper({
  currentStep,
  steps,
}: OnboardingStepperProps) {
  const activeIndex = getStepIndex(currentStep);

  return (
    <nav aria-label="Registration progress" className="mt-6">
      <ol className="flex flex-wrap gap-2 sm:gap-3">
        {ONBOARDING_STEPS.map((step, index) => {
          const status = steps[step.key] ?? "upcoming";
          const isCurrent = step.key === currentStep;
          const isComplete = status === "completed" || index < activeIndex;
          const isClickable = isComplete && !isCurrent;

          const pillClass = [
            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            isCurrent
              ? "border-[#1e3a5f] bg-[#1e3a5f] text-white shadow-sm"
              : isComplete
                ? "border-speed-primary/30 bg-speed-mint/50 text-speed-primary-deep"
                : "border-speed-border bg-speed-white text-speed-text-secondary",
          ].join(" ");

          const content = (
            <>
              <span
                className={[
                  "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold",
                  isCurrent
                    ? "bg-white/15 text-white"
                    : isComplete
                      ? "bg-speed-primary/10 text-speed-primary-deep"
                      : "bg-speed-bg text-speed-text-secondary",
                ].join(" ")}
                aria-hidden
              >
                {index + 1}
              </span>
              <span className="hidden sm:inline">{step.label}</span>
            </>
          );

          return (
            <li key={step.key}>
              {isClickable ? (
                <Link href={step.path} className={pillClass}>
                  {content}
                </Link>
              ) : (
                <span
                  className={pillClass}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-speed-text-secondary sm:hidden">
        Step {activeIndex + 1} of {ONBOARDING_STEPS.length}:{" "}
        {ONBOARDING_STEPS[activeIndex]?.label}
      </p>
    </nav>
  );
}