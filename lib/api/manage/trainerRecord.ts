// lib/api/manage/trainerRecord.ts
// Admin queries over learners' vocab and lesson trainer answers.

import type { Activity, ActivityQuery, MarkedOld, OldDataPreview } from "@/lib/types/trainerRecord";
import { apiFetch } from "../client";
import { activitySchema, markedOldSchema, oldDataPreviewSchema } from "../schemas/trainer_record";

function post(path: string, body: object): Promise<unknown> {
  return apiFetch(`/api/admin/trainer-record${path}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getTrainerActivity(query: ActivityQuery): Promise<Activity> {
  return activitySchema.parse(await post("/activity/query", query));
}

// What markOldData(level) would change, without changing it.
export async function previewOldData(level: number): Promise<OldDataPreview> {
  return oldDataPreviewSchema.parse(await post("/old-data/query", { level }));
}

export async function markOldData(level: number): Promise<MarkedOld> {
  return markedOldSchema.parse(await post("/old-data", { level }));
}
