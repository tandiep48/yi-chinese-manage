/**
 * Learner routes the responsive guard checks. Session-gated screens (lesson
 * study/trainer, practice/exam runners, vocab trainer, competition active
 * screens) are omitted — they only render inside a live session and are covered
 * manually during fixes (see docs/responsive-audit.md).
 */

export const PUBLIC_ROUTES = [
  "/learner/login",
  "/learner/register",
  "/learner/grammar",
  "/learner/lesson/basic-pinyin",
  "/learner/lesson/advanced-pinyin",
  // Free lessons, open to visitors; the last one shows the "needs an account" panel.
  "/learner/hsk/HSK3",
  "/learner/hsk/HSK3/2",
  "/learner/lesson?lesson_id=H3_2_1",
  "/learner/lesson?lesson_id=H3_3_1",
  "/learner/lesson?lesson_id=H1_2_1&master=lesson&types=meaning", // exam
];

export const AUTH_ROUTES = [
  "/learner", // dashboard
  "/learner/vocab",
  "/learner/practice",
  "/learner/exam",
  "/learner/profile",
  "/learner/recommend",
  "/learner/vocab-review",
  "/learner/translation",
  "/learner/vocab-learning",
  "/learner/learn-together",
  "/learner/hsk/HSK2", // lesson picker (cards + progress bars)
  "/learner/hsk/HSK2/2", // part picker (long titles must not clip the bars)
];
