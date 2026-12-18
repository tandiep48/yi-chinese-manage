"use client";

// components/page/student_progress/StudentDetailPage.tsx
// One student's progress: key numbers, study activity, and results per area.

import Link from "next/link";
import { TopBar } from "@/components/layout/TopBar";
import { useStudentProgress } from "@/hooks/manage/useStudentProgress";
import { dateLabel, durationLabel } from "@/lib/studentProgress/activity";
import { StudentActivity } from "./StudentActivity";
import { AnswerResults, CompetitionResults, LessonProgress, LevelProgress } from "./StudentResults";
import { ErrorBanner, Stats } from "./ui";

export function StudentDetailPage({ studentId }: { studentId: number }) {
  const { data, error } = useStudentProgress(studentId);
  const student = data?.student;

  return (
    <div className="flex flex-col flex-1 overflow-auto">
      <TopBar
        title={student?.username ?? "Student"}
        subtitle={
          student && `HSK level ${student.level ?? 1} · Last active: ${dateLabel(student.last_active_at)}`
        }
        actions={
          <Link
            href="/manage/student_progress"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            All students
          </Link>
        }
      />

      <main className="flex-1 space-y-8 p-6">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        {!data && !error && (
          <div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />
        )}
        {data && student && (
          <>
            <Stats
              items={[
                { label: "Words learned", value: student.words_learned },
                { label: "Lesson parts done", value: student.lessons_done },
                { label: "Total study time", value: durationLabel(student.study_ms) },
                { label: "Total active days", value: student.active_days },
              ]}
            />
            <StudentActivity studentId={studentId} />
            <LevelProgress levels={data.levels} />
            <LessonProgress
              lessons={data.lessons}
              milestone_steps={data.milestone_steps}
              current_lesson={data.current_lesson}
            />
            <AnswerResults
              vocab_trainer={data.vocab_trainer}
              lesson_trainer={data.lesson_trainer}
              practice={data.practice}
            />
            <CompetitionResults competition={data.competition} />
          </>
        )}
      </main>
    </div>
  );
}
