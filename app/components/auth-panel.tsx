import Link from "next/link";
import { ArrowRight } from "lucide-react";

const footerLinks = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Help & Support", href: "/support" },
] as const;

export function AuthPanel() {
  return (
    <div className="flex flex-col px-4 py-6 sm:px-8 sm:py-8 lg:min-h-full lg:flex-1 lg:justify-center lg:px-14 lg:py-12 xl:px-16">
      <div className="mx-auto w-full max-w-[380px] animate-fade-in-up animation-delay-200">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-speed-primary">
          Welcome to Speed 24/7
        </p>
        <h1 className="mt-2 text-xl font-semibold leading-snug tracking-tight text-speed-text sm:mt-4 sm:text-[1.75rem] sm:leading-tight md:text-[2rem]">
          <span className="lg:hidden">Your doctor workspace</span>
          <span className="hidden lg:inline">
            Welcome to your professional workspace.
          </span>
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-speed-text-secondary sm:mt-3 sm:text-[15px]">
          <span className="lg:hidden">
            Register or sign in to manage your practice.
          </span>
          <span className="hidden lg:inline">
            Join our growing healthcare network or access your existing doctor
            account.
          </span>
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:mt-8">
          <Link
            href="/register"
            className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-speed-primary-deep px-5 text-[15px] font-medium text-speed-white shadow-sm transition-all duration-200 hover:bg-speed-primary hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 active:scale-[0.99]"
          >
            Register as a Doctor
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2}
              aria-hidden
            />
          </Link>
          <Link
            href="/login"
            className="flex h-12 w-full items-center justify-center rounded-lg border border-speed-border bg-speed-white px-5 text-[15px] font-medium text-speed-primary transition-all duration-200 hover:border-speed-primary/30 hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 active:scale-[0.99]"
          >
            Login to your Account
          </Link>
        </div>

        <p className="mt-4 hidden text-center text-sm text-speed-text-secondary sm:mt-6 sm:block">
          New to Speed 24/7?{" "}
          <Link
            href="/register"
            className="rounded-sm font-medium text-speed-primary underline-offset-4 transition-colors hover:text-speed-primary-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2"
          >
            Create your professional account.
          </Link>
        </p>
      </div>

      <footer className="mx-auto mt-5 w-full max-w-[380px] border-t border-speed-border pt-4 sm:mt-8 lg:mt-12 lg:pt-6">
        <nav
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          aria-label="Legal and support"
        >
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-sm text-xs text-speed-text-secondary transition-colors hover:text-speed-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}