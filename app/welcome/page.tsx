import { BrandLogo } from "../components/brand-logo";
import { FeatureHighlight } from "../components/feature-highlight";
import { AuthPanel } from "../components/auth-panel";
import { BriefcaseMedical, CalendarClock, UserCircle2 } from "lucide-react";

const features = [
  {
    icon: CalendarClock,
    title: "Smart Appointment Management",
    description:
      "Manage patient bookings and consultations from one place.",
  },
  {
    icon: UserCircle2,
    title: "Professional Profile",
    description:
      "Build your presence and help patients discover your expertise.",
  },
  {
    icon: BriefcaseMedical,
    title: "Practice Management",
    description:
      "Control your availability, consultation hours and fees.",
  },
] as const;

export default function WelcomePage() {
  return (
    <div className="flex min-h-dvh flex-col lg:min-h-screen lg:flex-row">
      <section
        className="relative hidden flex-col bg-speed-white lg:flex lg:w-[58%] lg:min-h-screen lg:overflow-hidden"
        aria-labelledby="welcome-headline"
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_0%_0%,var(--speed-mint)_0%,transparent_55%)] opacity-90"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-24 top-1/3 h-64 w-64 rounded-full bg-speed-mint/40 blur-3xl"
          aria-hidden
        />

        <header className="app-screen-header">
          <BrandLogo className="animate-fade-in-up" />
          <span className="animate-fade-in-up animation-delay-100 mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-speed-text-secondary">
            Doctor Portal
          </span>
        </header>

        <div className="relative z-10 flex flex-1 flex-col justify-center px-4 pb-8 pt-8 sm:px-6 sm:pt-10 md:px-8 lg:px-12 lg:pb-10 lg:pt-12">
          <div className="max-w-xl">
            <h2
              id="welcome-headline"
              className="animate-fade-in-up text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-speed-text sm:text-[2rem] md:text-[2.35rem] lg:text-[2.5rem]"
            >
              Better care starts with better connections.
            </h2>
            <p className="animate-fade-in-up animation-delay-100 mt-4 text-base leading-relaxed text-speed-text-secondary sm:text-[17px]">
              Your dedicated space to manage appointments, connect with
              patients and grow your medical practice.
            </p>

            <ul className="mt-8 space-y-6 sm:mt-10">
              {features.map((feature, index) => (
                <FeatureHighlight
                  key={feature.title}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                  className={[
                    "animate-fade-in-up",
                    index === 0 && "animation-delay-200",
                    index === 1 && "animation-delay-300",
                    index === 2 && "animation-delay-400",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
              ))}
            </ul>
          </div>

          <p className="animate-fade-in animation-delay-400 mt-auto pt-10 text-sm text-speed-text-secondary lg:pt-16">
            Trusted healthcare technology for modern medical professionals.
          </p>
        </div>
      </section>

      <section
        className="flex min-h-dvh flex-1 flex-col justify-center gap-5 px-4 py-8 sm:px-6 sm:py-10 lg:w-[42%] lg:min-h-screen lg:justify-stretch lg:gap-0 lg:border-l lg:border-speed-border lg:px-0 lg:py-0"
        aria-label="Authentication"
      >
        <header className="flex w-full max-w-lg shrink-0 items-start justify-between gap-3 self-center lg:hidden">
          <BrandLogo />
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-speed-text-secondary">
            Doctor Portal
          </span>
        </header>

        <div className="mx-auto flex w-full max-w-lg flex-col lg:max-w-none lg:flex-1">
          <div className="flex flex-col rounded-2xl border border-speed-border bg-speed-white/90 shadow-[0_8px_30px_-12px_rgba(23,43,41,0.08)] lg:min-h-full lg:flex-1 lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none">
            <AuthPanel />
          </div>
        </div>
      </section>
    </div>
  );
}