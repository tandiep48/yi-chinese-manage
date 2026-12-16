"use client";

// hooks/manage/useStudentActivity.ts
// Filters and data for one student's activity charts. The previous result stays on
// screen while a new one loads.

import { useCallback, useEffect, useState } from "react";
import { getStudentActivity } from "@/lib/api/manage/studentProgress";
import { now } from "@/lib/clock";
import { defaultRange } from "@/lib/studentProgress/activity";
import type { Activity, ActivityPeriod, ActivityQuery } from "@/lib/types/studentProgress";

interface Loaded {
  query: ActivityQuery; // what `data` shows, so labels never run ahead of it
  data: Activity;
}

export function useStudentActivity(studentId: number) {
  const [query, setQuery] = useState<ActivityQuery>(() => ({
    period: "day",
    ...defaultRange("day", now()),
    include_old: false,
  }));
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getStudentActivity(studentId, query)
      .then((data) => !cancelled && setLoaded({ query, data }))
      .catch(
        (e) =>
          !cancelled && setError(e instanceof Error ? e.message : "Failed to load the activity")
      )
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [studentId, query]);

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

  return { query, loaded, loading, error, setPeriod, setDate, setIncludeOld };
}
