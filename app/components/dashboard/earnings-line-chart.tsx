export function EarningsLineChart() {
  return (
    <svg
      viewBox="0 0 640 170"
      className="h-44 w-full overflow-visible"
      role="img"
      aria-label="Earnings trend line chart"
    >
      <line x1="36" y1="20" x2="624" y2="20" stroke="#E5ECEF" strokeWidth="1" />
      <line x1="36" y1="58" x2="624" y2="58" stroke="#E5ECEF" strokeWidth="1" />
      <line x1="36" y1="96" x2="624" y2="96" stroke="#E5ECEF" strokeWidth="1" />
      <line x1="36" y1="134" x2="624" y2="134" stroke="#E5ECEF" strokeWidth="1" />

      <text x="0" y="24" fill="#66747E" fontFamily="Inter, sans-serif" fontSize="11">
        $16k
      </text>
      <text x="0" y="62" fill="#66747E" fontFamily="Inter, sans-serif" fontSize="11">
        $12k
      </text>
      <text x="0" y="100" fill="#66747E" fontFamily="Inter, sans-serif" fontSize="11">
        $8k
      </text>
      <text x="0" y="138" fill="#66747E" fontFamily="Inter, sans-serif" fontSize="11">
        $4k
      </text>

      <path
        d="M 48 112 L 144 98 L 240 86 L 336 92 L 432 64 L 528 48 L 616 32 L 616 134 L 48 134 Z"
        fill="#00A89A"
        fillOpacity="0.08"
      />
      <path
        d="M 48 112 L 144 98 L 240 86 L 336 92 L 432 64 L 528 48 L 616 32"
        fill="none"
        stroke="#00A89A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {[
        [48, 112],
        [144, 98],
        [240, 86],
        [336, 92],
        [432, 64],
        [528, 48],
      ].map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="3.5"
          fill="#FFFFFF"
          stroke="#00A89A"
          strokeWidth="2"
        />
      ))}
      <circle
        cx="616"
        cy="32"
        r="4"
        fill="#00A89A"
        stroke="#FFFFFF"
        strokeWidth="2"
      />

      {[
        ["48", "Jun"],
        ["144", "Jul"],
        ["240", "Aug"],
        ["336", "Sep"],
        ["432", "Oct"],
        ["528", "Nov"],
        ["616", "Dec"],
      ].map(([x, label]) => (
        <text
          key={label}
          x={x}
          y="156"
          fill="#66747E"
          fontFamily="Inter, sans-serif"
          fontSize="11"
          textAnchor="middle"
        >
          {label}
        </text>
      ))}
    </svg>
  );
}