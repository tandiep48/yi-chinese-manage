"use client";

// hooks/competition/useCountdown.ts
// Milliseconds left until a session's `section_ends_at`, ticking once a second.
// Null when there is no deadline. The server ends the section; this is display only.

import { useEffect, useState } from "react";
import { remainingMs } from "@/lib/competition/playProgress";

export function useCountdown(endsAt: string | null | undefined): number | null {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!endsAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  return remainingMs(endsAt, nowMs);
}
