// lib/api/schemas/bulk_import.ts
// Zod schema for an import job (Learning/web_app/service/bulk_import/jobs.py).

import { z } from "zod";

const count = z.number().int().nonnegative();
const cell = z.union([z.string(), z.number(), z.null()]);

export const importJobSchema = z.object({
  id: z.string(),
  kind: z.enum(["vocabulary", "lesson", "grammar", "grammar_context", "translation"]),
  filename: z.string(),
  status: z.enum(["checking", "ready", "saving", "done", "failed"]),
  total: count,
  processed: count,
  counts: z.object({ new: count, update: count, unchanged: count, error: count }),
  errors: z.array(z.object({ row: count, key: z.string(), error: z.string() })),
  // A sample of the updates: field → [current value, new value].
  changes: z.array(
    z.object({ row: count, key: z.string(), changes: z.record(z.string(), z.tuple([cell, cell])) }),
  ),
  ignored_columns: z.array(z.string()),
  message: z.string().nullable(),
});

export type ImportJob = z.infer<typeof importJobSchema>;
export type ImportKind = ImportJob["kind"];
