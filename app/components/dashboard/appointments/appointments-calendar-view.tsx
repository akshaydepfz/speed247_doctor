"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PanelAppointment } from "@/lib/dashboard/mock-appointments-data";

type CalendarBlock = {
  aptId: string;
  label: string;
  sublabel: string;
  variant: "secondary" | "success" | "warning" | "primary";
};

const TIME_ROWS = ["09:00 AM", "11:00 AM", "01:00 PM", "03:00 PM"] as const;

const COLUMN_BLOCKS: Record<string, Record<number, CalendarBlock>> = {
  "Thu 17": {
    2: {
      aptId: "APT-2026-835",
      label: "Sofia Okafor",
      sublabel: "02:00 PM · Completed",
      variant: "secondary",
    },
  },
  "Fri 18 (Today)": {
    0: {
      aptId: "APT-2026-841",
      label: "Elena Martinez",
      sublabel: "08:45 AM · Completed",
      variant: "secondary",
    },
    1: {
      aptId: "APT-2026-843",
      label: "Marcus Vance",
      sublabel: "11:15 AM · Video",
      variant: "success",
    },
    2: {
      aptId: "APT-2026-844",
      label: "Priya Nair",
      sublabel: "01:45 PM · Pending",
      variant: "warning",
    },
    3: {
      aptId: "APT-2026-845",
      label: "David Kowalski",
      sublabel: "03:00 PM · Video",
      variant: "success",
    },
  },
  "Sat 19": {
    0: {
      aptId: "APT-2026-847",
      label: "Hannah Al-Mansoor",
      sublabel: "09:00 AM · In-clinic",
      variant: "success",
    },
    1: {
      aptId: "APT-2026-848",
      label: "Robert Lin",
      sublabel: "10:30 AM · Pending",
      variant: "warning",
    },
  },
  "Sun 20": {
    2: {
      aptId: "APT-2026-852",
      label: "Yuki Morita",
      sublabel: "01:00 PM · Pending",
      variant: "warning",
    },
  },
  "Mon 21": {
    0: {
      aptId: "APT-2026-850",
      label: "Nadia Vance",
      sublabel: "09:15 AM · Rescheduled",
      variant: "primary",
    },
  },
};

const BLOCK_STYLES: Record<CalendarBlock["variant"], string> = {
  secondary:
    "bg-secondary-container border-secondary/20 text-on-secondary-container",
  success: "bg-success-container border-success/20 text-on-success-container",
  warning: "bg-warning-container border-warning/20 text-on-warning-container",
  primary: "bg-primary-container border-primary/20 text-on-primary-container",
};

type Props = {
  onSelect: (appointment: PanelAppointment | undefined, aptId: string) => void;
  resolveAppointment: (aptId: string) => PanelAppointment | undefined;
};

export function AppointmentsCalendarView({
  onSelect,
  resolveAppointment,
}: Props) {
  const columns = [
    { key: "Thu 17", count: "1", today: false },
    { key: "Fri 18 (Today)", count: "4", today: true },
    { key: "Sat 19", count: "2", today: false },
    { key: "Sun 20", count: "1", today: false },
    { key: "Mon 21", count: "1", today: false },
  ];

  return (
    <section className="flex flex-col overflow-hidden rounded-md border border-outline bg-surface-container">
      <header className="flex flex-col gap-gutter-md border-b border-outline p-gutter-md sm:flex-row sm:items-center sm:justify-between lg:px-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            aria-label="Previous period"
            className="flex h-8 w-8 items-center justify-center rounded border border-outline bg-surface-container text-on-surface-variant hover:bg-surface-container-low"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <h2 className="text-title-md font-semibold text-on-surface tabular-nums">
            Dec 14 – Dec 20, 2026
          </h2>
          <button
            type="button"
            aria-label="Next period"
            className="flex h-8 w-8 items-center justify-center rounded border border-outline bg-surface-container text-on-surface-variant hover:bg-surface-container-low"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div
          className="inline-flex items-center self-start rounded border border-outline bg-surface-container-low p-0.5"
          role="tablist"
          aria-label="Calendar granularity"
        >
          {["Day", "Week", "Month"].map((label) => (
            <button
              key={label}
              type="button"
              className={`rounded-sm px-3 py-1 text-label-sm font-semibold ${
                label === "Week"
                  ? "border border-outline bg-surface-container text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="overflow-x-auto">
        <div className="grid min-w-[760px] grid-cols-6 divide-x divide-outline">
          <div className="bg-surface-container-low">
            <div className="flex h-12 items-center border-b border-outline px-3 text-label-sm font-semibold text-on-surface-variant">
              Time
            </div>
            {TIME_ROWS.map((time) => (
              <div
                key={time}
                className="h-20 border-b border-outline px-3 py-2 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums last:border-b-0"
              >
                {time}
              </div>
            ))}
          </div>

          {columns.map((column) => (
            <div key={column.key} className={column.today ? "bg-surface-container-low/40" : ""}>
              <div
                className={`flex h-12 items-center justify-between border-b border-outline px-3 text-label-sm font-semibold ${
                  column.today ? "text-primary" : "text-on-surface"
                }`}
              >
                <span>{column.key}</span>
                {column.today ? (
                  <span className="rounded-full bg-primary-container px-1.5 py-0.5 text-on-primary-container tabular-nums">
                    {column.count}
                  </span>
                ) : (
                  <span className="text-on-surface-variant">{column.count}</span>
                )}
              </div>
              {TIME_ROWS.map((_, rowIndex) => {
                const block = COLUMN_BLOCKS[column.key]?.[rowIndex];
                return (
                  <div
                    key={`${column.key}-${rowIndex}`}
                    className="h-20 border-b border-outline p-1.5 last:border-b-0"
                  >
                    {block ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSelect(resolveAppointment(block.aptId), block.aptId)
                        }
                        className={`h-full w-full rounded border p-2 text-left transition-colors hover:opacity-95 ${BLOCK_STYLES[block.variant]}`}
                      >
                        <div className="truncate text-label-sm font-medium">
                          {block.label}
                        </div>
                        <div className="text-body-sm opacity-80 tabular-nums">
                          {block.sublabel}
                        </div>
                      </button>
                    ) : rowIndex === 0 && column.key === "Thu 17" ? (
                      <button
                        type="button"
                        className="h-full w-full rounded border border-dashed border-outline px-2 py-1 text-left text-label-sm font-medium text-on-surface-variant transition-colors hover:border-secondary-mint hover:bg-secondary-container/30"
                      >
                        + Available
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}