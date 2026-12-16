// lib/api/schemas/trainer_record.ts
// Zod schemas for the /api/admin/trainer-record responses.

import { z } from "zod";

const count = z.number().int().nonnegative();

export const markedOldSchema = z.object({ vocab_records: count, lesson_records: count });

export const oldDataPreviewSchema = markedOldSchema.extend({ learners: count });
