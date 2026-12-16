"use client";

// hooks/manage/useTrainerActivity.ts
// Filters and data for the trainer-activity charts. The previous result stays on
// screen while a new one loads.

import { useCallback, useEffect, useState } from "react";
import { getTrainerActivity } from "@/lib/api/manage/trainerRecord";
import { now } from "@/lib/clock";
import { defaultRange } from "@/lib/trainerRecord/activity";
import type { Activity, ActivityPeriod, ActivityQuery } from "@/lib/types/trainerRecord";

interface Loaded {
  query: ActivityQuery; // what `data` shows, so labels never run ahead of it
  data: Activity;
}

export function useTrainerActivity() {
  const [query, setQuery] = useState<ActivityQuery>(() => ({
    period: "day",
    ...defaultRange("day", now()),
    include_old: false,
  }));
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getTrainerActivity(query)
      .then((data) => !cancelled && setLoaded({ query, data }))
      .catch(
        (e) =>
          !cancelled && setError(e instanceof Error ? e.message : "Failed to load trainer activity")
      )
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query, version]);

  const setPeriod = useCallback(
    (period: ActivityPeriod) =>
      setQuery((q) => ({ ...q, period, ...defaultRange(period, now()) })),
    []
  );

  // A cleared date is ignored, and an end before the start drags the other one along.
  const setDate = useCallback((field: "date_from" | "date_to", value: string) => {
    if (!value) return;
    setQuery((q) => {
      const next = { ...q, [field]: value };
      if (next.date_from > next.date_to) next.date_from = next.date_to = value;
      return next;
    });
  }, []);

  const setIncludeOld = useCallback(
    (include_old: boolean) => setQuery((q) => ({ ...q, include_old })),
    []
  );

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  return { query, loaded, loading, error, setPeriod, setDate, setIncludeOld, refresh };
}
