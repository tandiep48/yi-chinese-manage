"use client";

// hooks/lesson/useLessonMilestone.ts
// The six-step milestone's state for one lesson part (docs/plans/dashboard-tabs.md
// §10): which steps are done, which step the learner is on, and how to advance.
//
// The step the learner is *viewing* is deliberately separate from the milestone's
// own `current_step`. Gating is soft (§10.1): any completed step can be replayed,
// so viewing step 2 again must not rewind progress. `current_step` only seeds the
// initial view and is where "resume" returns to. A finished part has nothing to resume,
// so visiting it again starts over at step 1.
//
// Advancing a passive step (1, 2, 4, 5) moves the view on at once and POSTs in the
// background, taking the server's recomputed milestone when it lands. The advance is
// never held on that write: a slow or failed save must not strand the learner on the
// step with a disabled Next. Graded steps (3, 6) are never posted — their trainers
// record them — so finishing one is a `refresh()`. Gating is soft: finishing a graded
// step moves the learner on whether or not the run passed; the refresh only updates
// the progress markers, it does not decide whether Next may advance.

import { useCallback, useEffect, useState } from "react";
import { useIsGuest } from "@/components/auth/useIsGuest";
import { markGuestStep } from "@/lib/lessons/guestProgress";
import {
  getMilestone,
  markMilestoneStep,
  MILESTONE_TOTAL_STEPS,
  type Milestone,
} from "@/lib/api/learner/milestone";

export const PASSIVE_STEPS = [1, 2, 4, 5] as const;
export const VOCAB_TRAINER_STEP = 3;
export const LESSON_TRAINER_STEP = 6;

export function isPassiveStep(step: number): boolean {
  return (PASSIVE_STEPS as readonly number[]).includes(step);
}

export interface UseLessonMilestone {
  loading: boolean;
  error: string | null;
  milestone: Milestone | null;
  totalSteps: number;
  // The step on screen.
  step: number;
  goToStep: (step: number) => void;
  isCompleted: (step: number) => boolean;
  // Continue from a passive step: record it, then move on.
  completeAndAdvance: () => Promise<void>;
  // A graded step's trainer finished: advance (soft gating — pass or fail), then
  // re-read for the progress markers. Resolves with the refreshed milestone (or null
  // on failure) so a caller can refresh its own view; the final step hands off to the
  // next part through the runner, not through this result.
  refreshAfterRun: () => Promise<Milestone | null>;
  saving: boolean;
}

export function useLessonMilestone(
  passageId: string,
  initialStep?: number
): UseLessonMilestone {
  const guest = useIsGuest();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const [step, setStep] = useState(initialStep ?? 1);
  const [saving, setSaving] = useState(false);
  // Only the first load may seed the view; later refreshes must not move it.
  const [seeded, setSeeded] = useState(initialStep != null);

  useEffect(() => {
    // No part to load: the caller renders its own empty state, and setting state
    // here would only add a synchronous setState to an effect (react-hooks lint).
    if (!passageId) return;

    // `loading` already defaults to true and the fetch resolves it; setting it
    // synchronously here would only add a cascading render
    // (react-hooks/set-state-in-effect), the same reason useVocabReview skips it.
    let cancelled = false;

    getMilestone(passageId)
      .then((data) => {
        if (cancelled) return;
        setMilestone(data);
        const finished = data.current_step > data.total_steps;
        if (!seeded) {
          setStep(finished ? 1 : data.current_step);
          setSeeded(true);
        } else if (finished) {
          // ?step= still names the last step after the part was finished there.
          setStep((s) => (s === data.total_steps ? 1 : s));
        }
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load the milestone.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passageId]);

  const totalSteps = milestone?.total_steps ?? MILESTONE_TOTAL_STEPS;

  const isCompleted = useCallback(
    (n: number) => !!milestone?.steps.find((s) => s.step === n)?.completed,
    [milestone]
  );

  const goToStep = useCallback(
    (n: number) => {
      if (n >= 1 && n <= totalSteps) setStep(n);
    },
    [totalSteps]
  );

  const completeAndAdvance = useCallback(async () => {
    const current = step;
    // Advance the view first (soft gating, mirroring refreshAfterRun): the write is
    // best-effort, so a slow or failed save must never hold the learner on the step
    // with a disabled Next. The functional update makes a double-tap idempotent — the
    // second call sees the already-advanced step and does nothing.
    if (current < totalSteps) setStep((s) => (s === current ? s + 1 : s));
    setSaving(true);
    try {
      // Soft-fail on the write: a lost row is re-derived or re-posted next time,
      // and blocking the learner on it would be worse than a missing timestamp.
      const next = await markMilestoneStep(passageId, current).catch(() => null);
      if (next) setMilestone(next);
    } finally {
      setSaving(false);
    }
  }, [passageId, step, totalSteps]);

  const refreshAfterRun = useCallback(async (): Promise<Milestone | null> => {
    const current = step;
    // Gating is soft: finishing a graded step advances whether or not every item was
    // right, so moving on is the learner's call and never blocked (the server still
    // records the trainer's result for the progress markers). Advance the view first
    // so a failed refresh can't strand the learner on the step either.
    if (current < totalSteps) setStep(current + 1);
    // The API derives a graded step from the trainer's own records. A visitor has none, so
    // finishing the trainer is what counts.
    if (guest) markGuestStep(passageId, current);
    const next = await getMilestone(passageId).catch(() => null);
    if (next) setMilestone(next);
    return next;
  }, [passageId, step, totalSteps, guest]);

  return {
    // With no part there is nothing in flight, so don't report a permanent load.
    loading: passageId ? loading : false,
    error,
    milestone,
    totalSteps,
    step,
    goToStep,
    isCompleted,
    completeAndAdvance,
    refreshAfterRun,
    saving,
  };
}
