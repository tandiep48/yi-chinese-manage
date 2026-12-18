"use client";

// hooks/manage/useStudentProgress.ts
// One student's progress report. Key the component by student: data is never reset.

import { useEffect, useState } from "react";
import { getStudentProgress } from "@/lib/api/manage/studentProgress";
import type { StudentProgress } from "@/lib/types/studentProgress";

export function useStudentProgress(studentId: number) {
  const [data, setData] = useState<StudentProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getStudentProgress(studentId)
      .then((progress) => !cancelled && setData(progress))
      .catch(
        (e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load the student")
      );
    return () => {
      cancelled = true;
    };
  }, [studentId]);

  return { data, error };
}
