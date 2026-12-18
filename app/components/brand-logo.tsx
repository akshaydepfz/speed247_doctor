import Link from "next/link";

type BrandLogoProps = {
  className?: string;
  href?: string;
};

export function BrandLogo({ className = "", href = "/welcome" }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 rounded-sm ${className}`}
      aria-label="Speed 24/7 home"
    >
      <span
        className="flex h-9 w-9 items-center justify-center rounded-lg bg-speed-primary text-speed-white shadow-sm"
        aria-hidden
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 3L4 7.5V16.5L12 21L20 16.5V7.5L12 3Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12 8V16M9 10.5H15M9 13.5H15"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-semibold tracking-tight text-speed-text">
          Speed 24/7
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-speed-text-secondary">
          Healthcare
        </span>
      </span>
    </Link>
  );
}