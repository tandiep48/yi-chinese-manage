// components/page/student_progress/StudentResults.tsx
// What one student has achieved: HSK levels, lessons, accuracy per area and games.

import { dateLabel, durationLabel, lessonLabel, percent } from "@/lib/studentProgress/activity";
import type { StudentProgress } from "@/lib/types/studentProgress";
import { Card, Empty, Meter, Section, Stats, tdCls, thCls } from "./ui";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function LevelProgress({ levels }: Pick<StudentProgress, "levels">) {
  return (
    <Section title="Progress by HSK level">
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-140">
            <thead>
              <tr>
                <th className={`${thCls} w-24`}>Level</th>
                <th className={thCls}>Words learned</th>
                <th className={thCls}>Lesson parts done</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {levels.map((l) => (
                <tr key={l.level}>
                  <th className={`${tdCls} text-left font-medium`}>HSK {l.level}</th>
                  <td className={tdCls}>
                    <Meter label={`HSK ${l.level} words learned`} done={l.word_done} total={l.word_total} />
                  </td>
                  <td className={tdCls}>
                    <Meter label={`HSK ${l.level} lesson parts done`} done={l.lesson_done} total={l.lesson_total} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Section>
  );
}

export function LessonProgress({
  lessons,
  milestone_steps: steps,
  current_lesson: current,
}: Pick<StudentProgress, "lessons" | "milestone_steps" | "current_lesson">) {
  return (
    <Section title="Lessons and milestones">
      {current && (
        <p className="text-sm text-slate-600">
          Current lesson: <strong className="font-semibold text-slate-800">{lessonLabel(current.lesson_id)}</strong>
          {current.title && ` (${current.title})`}, opened {dateLabel(current.updated_at)}
        </p>
      )}
      <Card>
        {lessons.length === 0 ? (
          <Empty>No lesson started yet.</Empty>
        ) : (
          <div className="max-h-112 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-white">
                <tr>
                  {["Lesson", "Milestone steps", "Completed", "Best score", "Trainer answers", "Correct", "Last studied"].map(
                    (h) => <th key={h} className={thCls}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lessons.map((l) => (
                  <tr key={l.lesson_id}>
                    <td className={tdCls}>
                      <span className="whitespace-nowrap font-medium text-slate-800">{lessonLabel(l.lesson_id)}</span>
                      {l.title && <span className="block text-xs text-slate-500">{l.title}</span>}
                    </td>
                    <td className={`${tdCls} tabular-nums`}>{l.steps_done} / {steps}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>{l.completed_at ? dateLabel(l.completed_at) : "–"}</td>
                    <td className={`${tdCls} tabular-nums`}>{l.score_pct === null ? "–" : `${l.score_pct}%`}</td>
                    <td className={`${tdCls} tabular-nums`}>{l.answers.toLocaleString("en")}</td>
                    <td className={`${tdCls} tabular-nums`}>{percent(l.correct, l.answers)}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>{l.last_at ? dateLabel(l.last_at) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Section>
  );
}

interface AccuracyRow {
  name: string;
  answers: number;
  correct: number;
  study_ms: number;
}

function AccuracyCard({ title, rows }: { title: string; rows: AccuracyRow[] }) {
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <Empty>No answers yet.</Empty>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="mb-1 flex justify-between gap-3 text-sm text-slate-700">
                <span>{r.name}</span>
                <span className="text-xs text-slate-500">{durationLabel(r.study_ms)}</span>
              </div>
              <Meter label={`${title}: ${r.name} correct answers`} done={r.correct} total={r.answers} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function AnswerResults({
  vocab_trainer,
  lesson_trainer,
  practice,
}: Pick<StudentProgress, "vocab_trainer" | "lesson_trainer" | "practice">) {
  const byMode = (rows: StudentProgress["vocab_trainer"]) =>
    rows.map((r) => ({ ...r, name: capitalize(r.mode) }));

  return (
    <Section title="Correct answers">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <AccuracyCard title="Vocab trainer" rows={byMode(vocab_trainer)} />
        <AccuracyCard title="Lesson trainer" rows={byMode(lesson_trainer)} />
        <AccuracyCard
          title="HSK practice"
          rows={practice.map((r) => ({ ...r, name: `${capitalize(r.category)}, ${r.skill}` }))}
        />
      </div>
    </Section>
  );
}

export function CompetitionResults({ competition: c }: Pick<StudentProgress, "competition">) {
  return (
    <Section title="Competition">
      {c.games === 0 ? (
        <Card><Empty>No competition games yet.</Empty></Card>
      ) : (
        <>
          <Stats
            items={[
              { label: "Games played", value: c.games },
              { label: "Games against others", value: c.games_against_others },
              { label: "Wins against others", value: c.wins },
              { label: "Total points", value: c.points },
            ]}
          />
          <Card title={c.recent.length < c.games ? `Latest ${c.recent.length} games` : "Games"}>
            <div className="max-h-80 overflow-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-white">
                  <tr>
                    {["Date", "Type", "Level", "Points", "Rank"].map((h) => (
                      <th key={h} className={thCls}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {c.recent.map((g) => (
                    <tr key={g.session_id}>
                      <td className={`${tdCls} whitespace-nowrap`}>{g.finished_at ? dateLabel(g.finished_at) : "–"}</td>
                      <td className={tdCls}>{capitalize(g.category)}</td>
                      <td className={tdCls}>{g.level}</td>
                      <td className={`${tdCls} tabular-nums`}>{g.points.toLocaleString("en")}</td>
                      <td className={tdCls}>{g.players > 1 ? `${g.rank ?? "–"} of ${g.players}` : "Played alone"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </Section>
  );
}
