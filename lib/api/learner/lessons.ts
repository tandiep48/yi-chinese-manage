import type { LessonGrammarRule, LessonPassageDetail, LessonSessionResponse, PickerPassage, PickerProgressSummary } from "@/lib/types/lesson";
import type { LessonVocabRow } from "@/lib/types/vocab";
import {
  hskLevelFromPassageId,
  isBookPassageId,
  nextLessonFirstPassageId,
} from "@/lib/lessons/lessons";
import { guestPickerProgress } from "@/lib/lessons/guestProgress";
import { legacyApiFetch, UnauthenticatedError } from "../client";

// The level's passage catalog (lessons + parts) is static within a session, and
// several callers want it at once — the study sidebar, the lesson flow (ordered part
// ids for cross-part advance) and the next-lesson resolver. Memoize the in-flight /
// resolved promise per level so they share one request instead of each refetching;
// progress (getPickerProgress) is deliberately NOT cached, as it changes as the
// learner works. A failed fetch is evicted so a later call can retry.
const passagesCache = new Map<string, Promise<PickerPassage[]>>();

// Dropped when the UI language changes: passage titles are server-built in the
// account's language, so a stale list would keep showing the old language.
export function clearPassagesCache(): void {
  passagesCache.clear();
}

export function getPassages(hskLevel: string): Promise<PickerPassage[]> {
  const cached = passagesCache.get(hskLevel);
  if (cached) return cached;
  const pending = legacyApiFetch<{ passages: PickerPassage[] }>(
    `/api/lesson/passages?hsk_level=${encodeURIComponent(hskLevel)}`
  ).then((r) => r.passages);
  pending.catch(() => passagesCache.delete(hskLevel));
  passagesCache.set(hskLevel, pending);
  return pending;
}

// The first part of the next lesson for the lesson flow's "roll on to the next
// lesson" step. Resolved client-side from the level's passage list (no next-lesson
// endpoint exists yet); soft-fails to null so the flow just ends on a fetch error
// or at the last lesson of the level.
export function resolveNextLessonFirstPart(currentPassageId: string): Promise<string | null> {
  if (!currentPassageId || isBookPassageId(currentPassageId)) return Promise.resolve(null);
  return getPassages(hskLevelFromPassageId(currentPassageId))
    .then((passages) => nextLessonFirstPassageId(currentPassageId, passages))
    .catch(() => null);
}

// A signed-out visitor gets the progress kept in this browser. Any other failure
// resolves null (rather than throwing), same as the legacy picker's soft-fail: progress
// bars are an enhancement, not a blocker for browsing lessons.
export function getPickerProgress(hskLevel: string): Promise<PickerProgressSummary | null> {
  return legacyApiFetch<PickerProgressSummary>(
    `/api/lesson/picker-progress?hsk_level=${encodeURIComponent(hskLevel)}`
  )
    .catch((err) => {
      if (err instanceof UnauthenticatedError) return getPassages(hskLevel).then(guestPickerProgress);
      throw err;
    })
    .catch(() => null);
}

export function getLessonPassageDetail(passageId: string): Promise<LessonPassageDetail> {
  return legacyApiFetch<{ passage: LessonPassageDetail }>(
    `/api/lesson/passage/${encodeURIComponent(passageId)}`
  ).then((r) => r.passage);
}

export function getLessonPassageVocab(passageId: string): Promise<LessonVocabRow[]> {
  return legacyApiFetch<{ lesson_id: string; vocab: LessonVocabRow[] }>(
    `/api/lesson/vocab/${encodeURIComponent(passageId)}`
  ).then((r) => r.vocab);
}

// Lesson-wide grammar rules for the passage's lesson (all parts), id-ordered.
export function getPassageGrammar(passageId: string): Promise<LessonGrammarRule[]> {
  return legacyApiFetch<{ grammar: LessonGrammarRule[] }>(
    `/api/lesson/grammar/${encodeURIComponent(passageId)}`
  ).then((r) => r.grammar ?? []);
}

// ── Lesson trainer ──────────────────────────────────────────────────────────
// Mirrors POST /api/lesson/{start,submit,part-complete}, raw JSON. A visitor can start a
// free lesson; the two that record results need an account and soft-fail without one.

// Build a graded session: a single passage (part mode) or several (master mode).
// Throws on failure (e.g. 404 no tasks) — the caller shows the error / redirects.
export function startLessonSession(
  passageIds: string[],
  mode: "part" | "master"
): Promise<LessonSessionResponse> {
  return legacyApiFetch<LessonSessionResponse>(`/api/lesson/start`, {
    method: "POST",
    body: JSON.stringify(
      mode === "master" ? { lesson_ids: passageIds, mode } : { lesson_id: passageIds[0], mode }
    ),
  });
}

export interface LessonAnswerPayload {
  session_id: number;
  lesson_id: string;
  line_id: number;
  type: string;
  user_answer: string;
  correct_answer: string;
  is_correct: boolean;
  response_time_ms: number;
  game_info: Record<string, unknown>;
}

// Log one answer. Fire-and-forget (best-effort, like the legacy trainer) — never throws.
export function submitLessonAnswer(payload: LessonAnswerPayload): Promise<void> {
  return legacyApiFetch<unknown>(`/api/lesson/submit`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
    .then(() => undefined)
    .catch(() => undefined);
}

// Save the round's score. The server only stores it at/above the pass threshold (part)
// or as a % (master), and grants word mastery only on a perfect round. Best-effort.
export function completeLessonPart(
  passageId: string,
  total: number,
  correct: number,
  mode: "part" | "master"
): Promise<void> {
  return legacyApiFetch<unknown>(`/api/lesson/part-complete`, {
    method: "POST",
    body: JSON.stringify({ lesson_id: passageId, total, correct, mode }),
  })
    .then(() => undefined)
    .catch(() => undefined);
}
