// lib/types/trainerRecord.ts
// Marking an HSK level's trainer answers as old (/api/admin/trainer-record).

import type { z } from "zod";
import type { markedOldSchema, oldDataPreviewSchema } from "@/lib/api/schemas/trainer_record";

export type OldDataPreview = z.infer<typeof oldDataPreviewSchema>;
export type MarkedOld = z.infer<typeof markedOldSchema>;
