"use client";

// components/page/learner/lesson/MasterTrainerStage.tsx
// One end-of-lesson "master" trainer — the Vocab trainer over every word in the
// lesson, or the Lesson trainer over every part (mode="master") — embedded in the
// lesson flow between the last part and Grammar, or opened on its own as the lesson's
// Exam. It reuses the standalone trainers unchanged, hosting their Check/Next in a
// milestone-style nav bar (the same bottomBarSlot seam MilestoneRunner uses) so the
// chrome matches the per-part steps. The nav's left button skips the trainer; on the
// results the bar offers the next lesson and the next stage of this one.

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faForward } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { VocabTrainerPage } from "@/components/page/learner/vocab-training/VocabTrainerPage";
import { LessonTrainerPage } from "@/components/page/learner/lesson-training/LessonTrainerPage";
import type { TrainerScreen } from "@/components/page/learner/trainer/TrainerShell";
import { resolveTrainerWords } from "@/lib/api/learner/vocabTrainer";
import type { TrainerWord, VocabActivityType } from "@/lib/lessons/vocabTrainer";
import type { LessonTaskType } from "@/lib/types/lesson";
import { MilestoneHeader } from "@/components/page/learner/milestone/MilestoneHeader";
import "@/components/page/learner/milestone/milestone.css";
import "@/components/page/learner/milestone/milestone-nav-slot.css";

interface NavAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

interface MasterTrainerStageProps {
  engine: "vocab" | "lesson";
  // The lesson's part ids to drill, already filtered for this engine (vocab keeps
  // the Numbers part, the lesson trainer drops it — see LessonFlow).
  passageIds: string[];
  // Any part of the lesson, for the breadcrumb.
  lessonId: string;
  // The skills to train; all of them when not given.
  types?: string[];
  onSkip: () => void;
  next: NavAction;
  nextLesson: NavAction;
  // True while the exam is being answered, so leaving it asks first.
  onRunningChange?: (running: boolean) => void;
}

export function MasterTrainerStage({
  engine,
  passageIds,
  lessonId,
  types,
  onSkip,
  next,
  nextLesson,
  onRunningChange,
}: MasterTrainerStageProps) {
  const { t } = useT();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [screen, setScreen] = useState<TrainerScreen>("loading");
  // Vocab resolves the lesson-wide word set the same way the per-part step does
  // (/api/vocab/words unions + de-dupes the parts). The lesson trainer takes the
  // part ids directly, so it needs no pre-resolution.
  const [words, setWords] = useState<TrainerWord[] | null>(engine === "vocab" ? null : []);

  // The exam can open before the lesson's parts have loaded.
  const ready = passageIds.length > 0;

  useEffect(() => {
    if (engine !== "vocab" || !ready) return;
    let cancelled = false;
    resolveTrainerWords({ lesson_ids: passageIds }).then((rows) => {
      if (!cancelled) setWords(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [engine, passageIds, ready]);

  // Held in a ref: the host's callback changes identity on every URL write, and
  // reporting is itself a URL write on the dashboard.
  const reportRef = useRef(onRunningChange);
  useEffect(() => {
    reportRef.current = onRunningChange;
  }, [onRunningChange]);

  const training = screen === "training";
  useEffect(() => {
    reportRef.current?.(training);
    return () => reportRef.current?.(false);
  }, [training]);

  const emptyVocab = engine === "vocab" && words !== null && words.length === 0;
  // The recap (or an empty vocab set) is the end of the stage: swap the skip +
  // action slot for the ways on.
  const finished = screen === "complete" || emptyVocab;

  return (
    <div className="milestone master-trainer-stage">
      <MilestoneHeader
        passageId={lessonId}
        current={t(engine === "vocab" ? "milestone.master_vocab_title" : "milestone.master_lesson_title")}
      />

      <div className="milestone-step">
        {!ready || words === null ? (
          <p className="milestone-state">{t("trainer.loading")}</p>
        ) : engine === "vocab" ? (
          words.length === 0 ? (
            <p className="milestone-state">{t("milestone.no_vocab")}</p>
          ) : (
            <VocabTrainerPage
              words={words}
              types={types as VocabActivityType[] | undefined}
              contained
              bottomBarSlot={slot}
              onScreenChange={setScreen}
              onExit={onSkip}
            />
          )
        ) : (
          <LessonTrainerPage
            passageIds={passageIds}
            mode="master"
            types={types as LessonTaskType[] | undefined}
            contained
            bottomBarSlot={slot}
            onScreenChange={setScreen}
            onExit={onSkip}
          />
        )}
      </div>

      <div className="milestone-navbar">
        {finished ? (
          <button
            type="button"
            className="milestone-nav-btn milestone-nav-prev"
            onClick={nextLesson.onClick}
            disabled={nextLesson.disabled}
          >
            <FontAwesomeIcon icon={faForward} aria-hidden />
            <span>{nextLesson.label}</span>
          </button>
        ) : (
          <button
            type="button"
            className="milestone-nav-btn milestone-nav-prev"
            onClick={onSkip}
          >
            <FontAwesomeIcon icon={faForward} aria-hidden />
            <span>{t("milestone.skip_training")}</span>
          </button>
        )}

        {finished ? (
          <button
            type="button"
            className="milestone-nav-btn milestone-nav-next"
            onClick={next.onClick}
          >
            <span>{next.label}</span>
            <FontAwesomeIcon icon={faArrowRight} aria-hidden />
          </button>
        ) : (
          // The trainer's Check/Next button portals in here while it runs.
          <div className="trainer-action-slot milestone-nav-slot" ref={setSlot} />
        )}
      </div>
    </div>
  );
}
