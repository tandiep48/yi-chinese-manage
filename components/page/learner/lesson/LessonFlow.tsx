"use client";

// components/page/learner/lesson/LessonFlow.tsx
// The whole lesson as one continuous flow, shared by the dashboard Lesson tab and
// the standalone /learner/lesson page. It drives the six-step MilestoneRunner
// through every part of the lesson, then — once the final part's final step is
// counted — rolls on to the lesson's Grammar screen, then its Translation screen,
// then the first part of the next lesson, all from one Previous / Next bar.
//
// Phases live in `domain` (reusing the study-sidebar's StudyDomain): "lesson" is the
// milestone, "grammar" and "translation" are the single-screen study panels with a
// flow nav bar. The sidebar still jumps anywhere (onSelectPart / onSelectDomain); the
// flow only adds the forward chain the milestone used to dead-end on.
//
// Progression is in place (no navigation) so it works identically in the embedded tab
// and the standalone page; the standalone page still mirrors the milestone step to
// ?step= via onStepChange for refresh-resume.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { useLearnerSession } from "@/components/layout/LearnerSessionContext";
import { useIsGuest } from "@/components/auth/useIsGuest";
import { LockedLesson } from "@/components/page/learner/auth/LockedLesson";
import type { ExamRequest } from "@/lib/lessons/exam";
import { isFreeLesson } from "@/lib/lessons/freeLessons";
import { useLessonParts } from "@/hooks/lesson/useLessonParts";
import { resolveNextLessonFirstPart } from "@/lib/api/learner/lessons";
import { saveRecentLearning } from "@/lib/api/learner/recent";
import { invalidateCurrentLesson } from "@/hooks/lesson/useCurrentLesson";
import { playSfx } from "@/lib/sfx";
import { MilestoneRunner } from "@/components/page/learner/milestone/MilestoneRunner";
import { LessonStudyShell } from "./LessonStudyShell";
import { LessonConfirmDialog } from "./LessonConfirmDialog";
import { GrammarView, TranslationView } from "./LessonDomainViews";
import { MasterTrainerStage } from "./MasterTrainerStage";
import type { StudyDomain } from "./LessonSidebar";

// Pinyin-guide and Numbers placeholders aren't graded parts, mirroring the
// part-picker: the master vocab trainer keeps Numbers (it has vocab), the master
// lesson trainer drops it (not a graded passage).
const PINYIN_IDS = new Set(["H1_1_1", "H1_1_2"]);
const NUMBER_ID = "H1_5_99";

// The end-of-lesson master-trainer sequence, inserted between the last part and
// Grammar: confirm → run Master Vocab, then Master Lesson, then Grammar. Each trainer is
// independently skippable; declining one still offers the next. An exam opened from the
// part picker enters the same sequence.
type MasterPhase =
  "vocab-confirm" | "vocab" | "lesson-confirm" | "lesson" | null;

interface LessonFlowProps {
  // The part to open on. Changing it (a host swapping the current lesson) re-seeds
  // the flow to that part.
  passageId: string;
  // Seeds the milestone step for the opened part only (standalone ?step=).
  initialStep?: number;
  // Open on Grammar / Translation instead of the milestone (standalone ?view=).
  initialDomain?: StudyDomain;
  // Open on a master trainer (standalone ?master=). With picked skills it starts at
  // once; without them its confirm shows first.
  initialExam?: ExamRequest;
  // Mirrors the milestone step back to the host (URL ?step= on the standalone page).
  onStepChange?: (step: number) => void;
  // True while a graded trainer step or an exam runs, for a host with a mid-session guard.
  onRunningChange?: (running: boolean) => void;
}

export function LessonFlow({
  passageId,
  initialStep,
  initialDomain,
  initialExam,
  onStepChange,
  onRunningChange,
}: LessonFlowProps) {
  const { t } = useT();

  // The part switched to in place (sidebar, or the flow rolling to the next lesson).
  // Null means "the part the host opened on" (passageId).
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [domain, setDomain] = useState<StudyDomain>(initialDomain ?? "lesson");
  // Set once the flow runs out of lessons, so Translation's Next reads as done.
  const [atLastLesson, setAtLastLesson] = useState(false);
  const [nextPending, setNextPending] = useState(false);
  // A visitor finished the free lessons: the next one needs an account.
  const guest = useIsGuest();
  const [locked, setLocked] = useState(false);
  // The end-of-lesson master-trainer sequence (null = not in it). Entered when the
  // last part's milestone completes, in place of jumping straight to Grammar — or
  // opened straight on its confirm when the sidebar launches it (initialMaster).
  const [masterPhase, setMasterPhase] = useState<MasterPhase>(() =>
    !initialExam
      ? null
      : initialExam.types
        ? initialExam.engine
        : `${initialExam.engine}-confirm`,
  );
  // The skills picked for the exam the host opened; later trainers run them all.
  const [exam, setExam] = useState(initialExam);
  // Moving on to the next lesson (from Translation or an exam's results) asks first.
  const [confirmNextLesson, setConfirmNextLesson] = useState(false);

  // Re-seed when the host swaps the opened part (e.g. the dashboard's current lesson
  // changes). An in-flow roll to the next lesson moves selectedPart, not passageId,
  // so it does not trip this.
  const seedRef = useRef(passageId);
  useEffect(() => {
    if (seedRef.current === passageId) return;
    seedRef.current = passageId;
    setSelectedPart(null);
    setDomain(initialDomain ?? "lesson");
    setAtLastLesson(false);
    setMasterPhase(null);
    setConfirmNextLesson(false);
  }, [passageId, initialDomain]);

  const activePart = selectedPart ?? passageId;

  // The active lesson's ordered parts, so the milestone advances across them and
  // knows when the lesson is finished. Shared with the shell's sidebar (one fetch),
  // and re-derived for the next lesson once the flow rolls on.
  const lesson = useLessonParts(activePart);
  const { parts } = lesson;
  const passageIds = useMemo(() => parts.map((p) => p.passageId), [parts]);

  // The lesson-wide selections the two master trainers drill (same filtering the
  // part-picker's whole-lesson trainers use).
  const vocabMasterIds = useMemo(
    () => passageIds.filter((id) => !PINYIN_IDS.has(id)),
    [passageIds],
  );
  const lessonMasterIds = useMemo(
    () => vocabMasterIds.filter((id) => id !== NUMBER_ID),
    [vocabMasterIds],
  );

  const onSelectPart = useCallback((id: string) => {
    setSelectedPart(id);
    setDomain("lesson");
    setAtLastLesson(false);
    // Jumping to a part abandons any end-of-lesson sequence in progress.
    setMasterPhase(null);
    setConfirmNextLesson(false);
  }, []);

  // Grammar / Translation from the sidebar also leaves a running exam.
  const onSelectDomain = useCallback((target: StudyDomain) => {
    setMasterPhase(null);
    setDomain(target);
  }, []);

  // The sidebar's Master Vocab / Master Lesson entry: open that master trainer's
  // confirm now. It then chains exactly like the end-of-milestone sequence — skip
  // or finish Master Vocab offers Master Lesson, and that ends into Grammar.
  const startMaster = useCallback((engine: "vocab" | "lesson") => {
    setDomain("lesson");
    setConfirmNextLesson(false);
    setAtLastLesson(false);
    setExam(undefined);
    setMasterPhase(`${engine}-confirm`);
  }, []);

  // The master sequence finished (or was skipped through): on to Grammar, where the
  // flow continued before the master trainers were inserted.
  const finishMasters = useCallback(() => {
    setMasterPhase(null);
    setDomain("grammar");
  }, []);

  const goToNextLesson = useCallback(async () => {
    setNextPending(true);
    const next = await resolveNextLessonFirstPart(activePart);
    setNextPending(false);
    if (next && guest && !isFreeLesson(next)) {
      setLocked(true);
    } else if (next) {
      playSfx("nextLesson");
      setMasterPhase(null);
      setSelectedPart(next);
      setDomain("lesson");
      // Rolling on to the next lesson makes it the learner's current lesson, so the
      // dashboard's current-lesson card and the "Continue" panel follow it on their
      // next load. There is no lesson-completion gate — moving forward is enough.
      // Best-effort persist; the in-flow advance above already happened.
      void saveRecentLearning(next);
      invalidateCurrentLesson();
    } else {
      // Last lesson of the level: there is nowhere further to go.
      setAtLastLesson(true);
    }
  }, [activePart, guest]);

  // Arms the quit popup for every way out while a graded trainer step or an exam runs.
  const { setActive } = useLearnerSession();
  const reportRunning = useCallback(
    (isRunning: boolean) => {
      setActive(isRunning);
      onRunningChange?.(isRunning);
    },
    [setActive, onRunningChange],
  );

  const running = masterPhase === "vocab" || masterPhase === "lesson" ? masterPhase : null;
  const masterIds = running === "vocab" ? vocabMasterIds : lessonMasterIds;
  const nextLesson = {
    label: atLastLesson ? t("milestone.lesson_complete") : t("milestone.next_lesson"),
    onClick: () => setConfirmNextLesson(true),
    disabled: atLastLesson || nextPending,
  };

  if (locked && guest) return <LockedLesson />;

  return (
    <LessonStudyShell
      passageId={activePart}
      domain={domain}
      exam={!!running}
      lesson={lesson}
      onSelectPart={onSelectPart}
      onSelectDomain={onSelectDomain}
      onStartMaster={startMaster}
    >
      {running ? (
        <MasterTrainerStage
          key={running}
          engine={running}
          lessonId={activePart}
          passageIds={masterIds}
          types={exam?.engine === running ? exam.types : undefined}
          // Skipping Master Vocab still offers Master Lesson; Master Lesson ends the
          // sequence into Grammar.
          onSkip={
            running === "vocab"
              ? () => setMasterPhase("lesson-confirm")
              : finishMasters
          }
          // The results offer the next trainer (or Grammar) and the next lesson.
          next={
            running === "vocab"
              ? {
                  label: t("picker.lesson_trainer_btn"),
                  onClick: () => setMasterPhase("lesson"),
                }
              : { label: t("grammar.page_title"), onClick: finishMasters }
          }
          nextLesson={nextLesson}
          onRunningChange={reportRunning}
        />
      ) : domain === "grammar" ? (
        <GrammarView
          passageId={activePart}
          flow={{
            onPrev: () => setDomain("lesson"),
            onNext: () => setDomain("translation"),
            prevLabel: t("reading.prev"),
            nextLabel: t("reading.next"),
          }}
        />
      ) : domain === "translation" ? (
        <TranslationView
          passageId={activePart}
          flow={{
            onPrev: () => setDomain("grammar"),
            // Confirm before rolling on to the next lesson.
            onNext: nextLesson.onClick,
            prevLabel: t("reading.prev"),
            nextLabel: nextLesson.label,
            nextDisabled: nextLesson.disabled,
          }}
        />
      ) : (
        <MilestoneRunner
          passageId={activePart}
          passageIds={passageIds}
          // ?step= only seeds the part the host opened on.
          initialStep={selectedPart ? undefined : initialStep}
          onStepChange={onStepChange}
          onRunningChange={reportRunning}
          // Follow the milestone's cross-part advance so the sidebar highlights the
          // part now showing (the same state a sidebar part click drives).
          onPartChange={onSelectPart}
          // Lesson finished → offer the two master trainers, then Grammar.
          onLessonComplete={() => setMasterPhase("vocab-confirm")}
          // An exam's confirm is open: nothing may start behind it.
          paused={masterPhase !== null}
        />
      )}

      {masterPhase === "vocab-confirm" && (
        <LessonConfirmDialog
          title={t("milestone.master_vocab_confirm_title")}
          body={t("milestone.master_vocab_confirm_body")}
          confirmLabel={t("milestone.confirm_start_btn")}
          cancelLabel={t("milestone.confirm_skip_btn")}
          onConfirm={() => setMasterPhase("vocab")}
          // Skip this one, still offer the Master Lesson trainer.
          onCancel={() => setMasterPhase("lesson-confirm")}
        />
      )}
      {masterPhase === "lesson-confirm" && (
        <LessonConfirmDialog
          title={t("milestone.master_lesson_confirm_title")}
          body={t("milestone.master_lesson_confirm_body")}
          confirmLabel={t("milestone.confirm_start_btn")}
          cancelLabel={t("milestone.confirm_skip_btn")}
          onConfirm={() => setMasterPhase("lesson")}
          onCancel={finishMasters}
        />
      )}
      {confirmNextLesson && (
        <LessonConfirmDialog
          title={t("milestone.next_lesson_confirm_title")}
          body={t("milestone.next_lesson_confirm_body")}
          confirmLabel={t("milestone.next_lesson")}
          cancelLabel={t("milestone.confirm_cancel_btn")}
          onConfirm={() => {
            setConfirmNextLesson(false);
            void goToNextLesson();
          }}
          onCancel={() => setConfirmNextLesson(false)}
        />
      )}
    </LessonStudyShell>
  );
}
