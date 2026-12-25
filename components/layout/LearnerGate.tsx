"use client";

// components/layout/LearnerGate.tsx
// What a visitor without an account may open (rules: lib/lessons/freeLessons.ts). An
// account-only page sends them to the login page; a lesson past the free ones shows
// LockedLesson. Signed-in learners, and everyone while the session is still being
// checked, see the page itself. This is UX only: the API enforces the same rules.

import { Suspense, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useIsGuest } from "@/components/auth/useIsGuest";
import { LockedLesson } from "@/components/page/learner/auth/LockedLesson";
import { guestAccess, isLessonPage } from "@/lib/lessons/freeLessons";

interface GateProps {
  pathname: string;
  lessonId?: string | null;
  children: React.ReactNode;
}

function Gate({ pathname, lessonId, children }: GateProps) {
  const router = useRouter();
  const guest = useIsGuest();
  const access = guest ? guestAccess(pathname, lessonId) : "open";

  useEffect(() => {
    if (access === "login") router.replace("/learner/login");
  }, [access, router]);

  if (access === "login") return null;
  return access === "locked" ? <LockedLesson /> : <>{children}</>;
}

function LessonGate(props: GateProps) {
  const lessonId = useSearchParams().get("lesson_id");
  return <Gate {...props} lessonId={lessonId} />;
}

export function LearnerGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Only the lesson pages read the query string, which needs a Suspense boundary; the
  // others keep their prerendered HTML.
  if (!isLessonPage(pathname)) return <Gate pathname={pathname}>{children}</Gate>;
  return (
    <Suspense fallback={null}>
      <LessonGate pathname={pathname}>{children}</LessonGate>
    </Suspense>
  );
}
