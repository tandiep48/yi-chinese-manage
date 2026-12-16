// lib/trainerRecord/activity.ts
// Date ranges, labels and axis ticks for the manage trainer-activity charts.

import type { ActivityPeriod } from "@/lib/types/trainerRecord";

// Local calendar date; toISOString() would shift it to UTC.
export function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// The last 30 days, 12 weeks or 12 months up to today, starting on a whole bucket.
export function defaultRange(period: ActivityPeriod, nowMs: number) {
  const today = new Date(nowMs);
  const [y, m, d] = [today.getFullYear(), today.getMonth(), today.getDate()];
  const sinceMonday = (today.getDay() + 6) % 7;
  const from = {
    day: new Date(y, m, d - 29),
    week: new Date(y, m, d - sinceMonday - 11 * 7),
    month: new Date(y, m - 11, 1),
  }[period];
  return { date_from: isoDate(from), date_to: isoDate(today) };
}

export function bucketLabel(date: string, period: ActivityPeriod): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    month: "short",
    ...(period === "month" ? { year: "numeric" } : { day: "numeric" }),
  });
}

export function toMinutes(ms: number): number {
  return Math.round(ms / 60_000);
}

export function durationLabel(ms: number): string {
  const minutes = toMinutes(ms);
  return minutes < 60 ? `${minutes} min` : `${(minutes / 60).toFixed(1)} h`;
}

// Whole-number ticks from 0 to just past `max`, in steps of 1, 2 or 5 × 10ⁿ.
export function axisTicks(max: number): number[] {
  const rough = Math.max(1, max / 4);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => s >= rough)!;
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
