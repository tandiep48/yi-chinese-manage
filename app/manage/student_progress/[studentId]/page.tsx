// app/manage/student_progress/[studentId]/page.tsx
// One student's progress.

import { notFound } from "next/navigation";
import { StudentDetailPage } from "@/components/page/student_progress/StudentDetailPage";

export default async function Page({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  if (!/^\d+$/.test(studentId)) notFound();
  // Keyed so one student's numbers never show under another's name.
  return <StudentDetailPage key={studentId} studentId={Number(studentId)} />;
}
