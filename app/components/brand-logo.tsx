import Link from "next/link";
import { SpeedLogoMark } from "./speed-logo-mark";

type BrandLogoProps = {
  className?: string;
  href?: string;
  showWordmark?: boolean;
  markSize?: number;
};

export function BrandLogo({
  className = "",
  href = "/welcome",
  showWordmark = true,
  markSize = 36,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 rounded-sm focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 focus-visible:outline-none ${className}`}
      aria-label="Speed 24/7 home"
    >
      <SpeedLogoMark size={markSize} priority className="shadow-sm" />
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-speed-text">
            Speed 24/7
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.14em] text-speed-text-secondary uppercase">
            Healthcare
          </span>
        </span>
      ) : null}
    </Link>
  );
}