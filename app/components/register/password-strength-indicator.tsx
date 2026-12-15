import {
  getPasswordStrength,
  type PasswordStrengthLevel,
} from "@/lib/password-strength";

type PasswordStrengthIndicatorProps = {
  password: string;
};

const segmentActiveClass: Record<PasswordStrengthLevel, string> = {
  empty: "bg-speed-border",
  weak: "bg-speed-primary-deep/35",
  fair: "bg-speed-primary/45",
  good: "bg-speed-primary/70",
  strong: "bg-speed-primary",
};

function activeSegments(level: PasswordStrengthLevel): number {
  switch (level) {
    case "empty":
      return 0;
    case "weak":
      return 1;
    case "fair":
      return 2;
    case "good":
      return 3;
    case "strong":
      return 4;
    default:
      return 0;
  }
}

export function PasswordStrengthIndicator({
  password,
}: PasswordStrengthIndicatorProps) {
  const strength = getPasswordStrength(password);
  const filled = activeSegments(strength.level);

  const showMeter = password.length > 0;

  return (
    <div className="min-h-[2.75rem] space-y-2" aria-live="polite" aria-atomic="true">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-speed-text-secondary">
          Password strength
        </span>
        <span className="text-xs font-semibold text-speed-text">
          {strength.label}
        </span>
      </div>
      <div
        className="flex gap-1.5"
        role="meter"
        aria-valuenow={filled}
        aria-valuemin={0}
        aria-valuemax={4}
        aria-label={`Password strength: ${strength.label}`}
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              showMeter && index < filled
                ? segmentActiveClass[strength.level]
                : "bg-speed-border"
            }`}
          />
        ))}
      </div>
    </div>
  );
}