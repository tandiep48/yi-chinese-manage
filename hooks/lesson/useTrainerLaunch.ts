"use client";

// hooks/lesson/useTrainerLaunch.ts
// How a milestone reaches its trainer steps (3, 6): a trainer only starts once the
// learner has picked which skills to drill, however they got there — Next from the step
// before, a tap on the step bar, Previous, or a lesson resumed on that step.

import { useCallback, useState } from "react";
import { LESSON_TRAINER_STEP, VOCAB_TRAINER_STEP } from "@/hooks/lesson/useLessonMilestone";
import type { ExamEngine } from "@/lib/lessons/exam";
import { playSfx } from "@/lib/sfx";

const ENGINES: Partial<Record<number, ExamEngine>> = {
  [VOCAB_TRAINER_STEP]: "vocab",
  [LESSON_TRAINER_STEP]: "lesson",
};

interface UseTrainerLaunchArgs {
  step: number;
  goToStep: (step: number) => void;
  completeAndAdvance: () => Promise<void>;
  // The step on screen is settled and has something to train.
  ready: boolean;
  // Another dialog is open over the milestone, so this one waits.
  paused?: boolean;
}

export function useTrainerLaunch({
  step,
  goToStep,
  completeAndAdvance,
  ready,
  paused = false,
}: UseTrainerLaunchArgs) {
  // The trainer step running, with its picked skills.
  const [run, setRun] = useState<{ step: number; types: string[] } | null>(null);
  // A trainer step asked for from another step; `completes` when Next asked for it.
  const [request, setRequest] = useState<{ step: number; completes: boolean } | null>(null);

  const started = run?.step === step;
  const waiting = !!ENGINES[step] && !started && ready && !paused;
  const pickerEngine = ENGINES[request?.step ?? (waiting ? step : 0)] ?? null;

  // Shows a step; a trainer step shown this way asks for its skills again.
  const viewStep = useCallback(
    (n: number) => {
      setRun(null);
      goToStep(n);
    },
    [goToStep]
  );

  // A tap on the step bar. The learner stays where they are until skills are picked.
  const selectStep = useCallback(
    (n: number) => {
      if (n === step) return;
      if (ENGINES[n]) setRequest({ step: n, completes: false });
      else viewStep(n);
    },
    [step, viewStep]
  );

  // Next from a passive step.
  const continueStep = useCallback(() => {
    if (ENGINES[step + 1]) {
      setRequest({ step: step + 1, completes: true });
      return;
    }
    playSfx("nextMilestone");
    void completeAndAdvance();
  }, [step, completeAndAdvance]);

  const start = useCallback(
    (types: string[]) => {
      setRun({ step: request?.step ?? step, types });
      setRequest(null);
      playSfx("nextMilestone");
      if (request?.completes) void completeAndAdvance();
      else if (request) goToStep(request.step);
    },
    [request, step, completeAndAdvance, goToStep]
  );

  const cancel = useCallback(() => {
    if (request) setRequest(null);
    else viewStep(step - 1);
  }, [request, step, viewStep]);

  return {
    started,
    types: started ? run.types : undefined,
    pickerEngine,
    viewStep,
    selectStep,
    continueStep,
    start,
    cancel,
  };
}
