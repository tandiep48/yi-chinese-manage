"use client";

// components/page/student_progress/ActivityFilters.tsx
// The one filter row above the student-activity charts.

import type { ActivityPeriod, ActivityQuery } from "@/lib/types/studentProgress";

const PERIODS: { value: ActivityPeriod; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

const controlCls =
  "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 " +
  "focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all";

const labelCls = "inline-flex items-center gap-2 text-xs font-semibold text-slate-600";

interface ActivityFiltersProps {
  query: ActivityQuery;
  onPeriod: (period: ActivityPeriod) => void;
  onDate: (field: "date_from" | "date_to", value: string) => void;
  onIncludeOld: (include: boolean) => void;
}

export function ActivityFilters({ query, onPeriod, onDate, onIncludeOld }: ActivityFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <label className={labelCls}>
        Show
        <select
          value={query.period}
          onChange={(e) => onPeriod(e.target.value as ActivityPeriod)}
          className={controlCls}
        >
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </label>
      <label className={labelCls}>
        From
        <input
          type="date"
          value={query.date_from}
          onChange={(e) => onDate("date_from", e.target.value)}
          className={controlCls}
        />
      </label>
      <label className={labelCls}>
        To
        <input
          type="date"
          value={query.date_to}
          onChange={(e) => onDate("date_to", e.target.value)}
          className={controlCls}
        />
      </label>
      <label className={labelCls}>
        <input
          type="checkbox"
          checked={query.include_old}
          onChange={(e) => onIncludeOld(e.target.checked)}
          className="h-4 w-4 accent-indigo-500"
        />
        Include old data
      </label>
    </div>
  );
}
