import type { ReactNode } from "react";

type OnboardingMobileActionsProps = {
  children: ReactNode;
};

/**
 * Keeps onboarding primary actions visible on small viewports while the form scrolls.
 * Adds a scroll spacer on mobile so the last fields are not covered by the bar.
 */
export function OnboardingMobileActions({
  children,
}: OnboardingMobileActionsProps) {
  return (
    <>
      <div
        className="h-[calc(9.5rem+env(safe-area-inset-bottom,0px))] shrink-0 sm:hidden"
        aria-hidden
      />
      <div
        className={[
          "fixed inset-x-0 bottom-0 z-30 border-t border-speed-border bg-speed-bg/95 px-4 py-3 shadow-[0_-10px_30px_-16px_rgba(23,43,41,0.18)] backdrop-blur-md",
          "pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]",
          "sm:static sm:z-auto sm:border-t-0 sm:bg-transparent sm:px-0 sm:py-0 sm:shadow-none sm:backdrop-blur-none",
        ].join(" ")}
      >
        {children}
      </div>
    </>
  );
}