// lib/lessons/guestProgress.ts
// The finished milestone steps of a visitor without an account. They stay in this
// browser and take the shape of the API's answers, so the lesson pages need no guest
// version.

import type { PickerPassage, PickerProgressEntry, PickerProgressSummary } from "@/lib/types/lesson";
import { isFreeLesson } from "./freeLessons";

const STORAGE_KEY = "guestLessonSteps"; // { [lesson_id]: highest finished step }
const TOTAL_STEPS = 6;

function readSteps(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return saved && typeof saved === "object" ? (saved as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function finishedSteps(lessonId: string): number {
  const step = Number(readSteps()[lessonId]);
  return step >= 1 && step <= TOTAL_STEPS ? Math.floor(step) : 0;
}

// Like the API, a finished step counts every step before it as done.
export function guestMilestone(lessonId: string) {
  const done = finishedSteps(lessonId);
  return {
    lesson_id: lessonId,
    total_steps: TOTAL_STEPS,
    current_step: done + 1,
    steps: Array.from({ length: TOTAL_STEPS }, (_, i) => ({
      step: i + 1,
      completed: i < done,
      completed_at: null,
    })),
  };
}

export function markGuestStep(lessonId: string, step: number) {
  if (step > finishedSteps(lessonId)) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readSteps(), [lessonId]: step }));
    } catch {
      /* storage unavailable: the progress is not kept */
    }
  }
  return guestMilestone(lessonId);
}

const entry = (pct: number): PickerProgressEntry => ({
  total_words: 0, // learned words are not tracked without an account
  learned_words: 0,
  lesson_learned: 0,
  lesson_total: 0,
  progress_pct: Math.round(pct),
});

export function guestPickerProgress(passages: PickerPassage[]): PickerProgressSummary {
  const parts: PickerProgressSummary["parts"] = {};
  const byLesson: Record<string, number[]> = {};
  for (const { lesson_id: id } of passages) {
    if (!isFreeLesson(id)) continue;
    const pct = (finishedSteps(id) / TOTAL_STEPS) * 100;
    parts[id] = entry(pct);
    (byLesson[id.split("_")[1]] ??= []).push(pct);
  }
  const lessons = Object.fromEntries(
    Object.entries(byLesson).map(([lesson, pcts]) => [
      lesson,
      entry(pcts.reduce((sum, pct) => sum + pct, 0) / pcts.length),
    ]),
  );
  return { lessons, parts };
}
