export function PanelBrandIcon({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={className}
    >
      <path
        d="M12 4V20M4 12H20"
        stroke="#00FFC6"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="#00A89A"
        strokeWidth="1.6"
        strokeOpacity="0.6"
      />
    </svg>
  );
}