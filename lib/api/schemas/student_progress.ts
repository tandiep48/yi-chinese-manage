// lib/api/schemas/student_progress.ts
// Zod schemas for the /api/admin/student-progress responses.

import { z } from "zod";

const count = z.number().int().nonnegative();

export const studentSchema = z.object({
  id: z.number().int(),
  username: z.string(),
  level: z.number().int().nullable(),
  words_learned: count,
  lessons_done: count, // lesson parts whose trainer was passed
  study_ms: count,
  active_days: count,
  last_active_at: z.string().nullable(),
});

export const studentListSchema = z.object({
  items: z.array(studentSchema),
  total: count,
  page: count,
  page_size: count,
  total_pages: count,
});

const resultsSchema = z.object({ answers: count, correct: count, study_ms: count });

export const studentProgressSchema = z.object({
  student: studentSchema,
  current_lesson: z
    .object({
      lesson_id: z.string(),
      title: z.string().nullable(),
      updated_at: z.string().nullable(),
    })
    .nullable(),
  levels: z.array(
    z.object({
      level: z.number().int(),
      word_total: count,
      word_done: count,
      lesson_total: count,
      lesson_done: count,
    })
  ),
  milestone_steps: count,
  // Lesson parts the student has touched, most recent first.
  lessons: z.array(
    z.object({
      lesson_id: z.string(),
      title: z.string().nullable(),
      steps_done: count,
      completed_at: z.string().nullable(),
      score_pct: z.number().nullable(),
      answers: count,
      correct: count,
      last_at: z.string().nullable(),
    })
  ),
  vocab_trainer: z.array(resultsSchema.extend({ mode: z.string() })),
  lesson_trainer: z.array(resultsSchema.extend({ mode: z.string() })),
  practice: z.array(resultsSchema.extend({ category: z.string(), skill: z.string() })),
  competition: z.object({
    games: count,
    games_against_others: count,
    wins: count,
    points: z.number().int(),
    // The latest games only, newest first.
    recent: z.array(
      z.object({
        session_id: z.number().int(),
        finished_at: z.string().nullable(),
        category: z.string(),
        level: z.number().int(),
        points: z.number().int(),
        rank: z.number().int().nullable(),
        players: count,
      })
    ),
  }),
});

const activityMeasuresSchema = z.object({
  vocab: count,
  lesson: count,
  practice: count,
  competition: count,
  correct: count,
  study_ms: count,
  active_days: count,
});

export const activitySchema = z.object({
  totals: activityMeasuresSchema,
  // One entry per day/week/month of the range, `date` being its first day.
  items: z.array(activityMeasuresSchema.extend({ date: z.string() })),
});
