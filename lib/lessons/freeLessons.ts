// lib/lessons/freeLessons.ts
// Free learning: a visitor without an account may study the first lessons of every HSK
// level. The API enforces the same rule (Learning/web_app/routes/auth/lesson_access.py);
// keep the two in step.

export const FREE_LESSONS_PER_LEVEL = 2;

export function isFreeLessonNumber(lesson: string): boolean {
  return /^[1-9]\d*$/.test(lesson) && Number(lesson) <= FREE_LESSONS_PER_LEVEL;
}

// A part id such as "H2_1_3".
export function isFreeLesson(lessonId: string): boolean {
  const match = /^H[1-9]_(\d+)_\d+$/.exec(lessonId);
  return !!match && isFreeLessonNumber(match[1]);
}

// "open", "locked" (a lesson that needs an account) or "login" (an account-only page).
export type GuestAccess = "open" | "locked" | "login";

const OPEN_PAGES = new Set([
  "/learner", // shows its own signed-out view
  "/learner/login",
  "/learner/register",
  "/learner/hsk",
  "/learner/lesson/basic-pinyin", // HSK 1 lesson 1
  "/learner/lesson/advanced-pinyin",
]);

// Study pages that name their part in ?lesson_id=. Without one the page has nothing to
// show, or runs a selection that the API checks.
const LESSON_PAGES = new Set([
  "/learner/lesson",
  "/learner/grammar",
  "/learner/translation",
  "/learner/vocab-learning",
  "/learner/lesson-learning",
  "/learner/lesson-training",
  "/learner/vocab-training-batch",
]);

export const isLessonPage = (pathname: string) => LESSON_PAGES.has(pathname);

export function guestAccess(pathname: string, lessonId?: string | null): GuestAccess {
  if (OPEN_PAGES.has(pathname)) return "open";
  if (isLessonPage(pathname)) return !lessonId || isFreeLesson(lessonId) ? "open" : "locked";
  // /learner/hsk/<level> and /learner/hsk/<level>/<lesson>
  const [, lesson] = /^\/learner\/hsk\/[^/]+(?:\/([^/]+))?$/.exec(pathname) ?? [null, null];
  if (lesson === null) return "login";
  return lesson === undefined || isFreeLessonNumber(lesson) ? "open" : "locked";
}
