"use client";

// components/page/learner/competition/SectionScreen.tsx
// The in-room play screen (Jade Academy design): the room header, the round-progress
// card with the section countdown, the trainer for the room's mode on the jade canvas,
// the action bar (Leave room + the activity's Skip/Next button, portalled in), and the
// live leaderboard beside it. Ported from the #screen-section section of
// learn_together.html plus startTrainer() / startLessonTrainer() /
// mountCompetitionAction() in competition.js; the legacy chat panel is not part of
// this screen.
//
// Vocab rooms resolve and group their words in the browser; lesson rooms play the task
// list the server generated at session start. Both trainers' hooks run either way — the
// one that is not in play is handed null and stays idle — so the hook order is stable.

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { TrainerActionSlotProvider } from "@/components/page/learner/trainer/TrainerShell";
import { TypingActivity } from "@/components/page/learner/vocab-training/TypingActivity";
import { MatchActivity } from "@/components/page/learner/vocab-training/MatchActivity";
import { ChoiceTask } from "@/components/page/learner/lesson-training/ChoiceTask";
import { TypingTask } from "@/components/page/learner/lesson-training/TypingTask";
import { ReorderTask } from "@/components/page/learner/lesson-training/ReorderTask";
import { useCompetitionTrainer } from "@/hooks/competition/useCompetitionTrainer";
import { useCompetitionLessonTrainer } from "@/hooks/competition/useCompetitionLessonTrainer";
import type { CompetitionRoom, CompetitionScore, CompetitionSession } from "@/lib/types/competition";
// A correct multiple-choice answer holds for the shared trainer-wide auto-advance
// delay, matching the solo and vocab trainers.
import { AUTO_ADVANCE_DELAY_MS as COMPETITION_MC_DELAY_MS } from "@/lib/lessons/vocabTrainer";
import { useCountdown } from "@/hooks/competition/useCountdown";
import { Leaderboard } from "./Leaderboard";
import { PlayStatusCard } from "./PlayStatusCard";
import { RoomHeader } from "./RoomHeader";
import "@/components/page/learner/trainer/vocab-trainer.css";
import "@/components/page/learner/lesson-training/lesson-trainer.css";
import "./competition-trainer.css";
import "./competition-play.css";

export function SectionScreen({
  room,
  session,
  scores,
  userId,
  onVocabAnswer,
  onLessonAnswer,
  onFinish,
  onLeave,
}: {
  room: CompetitionRoom | null;
  session: CompetitionSession | null;
  scores: CompetitionScore[];
  userId: number | null;
  onVocabAnswer: (
    word: string,
    activityType: string,
    isCorrect: boolean,
    responseMs: number,
    wrongAttempts: number
  ) => void;
  onLessonAnswer: (
    itemKey: string,
    taskType: string,
    isCorrect: boolean,
    responseMs: number
  ) => void;
  onFinish: () => void;
  onLeave: () => void;
}) {
  const { t } = useT();
  const [actionBar, setActionBar] = useState<HTMLElement | null>(null);
  const isLesson = room?.category === "lesson";

  const vocab = useCompetitionTrainer({
    room: isLesson ? null : room,
    session: isLesson ? null : session,
    onAnswer: onVocabAnswer,
    onFinish,
  });
  const lesson = useCompetitionLessonTrainer({
    session: isLesson ? session : null,
    onAnswer: onLessonAnswer,
    onFinish,
  });

  // Enter advances via the activity's primary action, unless a text field has focus
  // (typing inputs manage their own Enter).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      const active = document.activeElement as HTMLElement | null;
      if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
      const btn = document.querySelector<HTMLButtonElement>(
        ".competition-action-bar .bt-primary-action:not([disabled])"
      );
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const remaining = useCountdown(session?.section_ends_at);
  const progress = isLesson ? lesson.progress : vocab.progress;
  const activity = vocab.activity;
  const task = lesson.task;

  function leaveRoom() {
    if (window.confirm(t("competition.quit_room_confirm"))) onLeave();
  }

  // Match boards get the Jade caption / divider labels; the audio board says "audio".
  const boardLabels = activity?.type === "listen"
    ? {
        source: t("competition.board_audio"),
        divider: t("competition.board_match_audio_below"),
        playing: t("competition.playing"),
      }
    : {
        source: t("competition.board_hanzi"),
        divider: t("competition.board_match_below"),
        playing: t("competition.playing"),
      };

  function renderBody() {
    if (isLesson) {
      if (lesson.status === "empty") {
        return <div className="competition-empty">{t("competition.no_tasks")}</div>;
      }
      if (!task) return null;
      const props = {
        task,
        onResolved: lesson.recordAnswer,
        onAdvance: lesson.advance,
      };
      if (task.type === "typing") return <TypingTask key={lesson.taskKey} {...props} />;
      if (task.type === "reorder") return <ReorderTask key={lesson.taskKey} {...props} />;
      return <ChoiceTask key={lesson.taskKey} {...props} mcDelayMs={COMPETITION_MC_DELAY_MS} />;
    }

    if (vocab.status === "empty") {
      return <div className="competition-empty">{t("competition.no_words")}</div>;
    }
    if (vocab.status === "loading") {
      return <div className="competition-empty">{t("competition.loading")}</div>;
    }
    if (!activity) return null;
    return activity.type === "typing" ? (
      <TypingActivity
        key={vocab.activityKey}
        activity={activity}
        onRecord={vocab.recordAnswer}
        onAdvance={vocab.advance}
        autoAdvance
      />
    ) : (
      <MatchActivity
        key={vocab.activityKey}
        activity={activity}
        onRecord={vocab.recordAnswer}
        onAdvance={vocab.advance}
        autoAdvance
        keyboardShortcuts
        boardLabels={boardLabels}
      />
    );
  }

  return (
    <section className="competition-screen active cp-play">
      <RoomHeader room={room} />

      <div className="cp-play-grid">
        <div className="cp-main">
          <PlayStatusCard
            kind={isLesson ? "task" : "group"}
            progress={progress}
            remainingMs={remaining}
          />

          {/* The boards reuse the solo trainers' scoped styles (.vocab-trainer .bt-* /
              .lesson-trainer .lt-*) — the legacy page loads the same stylesheets — and
              they resolve against the Jade tokens on .competition-shell. */}
          <div className={`cp-canvas ${isLesson ? "lesson-trainer" : "vocab-trainer"}`}>
            <TrainerActionSlotProvider slot={actionBar}>{renderBody()}</TrainerActionSlotProvider>
          </div>

          <div className="cp-action-bar competition-action-bar">
            <button type="button" className="cp-quit" onClick={leaveRoom}>
              <FontAwesomeIcon icon={faRightFromBracket} aria-hidden />
              <span>{t("competition.quit_room")}</span>
            </button>
            <div className="cp-action-slot" ref={setActionBar} />
          </div>
        </div>

        <Leaderboard scores={scores} userId={userId} myProgress={progress.current ? progress : null} />
      </div>
    </section>
  );
}
