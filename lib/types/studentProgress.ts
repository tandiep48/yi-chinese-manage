// lib/types/studentProgress.ts
// Admin/analyst view of one student's progress (/api/admin/student-progress).

import type { z } from "zod";
import type {
  activitySchema,
  studentListSchema,
  studentProgressSchema,
  studentSchema,
} from "@/lib/api/schemas/student_progress";

export type Student = z.infer<typeof studentSchema>;
export type StudentList = z.infer<typeof studentListSchema>;
export type StudentProgress = z.infer<typeof studentProgressSchema>;
export type StudentLesson = StudentProgress["lessons"][number];

export type ActivityPeriod = "day" | "week" | "month";

export interface ActivityQuery {
  period: ActivityPeriod;
  date_from: string; // YYYY-MM-DD, included
  date_to: string; // YYYY-MM-DD, included
  include_old: boolean;
}

export type Activity = z.infer<typeof activitySchema>;
export type ActivityItem = Activity["items"][number];
export type ActivityMeasures = Activity["totals"];
