"use client";

// hooks/vocab/useSavedWords.ts
// The learner's personal saved-word list for a book-lesson passage, backing the
// word popup's "Add to list" toggles. A word can have several senses, and the list
// holds the ones the learner picked, by word_id. Ported from loadSavedWords()/
// toggleSavedWord() in Learning/web_app/static/reading/reading.js. Only book lessons
// have a personal list, so this is disabled (and never fetches) for HSK passages.

import { useCallback, useEffect, useState } from "react";
import { getSavedSenses, addSavedSense, removeSavedSense } from "@/lib/api/learner/vocab";
import type { LessonPassageDetail } from "@/lib/types/lesson";

interface UseSavedWordsReturn {
  enabled: boolean;
  // Saved sense ids (vocabulary.id).
  saved: Set<number>;
  toggle: (wordId: number) => Promise<void>;
}

function flipped(set: Set<number>, wordId: number, on: boolean): Set<number> {
  const next = new Set(set);
  if (on) next.add(wordId);
  else next.delete(wordId);
  return next;
}

export function useSavedWords(passage: LessonPassageDetail | null): UseSavedWordsReturn {
  const passageId = passage?.lesson_id ?? "";
  const enabled = Boolean(passage?.book_code && passageId);
  const [saved, setSaved] = useState<Set<number>>(new Set());

  useEffect(() => {
    let cancelled = false;
    if (!enabled) {
      setSaved(new Set());
      return;
    }
    getSavedSenses(passageId)
      .then((senses) => !cancelled && setSaved(new Set(senses.map((s) => s.word_id))))
      .catch(() => {
        /* leave empty on failure, matching the legacy page */
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, passageId]);

  const toggle = useCallback(
    async (wordId: number) => {
      if (!enabled || !wordId) return;
      const wasSaved = saved.has(wordId);
      // Optimistic update; revert on failure.
      setSaved((prev) => flipped(prev, wordId, !wasSaved));
      try {
        if (wasSaved) await removeSavedSense(passageId, wordId);
        else await addSavedSense(passageId, wordId);
      } catch {
        setSaved((prev) => flipped(prev, wordId, wasSaved));
      }
    },
    [enabled, passageId, saved]
  );

  return { enabled, saved, toggle };
}
