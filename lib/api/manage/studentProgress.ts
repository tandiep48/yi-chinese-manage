// lib/api/manage/studentProgress.ts
// Read-only reports on students, for roles holding student_progress:read.

import type { Activity, ActivityQuery, StudentList, StudentProgress } from "@/lib/types/studentProgress";
import { apiFetch } from "../client";
import { activitySchema, studentListSchema, studentProgressSchema } from "../schemas/student_progress";

const BASE = "/api/admin/student-progress";

function query(path: string, body: object): Promise<unknown> {
  return apiFetch(`${BASE}${path}/query`, { method: "POST", body: JSON.stringify(body) });
}

export async function listStudents(
  page: number,
  pageSize: number,
  search: string
): Promise<StudentList> {
  return studentListSchema.parse(await query("", { page, page_size: pageSize, search }));
}

export async function getStudentProgress(studentId: number): Promise<StudentProgress> {
  return studentProgressSchema.parse(await apiFetch(`${BASE}/${studentId}`));
}

export async function getStudentActivity(
  studentId: number,
  range: ActivityQuery
): Promise<Activity> {
  return activitySchema.parse(await query(`/${studentId}/activity`, range));
}
