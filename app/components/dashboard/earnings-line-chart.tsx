"use client";

import { useMemo } from "react";
import type { ChartPoint } from "@/lib/dashboard/mock-earnings-data";

export function EarningsLineChart({ points = [] }: { points?: ChartPoint[] }) {
  const chart = useMemo(() => buildChartGeometry(points), [points]);

  if (points.length === 0) {
    return (
      <p className="flex h-44 items-center justify-center text-body-sm text-on-surface-variant">
        No paid visits in this period to chart yet.
      </p>
    );
  }

  return (
    <svg
      viewBox="0 0 640 170"
      className="h-44 w-full overflow-visible"
      role="img"
      aria-label="Earnings trend line chart"
    >
      {chart.gridLines}
      <path d={chart.areaPath} fill="#00A89A" fillOpacity="0.08" />
      <path
        d={chart.linePath}
        fill="none"
        stroke="#00A89A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {chart.labels}
    </svg>
  );
}

function buildChartGeometry(points: ChartPoint[]) {
  const paddingLeft = 36;
  const paddingRight = 24;
  const paddingTop = 20;
  const paddingBottom = 36;
  const width = 640;
  const height = 170;
  const innerWidth = width - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const values = points.map((point) => point.value);
  const maxValue = Math.max(...values, 1);
  const yTicks = [0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxValue * ratio));

  const gridLines = yTicks.map((tick, index) => {
    const y =
      paddingTop + innerHeight - (tick / maxValue) * innerHeight;
    return (
      <g key={`grid-${index}`}>
        <line
          x1={paddingLeft}
          y1={y}
          x2={width - paddingRight}
          y2={y}
          stroke="#E5ECEF"
          strokeWidth="1"
        />
        <text
          x={0}
          y={y + 4}
          fill="#66747E"
          fontFamily="Inter, sans-serif"
          fontSize="11"
        >
          ₹{formatCompact(tick)}
        </text>
      </g>
    );
  });

  const step =
    points.length > 1 ? innerWidth / (points.length - 1) : innerWidth;

  const coordinates = points.map((point, index) => {
    const x = paddingLeft + step * index;
    const y =
      paddingTop +
      innerHeight -
      (point.value / maxValue) * innerHeight;
    return { x, y, label: point.label };
  });

  const linePath = coordinates
    .map((coord, index) => `${index === 0 ? "M" : "L"} ${coord.x} ${coord.y}`)
    .join(" ");

  const areaPath = `${linePath} L ${coordinates[coordinates.length - 1]?.x ?? paddingLeft} ${
    paddingTop + innerHeight
  } L ${coordinates[0]?.x ?? paddingLeft} ${paddingTop + innerHeight} Z`;

  const labels = coordinates.map((coord, index) => (
    <text
      key={`label-${index}`}
      x={coord.x}
      y={height - 8}
      textAnchor="middle"
      fill="#66747E"
      fontFamily="Inter, sans-serif"
      fontSize="11"
    >
      {coord.label}
    </text>
  ));

  return { gridLines, linePath, areaPath, labels };
}

function formatCompact(value: number): string {
  if (value >= 100_000) return `${Math.round(value / 1000)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  return String(value);
}