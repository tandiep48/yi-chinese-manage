"use client";

// components/page/student_progress/ActivityReport.tsx
// Totals, charts and table for one student's loaded activity.

import { bucketLabel, durationLabel, percent, toMinutes } from "@/lib/studentProgress/activity";
import type {
  Activity,
  ActivityItem,
  ActivityMeasures,
  ActivityPeriod,
} from "@/lib/types/studentProgress";
import { ColumnChart, type ChartSeries } from "./ColumnChart";
import { Card, Empty, Stats } from "./ui";

const SOURCES = ["vocab", "lesson", "practice", "competition"] as const;

// Checked as a set for colour-blind separation and contrast; keep the order.
const ANSWERS: ChartSeries[] = [
  { name: "Vocab trainer", color: "bg-indigo-600" },
  { name: "Lesson trainer", color: "bg-teal-600" },
  { name: "HSK practice", color: "bg-amber-600" },
  { name: "Competition", color: "bg-pink-600" },
];
const STUDY: ChartSeries[] = [{ name: "minutes", color: "bg-indigo-600" }];

const HEADERS = [
  "Date", "Vocab", "Lesson", "Practice", "Competition", "Correct", "Study time", "Active days",
];

const bySource = (m: ActivityMeasures) => SOURCES.map((source) => m[source]);
const answerCount = (m: ActivityMeasures) => bySource(m).reduce((a, b) => a + b, 0);

export function ActivityReport({ data, period }: { data: Activity; period: ActivityPeriod }) {
  const { totals, items } = data;
  const answers = answerCount(totals);

  if (answers === 0) {
    return (
      <Card>
        <Empty>No activity in this date range.</Empty>
      </Card>
    );
  }

  const columns = (values: (item: ActivityItem) => number[]) =>
    items.map((item) => ({
      key: item.date,
      label: bucketLabel(item.date, period),
      values: values(item),
    }));

  return (
    <div className="space-y-4">
      <Stats
        items={[
          { label: "Answers", value: answers },
          { label: "Correct", value: percent(totals.correct, answers) },
          { label: "Study time", value: durationLabel(totals.study_ms) },
          { label: "Active days", value: totals.active_days },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ColumnChart title="Answers" series={ANSWERS} columns={columns(bySource)} />
        <ColumnChart
          title="Study time (minutes)"
          series={STUDY}
          columns={columns((i) => [toMinutes(i.study_ms)])}
        />
      </div>

      <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">
          Show as table
        </summary>
        <div className="mt-4 max-h-96 overflow-auto">
          <table className="w-full text-right text-sm tabular-nums text-slate-700">
            <thead className="text-xs text-slate-500">
              <tr>
                {HEADERS.map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold first:text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.date} className="border-t border-slate-100">
                  <th className="whitespace-nowrap px-3 py-2 text-left font-medium">
                    {bucketLabel(item.date, period)}
                  </th>
                  {SOURCES.map((source) => (
                    <td key={source} className="px-3 py-2">{item[source].toLocaleString("en")}</td>
                  ))}
                  <td className="px-3 py-2">{percent(item.correct, answerCount(item))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{durationLabel(item.study_ms)}</td>
                  <td className="px-3 py-2">{item.active_days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
