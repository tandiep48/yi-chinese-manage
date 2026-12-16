// lib/types/trainerRecord.ts
// Admin view of learners' trainer answers (/api/admin/trainer-record).

import type { z } from "zod";
import type {
  activityMeasuresSchema,
  activitySchema,
  markedOldSchema,
  oldDataPreviewSchema,
} from "@/lib/api/schemas/trainer_record";

export type ActivityPeriod = "day" | "week" | "month";

export interface ActivityQuery {
  period: ActivityPeriod;
  date_from: string; // YYYY-MM-DD, included
  date_to: string; // YYYY-MM-DD, included
  include_old: boolean;
}

export type ActivityMeasures = z.infer<typeof activityMeasuresSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type ActivityItem = Activity["items"][number];
export type OldDataPreview = z.infer<typeof oldDataPreviewSchema>;
export type MarkedOld = z.infer<typeof markedOldSchema>;
