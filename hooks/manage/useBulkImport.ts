"use client";

// hooks/manage/useBulkImport.ts
// One bulk import: upload, follow the background job until it stops, save, start over.

import { useCallback, useEffect, useState } from "react";
import { getImportJob, saveImportJob, uploadImport } from "@/lib/api/manage/bulkImport";
import type { ImportJob, ImportKind } from "@/lib/api/schemas/bulk_import";

const POLL_MS = 1000;
const MAX_FAILED_POLLS = 5; // ride out a short network drop

export const isRunning = (job: ImportJob | null) =>
  job?.status === "checking" || job?.status === "saving";

const errorText = (err: unknown) => (err instanceof Error ? err.message : "Import failed.");

export function useBulkImport() {
  const [job, setJob] = useState<ImportJob | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const running = isRunning(job);
  const jobId = job?.id;

  useEffect(() => {
    if (!jobId || !running) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    let failures = 0;

    const poll = async () => {
      try {
        const next = await getImportJob(jobId);
        failures = 0;
        if (cancelled) return;
        setJob(next);
        if (!isRunning(next)) return;
      } catch (err) {
        if (cancelled) return;
        failures += 1;
        if (failures >= MAX_FAILED_POLLS) {
          setError(errorText(err));
          setJob(null);
          return;
        }
      }
      timer = setTimeout(poll, POLL_MS);
    };

    timer = setTimeout(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId, running]);

  const start = useCallback(async (request: () => Promise<ImportJob>) => {
    setStarting(true);
    setError("");
    try {
      setJob(await request());
    } catch (err) {
      setError(errorText(err));
    } finally {
      setStarting(false);
    }
  }, []);

  const upload = useCallback(
    (kind: ImportKind, file: File) => start(() => uploadImport(kind, file)),
    [start],
  );

  const save = useCallback(() => (jobId ? start(() => saveImportJob(jobId)) : undefined), [
    jobId,
    start,
  ]);

  const reset = useCallback(() => {
    setJob(null);
    setError("");
  }, []);

  return { job, running, starting, error, upload, save, reset };
}
