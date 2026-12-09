// lib/lessons/lessons.ts
// HSK level metadata + helpers for grouping/sorting real API passages into
// the lesson picker flow (HSK level → lesson → part). Ported from
// Learning/web_app/static/shared/passage_picker.js's Picker object.
import { LESSON_CONSTANTS, LESSON_COLORS } from './constants';
import type { PickerPassage, PickerProgressEntry } from "@/lib/types/lesson";

export interface HskLevel {
  key: string; // "HSK1"
  level: number; // 1
  label: string; // "HSK 1"
  color: string; // level-card background
  hasCover: boolean; // false -> no cover artwork yet, show the label as text
}

export interface Progress {
  learnedWords: number;
  totalWords: number;
  progressPct: number;
}

export const HSK_LEVELS: HskLevel[] = LESSON_CONSTANTS.HSK_LEVELS;

// Hardcoded pinyin-guide passage id injected in place of HSK1 lesson 1's real
// (incomplete) rows, and the "Numbers" pseudo-lesson-part — mirrors
// passage_picker.js's HSK1 special-casing exactly.
export const PINYIN_PASSAGE_ID = 'H1_1_1';
export const NUMBER_PART_ID = 'H1_5_99';

export function getLevel(key: string): HskLevel | undefined {
  return HSK_LEVELS.find((l) => l.key.toLowerCase() === key.toLowerCase());
}

// Per-lesson header tint, keyed "H<level>-<lesson>" (e.g. HSK1 + "2" -> "H1-2").
// Returns undefined when the lesson has no mapped color. Mirrors the legacy
// passage_picker.js LESSON_COLORS lookup.
export function lessonColor(hskKey: string, lessonNum: string | number): string | undefined {
  const h = hskKey.toUpperCase().replace("HSK", "H");
  return LESSON_COLORS[`${h}-${lessonNum}`];
}

export function isNumberPart(passageId: string): boolean {
  return passageId === NUMBER_PART_ID;
}

// Passage-id prefix → HSK level key. Mirrors passage_picker.js / sidebar.js's
// SIDEBAR_HSK_MAP (H79 is the legacy HSK 7-9 band; HSK v3 rows use H7/H8/H9).
const PREFIX_TO_LEVEL: Record<string, string> = {
  H1: "HSK1", H2: "HSK2", H3: "HSK3", H4: "HSK4",
  H5: "HSK5", H6: "HSK6", H7: "HSK7", H8: "HSK8", H9: "HSK9",
  H79: "HSK7-9",
};

// The HSK level a passage belongs to, e.g. "H2_2_2" -> "HSK2".
export function hskLevelFromPassageId(passageId: string): string {
  const prefix = passageId.split("_")[0];
  return PREFIX_TO_LEVEL[prefix] ?? prefix;
}

// Book passages are "<book_code>_<lesson>_<part>" (e.g. AML_1_1); the prefix is
// a book code rather than an "H<level>" HSK level. Mirrors sidebar.js.
export function isBookPassageId(passageId: string): boolean {
  const prefix = passageId.split("_")[0];
  return !!prefix && !/^H\d+$/i.test(prefix);
}

// The part-selection (part picker) route for a passage's lesson — the HSK level
// or book lesson page. Mirrors goBackToPartSelection() in the legacy sidebar.
export function partPickerHref(passageId: string): string {
  const seg = passageId.split("_");
  const lesson = seg.length >= 2 ? seg[1] : "";
  const base = isBookPassageId(passageId)
    ? `/learner/books/${seg[0]}`
    : `/learner/hsk/${hskLevelFromPassageId(passageId)}`;
  return `${base}/${lesson}`;
}

export function toProgress(entry: PickerProgressEntry | undefined): Progress {
  if (!entry) return { learnedWords: 0, totalWords: 0, progressPct: 0 };
  return {
    learnedWords: entry.learned_words,
    totalWords: entry.total_words,
    progressPct: entry.progress_pct,
  };
}

// e.g. "H1_10_3" -> 3; the number part always sorts first within its lesson.
export function getPartNumber(passageId: string): number {
  if (isNumberPart(passageId)) return 0;
  const parts = passageId.split('_');
  const n = parts.length >= 3 ? Number(parts[2]) : Number.MAX_SAFE_INTEGER;
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}

export function sortPartsByNumber(passages: PickerPassage[]): PickerPassage[] {
  return [...passages].sort((a, b) => getPartNumber(a.lesson_id) - getPartNumber(b.lesson_id));
}

export function sortLessonNums(lessonNums: string[]): string[] {
  return [...lessonNums].sort((a, b) => {
    if (a === 'Other') return 1;
    if (b === 'Other') return -1;
    return Number(a) - Number(b);
  });
}

// Client-side lesson search for the HSK picker: a case-insensitive substring match
// on the lesson title and its number (e.g. "3" or a word in the title). An empty
// query returns everything. Generic over the row shape so it has no dependency on
// the picker hook's type.
export function filterLessonsByQuery<T extends { lesson: string; title?: string }>(
  lessons: readonly T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...lessons];
  return lessons.filter(
    (ls) => ls.lesson.toLowerCase().includes(q) || (ls.title ?? "").toLowerCase().includes(q)
  );
}

// Lesson title = the part-1 passage's title, falling back to any part with one.
export function lessonTitle(passages: PickerPassage[]): string | undefined {
  const part1 = passages.find((p) => p.lesson_id.split('_')[2] === '1');
  if (part1?.title) return part1.title;
  return passages.find((p) => p.title)?.title ?? undefined;
}

// The first part of the lesson that follows the one `currentPassageId` belongs to,
// within the same HSK level — used by the lesson flow to roll on to the next lesson
// after a part's Grammar/Translation are done. Lessons order by number (sortLessonNums)
// and parts by part number (sortPartsByNumber, so the number part / part 1 comes
// first). Returns null when it is the last lesson of the level, or for a book part
// (books have no milestone flow).
export function nextLessonFirstPassageId(
  currentPassageId: string,
  passages: PickerPassage[]
): string | null {
  if (!currentPassageId || isBookPassageId(currentPassageId)) return null;
  const level = hskLevelFromPassageId(currentPassageId);
  const grouped = groupPassagesByLesson(level, passages);
  const lessonNums = sortLessonNums(Object.keys(grouped));
  const currentLesson = currentPassageId.split("_")[1];
  const idx = lessonNums.indexOf(currentLesson);
  if (idx < 0 || idx + 1 >= lessonNums.length) return null;
  const nextParts = sortPartsByNumber(grouped[lessonNums[idx + 1]] ?? []);
  return nextParts[0]?.lesson_id ?? null;
}

// Group a level's passages by lesson number, applying the same HSK1 lesson-1
// (pinyin) and "Numbers" part fix-ups as the legacy picker.
export function groupPassagesByLesson(
  levelKey: string,
  passages: PickerPassage[]
): Record<string, PickerPassage[]> {
  let list = passages;

  if (levelKey.toUpperCase() === 'HSK1') {
    list = list.filter((p) => !p.lesson_id.startsWith('H1_1_'));
    list = [...list, { lesson_id: PINYIN_PASSAGE_ID, hsk_level: 'HSK1' }];
    if (!list.some((p) => p.lesson_id === NUMBER_PART_ID)) {
      list = [...list, { lesson_id: NUMBER_PART_ID, hsk_level: 'HSK1', title: 'Number' }];
    }
  }

  const grouped: Record<string, PickerPassage[]> = {};
  for (const p of list) {
    const idParts = p.lesson_id.split('_');
    const lessonNum = idParts.length >= 2 ? idParts[1] : 'Other';
    (grouped[lessonNum] ??= []).push(p);
  }
  return grouped;
}
