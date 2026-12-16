// lib/api/schemas/trainer_record.ts
// Zod schemas for the /api/admin/trainer-record responses.

import { z } from "zod";

const count = z.number().int().nonnegative();

export const activityMeasuresSchema = z.object({
  vocab_answers: count,
  lesson_answers: count,
  correct_answers: count,
  study_ms: count,
  active_learners: count,
});

export const activitySchema = z.object({
  totals: activityMeasuresSchema,
  // One entry per day/week/month of the range, `date` being its first day.
  items: z.array(activityMeasuresSchema.extend({ date: z.string() })),
});

export const markedOldSchema = z.object({ vocab_records: count, lesson_records: count });

export const oldDataPreviewSchema = markedOldSchema.extend({ learners: count });
