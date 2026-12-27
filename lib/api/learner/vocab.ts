// lib/api/learner/vocab.ts
// Learner-facing vocab endpoints for the Lesson Summary word popup — the batch
// word lookup and the personal saved-word list. Mirrors Learning/web_app/routes/
// vocab/vocab_routes.py (/api/vocab/lookup-batch, /api/vocab/saved). Raw
// (non-enveloped) JSON, login-required — use legacyApiFetch. Distinct from the
// admin vocab CRUD in lib/api/vocab.ts.

import type { SavedBook, SavedSense, VocabLookupMap, VocabMode, VocabTableResponse } from "@/lib/types/vocab";
import type { PickerPassage } from "@/lib/types/lesson";
import { legacyApiFetch } from "../client";
import {
  vocabTableQuerySchema,
  vocabReviewQuerySchema,
  vocabSearchQuerySchema,
  learnedVocabQuerySchema,
  savedWordBodySchema,
} from "../schemas/learner_vocab";

// Books the current user has saved words in (populates the "Book" mode picker).
// Login-required; soft-fails to [] when signed out, like the legacy loadSavedBooks().
export function getSavedBooks(): Promise<SavedBook[]> {
  return legacyApiFetch<{ books: SavedBook[] }>(`/api/vocab/saved-books`)
    .then((r) => r.books ?? [])
    .catch(() => []);
}

// Book passages the user has saved words in, driving the Book-mode Lesson/Part
// picker (a book passage_id encodes {CODE}_{lesson}_{part}). Reuses the existing
// endpoint the Learn Together book room was built on. Soft-fails to [] like the
// other picker reads. The rows only carry a passage_id; `hsk_level` is filled in
// empty so they satisfy PickerPassage for the shared grouping helpers.
export function getBookPassages(bookCode: string): Promise<PickerPassage[]> {
  if (!bookCode) return Promise.resolve([]);
  return legacyApiFetch<{ passages: { lesson_id: string }[] }>(
    `/api/competition/book-passages?book_code=${encodeURIComponent(bookCode)}`
  )
    .then((r) => (r.passages ?? []).map((p) => ({ lesson_id: p.lesson_id, hsk_level: "" })))
    .catch(() => []);
}

// Batch-resolve words to { pinyin, meaning_vn, meaning_en, audio_key, senses }. Words not
// in the vocabulary are omitted from the map. The backend caps the query at 80
// words, so callers should chunk larger sets. A visitor gets the words of `lessonId` only.
export function lookupWordsBatch(words: string[], lessonId: string): Promise<VocabLookupMap> {
  if (words.length === 0) return Promise.resolve({});
  return legacyApiFetch<VocabLookupMap>(
    `/api/vocab/lookup-batch?lesson_id=${encodeURIComponent(lessonId)}&words=${encodeURIComponent(words.join(","))}`
  );
}

// The senses the learner saved for a book-lesson passage, one per saved word_id.
export function getSavedSenses(passageId: string): Promise<SavedSense[]> {
  return legacyApiFetch<{ lesson_id: string; senses: SavedSense[] }>(
    `/api/vocab/saved?lesson_id=${encodeURIComponent(passageId)}`
  ).then((r) => r.senses ?? []);
}

function changeSavedSense(method: "POST" | "DELETE", passageId: string, wordId: number) {
  const body = savedWordBodySchema.parse({ lesson_id: passageId, word_id: wordId });
  return legacyApiFetch<unknown>(`/api/vocab/saved`, {
    method,
    body: JSON.stringify(body),
  }).then(() => undefined);
}

// Save / remove one sense (word_id) of a word in the passage's list.
export function addSavedSense(passageId: string, wordId: number): Promise<void> {
  return changeSavedSense("POST", passageId, wordId);
}

export function removeSavedSense(passageId: string, wordId: number): Promise<void> {
  return changeSavedSense("DELETE", passageId, wordId);
}

// GET /api/vocab/has_history — whether the user has any vocab-practice history.
// The Recommend page uses it to show the "new user" welcome instead of the plain
// empty state when there are zero recommendations. Soft-fails to true so a broken
// call falls back to the regular empty state (matches the legacy try/catch).
export function getVocabHasHistory(): Promise<boolean> {
  return legacyApiFetch<{ has_history: boolean }>(`/api/vocab/has_history`)
    .then((r) => Boolean(r.has_history))
    .catch(() => true);
}

// ── Vocab selection table (the training-selection page) ─────────────────────

export interface VocabTableParams {
  mode: VocabMode;
  hskLevel?: string;
  // Standard mode: the selected passage_ids (H<level>_<lesson>_<part>).
  passages?: string[];
  // Book mode: the selected book code.
  bookCode?: string;
  page: number;
  pageSize: number;
}

// Loads a page of the vocab table for the free / standard / book / unsure /
// unlearn modes. `recent` is served by getLearnedVocab instead — it lives on a
// different route and the /table endpoint rejects it. Mirrors loadVocabTable() in
// Learning/web_app/static/vocab/vocab_select.js.
export function getVocabTable(
  params: VocabTableParams
): Promise<VocabTableResponse> {
  const body = vocabTableQuerySchema.parse({
    mode: params.mode,
    page: params.page,
    page_size: params.pageSize,
    ...(params.hskLevel ? { hsk_level: params.hskLevel } : {}),
    ...(params.mode === "standard" ? { passages: params.passages ?? [] } : {}),
    ...(params.mode === "book" && params.bookCode ? { book_code: params.bookCode } : {}),
  });
  return legacyApiFetch<VocabTableResponse>("/api/vocab/table/query", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// POST /api/vocab/review/query — the combined, priority-ordered review list behind
// the dashboard's Review card (critical > unsure > incomplete). Same normalized rows
// and pagination envelope as /api/vocab/table/query. Mirrors get_review_list_query()
// in Learning/web_app/routes/vocab/vocab_routes.py.
export function getVocabReview(
  page: number,
  pageSize: number
): Promise<VocabTableResponse> {
  const body = vocabReviewQuerySchema.parse({ page, page_size: pageSize });
  return legacyApiFetch<VocabTableResponse>("/api/vocab/review/query", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// POST /api/vocab/review-recent/query — the "Review word" tab: unlearned ∪ unsure
// words ordered by most recent practice attempt, capped at 100 server-side. Same
// normalized rows and pagination envelope as /review/query. Mirrors
// get_recent_review_list_query() in Learning/web_app/routes/vocab/vocab_routes.py.
export function getReviewRecent(
  page: number,
  pageSize: number
): Promise<VocabTableResponse> {
  const body = vocabReviewQuerySchema.parse({ page, page_size: pageSize });
  return legacyApiFetch<VocabTableResponse>("/api/vocab/review-recent/query", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// GET /api/vocab/review/count — how many words are waiting in the review list.
// Use this for a count, NEVER getVocabReview with a small page_size: /review
// paginates in Python after loading the whole vocabulary table (uncached), so a
// small page costs exactly as much as a large one. This route skips that load.
export function getVocabReviewCount(): Promise<number> {
  return legacyApiFetch<{ total: number }>("/api/vocab/review/count").then(
    (r) => r.total
  );
}

// The `recent` mode: the user's mastered words, most-recent first.
export function getLearnedVocab(
  page: number,
  pageSize: number
): Promise<VocabTableResponse> {
  const body = learnedVocabQuerySchema.parse({ page, page_size: pageSize });
  return legacyApiFetch<VocabTableResponse>("/api/user/learned-vocab/query", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// Debounced vocabulary search across word / pinyin / meanings.
export function searchVocab(
  query: string,
  page: number,
  pageSize: number
): Promise<VocabTableResponse> {
  const body = vocabSearchQuerySchema.parse({
    page,
    page_size: pageSize,
    ...(query && query.trim() ? { q: query } : {}),
  });
  return legacyApiFetch<VocabTableResponse>("/api/vocab/search/query", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
