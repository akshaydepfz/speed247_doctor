"use client";

import { useMemo, useState } from "react";
import type { ChartGranularity, ChartPoint } from "@/lib/dashboard/mock-earnings-data";

export function RevenueTrendChart({
  dataByGranularity,
}: {
  dataByGranularity: Record<ChartGranularity, ChartPoint[]>;
}) {
  const [granularity, setGranularity] = useState<ChartGranularity>("daily");
  const [tooltip, setTooltip] = useState<{
    label: string;
    value: number;
    x: number;
    y: number;
  } | null>(null);

  const data = dataByGranularity[granularity] ?? [];
  const chart = useMemo(() => buildChartGeometry(data), [data]);

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:col-span-8 lg:p-gutter-lg">
      <div className="flex flex-col gap-gutter-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-headline-md font-semibold text-on-surface">
            Revenue Trend
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Physical clinic consultation revenue over time
          </p>
        </div>
        <div
          className="inline-flex items-center self-start rounded border border-outline bg-surface-container-low p-0.5"
          role="tablist"
          aria-label="Chart granularity"
        >
          {(["daily", "weekly", "monthly"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={granularity === value}
              onClick={() => setGranularity(value)}
              className={`rounded-sm px-3 py-1 text-label-sm font-medium capitalize ${
                granularity === value
                  ? "border border-outline bg-surface-container text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full">
        {tooltip ? (
          <div
            className="pointer-events-none absolute z-10 rounded bg-dark-teal px-2.5 py-1.5 text-label-sm font-medium text-white shadow-sm tabular-nums"
            style={{ left: `${tooltip.x}%`, top: `${tooltip.y}%` }}
          >
            {tooltip.label}: ₹{tooltip.value.toLocaleString("en-IN")}
          </div>
        ) : null}
        {data.length === 0 ? (
          <p className="flex h-60 items-center justify-center text-body-sm text-on-surface-variant">
            No paid visits in this period to chart yet.
          </p>
        ) : (
          <svg
            viewBox="0 0 720 240"
            className="h-60 w-full overflow-visible"
            role="img"
            aria-label="Clinic consultation revenue trend chart"
          >
            {chart.gridLines}
            <polyline
              fill="none"
              stroke="#2C5364"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={chart.polyline}
            />
            {chart.points.map((point) => (
              <g key={`${point.label}-${point.x}`}>
                <text
                  x={point.x}
                  y={234}
                  textAnchor="middle"
                  fill="#66747E"
                  fontSize="11"
                  fontFamily="var(--font-inter), Inter, sans-serif"
                >
                  {point.label}
                </text>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={5}
                  fill="#00A89A"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  className="cursor-pointer"
                  onMouseEnter={() =>
                    setTooltip({
                      label: point.label,
                      value: point.value,
                      x: (point.x / 720) * 100,
                      y: Math.max(0, (point.y / 240) * 100 - 14),
                    })
                  }
                  onMouseLeave={() => setTooltip(null)}
                />
              </g>
            ))}
          </svg>
        )}
      </div>
    </section>
  );
}

function buildChartGeometry(data: ChartPoint[]) {
  if (data.length === 0) {
    return { gridLines: [], points: [], polyline: "" };
  }
  const maxVal = Math.max(...data.map((d) => d.value), 1) * 1.15;
  const w = 720;
  const h = 210;
  const padL = 52;
  const padR = 20;
  const padT = 16;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const gridLines = [];
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    const val = Math.round(maxVal * (1 - i / 4));
    gridLines.push(
      <line
        key={`grid-${i}`}
        x1={padL}
        y1={y}
        x2={w - padR}
        y2={y}
        stroke="#E5ECEF"
        strokeWidth={1}
      />,
      <text
        key={`label-${i}`}
        x={padL - 8}
        y={y + 4}
        textAnchor="end"
        fill="#66747E"
        fontSize="11"
        fontFamily="var(--font-inter), Inter, sans-serif"
      >
        ₹{val.toLocaleString("en-IN")}
      </text>,
    );
  }

  const points = data.map((d, i) => {
    const x = padL + (plotW * i) / Math.max(1, data.length - 1);
    const y = padT + plotH * (1 - d.value / maxVal);
    return { x, y, label: d.label, value: d.value };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return { gridLines, points, polyline };
}