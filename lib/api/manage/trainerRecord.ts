// lib/api/manage/trainerRecord.ts
// Marks an HSK level's vocab and lesson trainer answers as old data.

import type { MarkedOld, OldDataPreview } from "@/lib/types/trainerRecord";
import { apiFetch } from "../client";
import { markedOldSchema, oldDataPreviewSchema } from "../schemas/trainer_record";

function post(path: string, body: object): Promise<unknown> {
  return apiFetch(`/api/admin/trainer-record${path}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// What markOldData(level) would change, without changing it.
export async function previewOldData(level: number): Promise<OldDataPreview> {
  return oldDataPreviewSchema.parse(await post("/old-data/query", { level }));
}

export async function markOldData(level: number): Promise<MarkedOld> {
  return markedOldSchema.parse(await post("/old-data", { level }));
}
