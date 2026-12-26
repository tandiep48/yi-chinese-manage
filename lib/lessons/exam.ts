// lib/lessons/exam.ts
// An exam is a whole-lesson vocab or lesson trainer run inside the lesson page
// (LessonFlow). The link carries the skills picked beforehand, so a refresh restarts the
// same exam: /learner/lesson?lesson_id=H2_1_1&master=vocab&types=typing,listen

export type ExamEngine = "vocab" | "lesson";

// The skill ids each trainer knows, in the order the skill picker lists them.
export const EXAM_SKILLS = {
  vocab: ["typing", "listen", "reading"],
  lesson: ["listening", "meaning", "typing", "reorder"],
} as const;

export function examHref(lessonId: string, engine: ExamEngine, types: string[] = []): string {
  const params = new URLSearchParams({ lesson_id: lessonId, master: engine });
  if (types.length) params.set("types", types.join(","));
  return `/learner/lesson?${params}`;
}

export interface ExamRequest {
  engine: ExamEngine;
  // The picked skills. Without any, the flow asks before it starts.
  types?: string[];
}

export function readExam(params: { get(name: string): string | null }): ExamRequest | undefined {
  const engine = params.get("master");
  if (engine !== "vocab" && engine !== "lesson") return undefined;
  const known: readonly string[] = EXAM_SKILLS[engine];
  const types = (params.get("types") ?? "").split(",").filter((type) => known.includes(type));
  return types.length ? { engine, types } : { engine };
}
