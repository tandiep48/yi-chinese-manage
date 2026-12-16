"use client";

// components/page/trainer_record/ActivityReport.tsx
// Totals, charts and table for one loaded trainer-activity result.

import { bucketLabel, durationLabel, toMinutes } from "@/lib/trainerRecord/activity";
import type { Activity, ActivityItem, ActivityPeriod } from "@/lib/types/trainerRecord";
import { ColumnChart, type ChartSeries } from "./ColumnChart";

const ANSWERS: ChartSeries[] = [
  { name: "Vocab trainer", color: "bg-indigo-600" },
  { name: "Lesson trainer", color: "bg-teal-600" },
];
const STUDY: ChartSeries[] = [{ name: "minutes", color: "bg-indigo-600" }];
const LEARNERS: ChartSeries[] = [{ name: "learners", color: "bg-indigo-600" }];

function accuracy(m: Pick<ActivityItem, "vocab_answers" | "lesson_answers" | "correct_answers">) {
  const answers = m.vocab_answers + m.lesson_answers;
  return answers ? `${Math.round((m.correct_answers / answers) * 100)}%` : "–";
}

export function ActivityReport({ data, period }: { data: Activity; period: ActivityPeriod }) {
  const { totals, items } = data;
  const answers = totals.vocab_answers + totals.lesson_answers;

  if (answers === 0) {
    return (
      <p className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-500">
        No trainer answers in this date range.
      </p>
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
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Answers" value={answers.toLocaleString("en")} />
        <Stat label="Correct" value={accuracy(totals)} />
        <Stat label="Study time" value={durationLabel(totals.study_ms)} />
        <Stat label="Active learners" value={totals.active_learners.toLocaleString("en")} />
      </dl>

      <ColumnChart
        title="Answers"
        series={ANSWERS}
        columns={columns((i) => [i.vocab_answers, i.lesson_answers])}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ColumnChart
          title="Study time (minutes)"
          series={STUDY}
          columns={columns((i) => [toMinutes(i.study_ms)])}
        />
        <ColumnChart
          title="Active learners"
          series={LEARNERS}
          columns={columns((i) => [i.active_learners])}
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
                {["Date", "Vocab", "Lesson", "Correct", "Study time", "Learners"].map((h) => (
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
                  <td className="px-3 py-2">{item.vocab_answers.toLocaleString("en")}</td>
                  <td className="px-3 py-2">{item.lesson_answers.toLocaleString("en")}</td>
                  <td className="px-3 py-2">{accuracy(item)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{durationLabel(item.study_ms)}</td>
                  <td className="px-3 py-2">{item.active_learners}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold text-slate-800">{value}</dd>
    </div>
  );
}
