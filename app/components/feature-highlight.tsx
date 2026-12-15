import type { LucideIcon } from "lucide-react";

type FeatureHighlightProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
};

export function FeatureHighlight({
  icon: Icon,
  title,
  description,
  className = "",
}: FeatureHighlightProps) {
  return (
    <li className={`flex gap-4 ${className}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-speed-border bg-speed-bg text-speed-primary">
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
      </span>
      <div>
        <h3 className="text-[15px] font-semibold tracking-tight text-speed-text">
          {title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-speed-text-secondary">
          {description}
        </p>
      </div>
    </li>
  );
}