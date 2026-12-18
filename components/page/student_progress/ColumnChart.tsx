"use client";

// components/page/student_progress/ColumnChart.tsx
// A small column chart over time, stacked when given several series. Hovering, or
// focusing it and pressing the arrow keys, shows every value of one column.

import { useState } from "react";
import { axisTicks } from "@/lib/studentProgress/activity";

export interface ChartSeries {
  name: string;
  color: string; // Tailwind background class
}

export interface ChartColumn {
  key: string;
  label: string;
  values: number[]; // one per series
}

interface ColumnChartProps {
  title: string;
  series: ChartSeries[];
  columns: ChartColumn[];
}

const MAX_X_LABELS = 6;

export function ColumnChart({ title, series, columns }: ColumnChartProps) {
  const [active, setActive] = useState<number | null>(null);

  const totals = columns.map((c) => c.values.reduce((a, b) => a + b, 0));
  const ticks = axisTicks(Math.max(0, ...totals));
  const top = ticks[ticks.length - 1];
  const labelEvery = Math.ceil(columns.length / MAX_X_LABELS);
  const current = active === null ? undefined : columns[active];

  const move = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive((i) => Math.min(columns.length - 1, Math.max(0, (i ?? -1) + step)));
  };

  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-sm font-semibold text-slate-800">{title}</span>
        {series.length > 1 && (
          <span className="flex gap-4 text-xs text-slate-600">
            {series.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-sm ${s.color}`} aria-hidden />
                {s.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>

      <div className="flex gap-2">
        <div className="relative h-40 w-10 shrink-0 text-right text-[11px] tabular-nums text-slate-500" aria-hidden>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {tick.toLocaleString("en")}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div
            role="group"
            aria-label={`${title}. Use the left and right arrow keys to read each column.`}
            tabIndex={0}
            className="relative h-40 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400"
            onKeyDown={move}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-slate-100"
                style={{ bottom: `${(tick / top) * 100}%` }}
                aria-hidden
              />
            ))}

            <div className="absolute inset-0 flex" aria-hidden>
              {columns.map((column, i) => (
                <div
                  key={column.key}
                  data-testid="chart-column"
                  className={`flex min-w-0 flex-1 items-end justify-center px-px ${active === i ? "bg-slate-100" : ""}`}
                  onPointerEnter={() => setActive(i)}
                >
                  <div
                    className="flex w-full max-w-6 flex-col-reverse gap-0.5"
                    style={{ height: `${(totals[i] / top) * 100}%` }}
                  >
                    {column.values.map((value, s) =>
                      value > 0 ? (
                        <div
                          key={series[s].name}
                          className={`min-h-px last:rounded-t ${series[s].color}`}
                          style={{ flex: `${value} 1 0` }}
                        />
                      ) : null
                    )}
                  </div>
                </div>
              ))}
            </div>

            {current && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute top-0 z-10 w-max rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"
                style={tooltipPosition(active, columns.length)}
              >
                <p className="mb-1 text-slate-500">{current.label}</p>
                {series.map((s, i) => (
                  <p key={s.name} className="flex items-center gap-1.5 text-slate-500">
                    <span className={`h-0.5 w-3 ${s.color}`} aria-hidden />
                    <strong className="font-semibold text-slate-800">
                      {current.values[i].toLocaleString("en")}
                    </strong>
                    {s.name}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="mt-2 flex text-[11px] text-slate-500" aria-hidden>
            {columns.map((column, i) => (
              <span key={column.key} className="flex min-w-0 flex-1 justify-center">
                {i % labelEvery === 0 && <span className="whitespace-nowrap">{column.label}</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

// Beside the active column, on the side with more room, so it never leaves the chart.
function tooltipPosition(index: number, count: number): React.CSSProperties {
  return index < count / 2
    ? { left: `calc(${((index + 1) / count) * 100}% + 4px)` }
    : { right: `calc(${((count - index) / count) * 100}% + 4px)` };
}
