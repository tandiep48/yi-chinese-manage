"use client";

// hooks/competition/useCompetitionTrainer.ts
// The in-room vocab trainer for Learn Together, porting startTrainer() /
// resolveRoomWords() / resolveBookWords() / emitVocabAnswer() from
// Learning/web_app/static/competition/competition.js. It reuses the solo trainer's
// activity builder and activity components; only the scoring destination differs —
// every answer goes straight out over the socket instead of being batched to REST.
//
// Where the words come from depends on the room: a vocab room resolves the public
// passage vocabulary on the client, while a book room fetches the pool the server
// froze at session start from the participant set — every player must call that
// endpoint rather than compute locally, so all players get an identical list.

import { useCallback, useEffect, useState } from "react";
import { resolveTrainerWords } from "@/lib/api/learner/vocabTrainer";
import { getSessionBookWords } from "@/lib/api/learner/competition";
import { vocabActivityTypes } from "@/lib/competition/roomLogic";
import type { PlayProgress } from "@/lib/competition/playProgress";
import { buildActivities, type Activity, type TrainerWord } from "@/lib/lessons/vocabTrainer";
import type { CompetitionRoom, CompetitionSession } from "@/lib/types/competition";

export type CompetitionTrainerStatus = "loading" | "playing" | "empty";

export function useCompetitionTrainer({
  room,
  session,
  onAnswer,
  onFinish,
}: {
  room: CompetitionRoom | null;
  session: CompetitionSession | null;
  onAnswer: (
    word: string,
    activityType: string,
    isCorrect: boolean,
    responseMs: number,
    wrongAttempts: number
  ) => void;
  onFinish: () => void;
}) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [noWords, setNoWords] = useState(false);
  const [index, setIndex] = useState(0);

  // Keyed on a primitive, not the room object: every room_state broadcast (a member
  // joining, the host saving settings) hands back a fresh room with a fresh
  // lesson_ids array, which would otherwise cancel the in-flight word fetch and
  // rebuild the activities mid-game.
  const passageKey = (room?.lesson_ids ?? []).join(",");
  const activityType = room?.activity_type;
  const isBook = room?.category === "book";
  const sessionId = session?.id ?? null;

  useEffect(() => {
    let cancelled = false;
    const passageIds = passageKey ? passageKey.split(",") : [];
    if (!passageIds.length) return;
    if (isBook && !sessionId) return;

    const load = isBook
      ? getSessionBookWords(sessionId as number)
      : resolveTrainerWords({ lesson_ids: passageIds });

    load.then((rows) => {
      if (cancelled) return;
      if (!rows.length) {
        setNoWords(true);
        return;
      }
      setActivities(buildActivities(rows as TrainerWord[], vocabActivityTypes(activityType)));
      setIndex(0);
    });
    return () => {
      cancelled = true;
    };
  }, [passageKey, activityType, isBook, sessionId]);

  // Derived rather than stored, so the effect never sets state synchronously.
  const status: CompetitionTrainerStatus =
    !passageKey || noWords ? "empty" : activities.length ? "playing" : "loading";

  // The activity components report (row, type, answer, isCorrect, ms, wrongAttempts);
  // the socket only needs the word and the score-relevant fields.
  const recordAnswer = useCallback(
    (
      row: TrainerWord,
      type: string,
      _userAnswer: string,
      isCorrect: boolean,
      responseMs: number,
      wrongAttempts = 0
    ) => {
      onAnswer(row.word, type, isCorrect, responseMs, wrongAttempts);
    },
    [onAnswer]
  );

  // onFinish sets state in the parent, so it must run from the event handler, never
  // from inside a setIndex updater (React runs updaters during render).
  const advance = useCallback(() => {
    const next = index + 1;
    if (next >= activities.length) onFinish();
    else setIndex(next);
  }, [index, activities.length, onFinish]);

  const activity = activities[index] ?? null;
  const totalGroups = activities.length ? activities[activities.length - 1].groupIndex + 1 : 1;
  const progress: PlayProgress = {
    current: activity ? activity.groupIndex + 1 : 0,
    total: totalGroups,
  };

  return { status, activity, activityKey: index, progress, recordAnswer, advance };
}
