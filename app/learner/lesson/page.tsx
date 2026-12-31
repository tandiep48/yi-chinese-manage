"use client";

// app/learner/lesson/page.tsx
// The lesson-part study page — the two-domain view a learner lands on after
// selecting a part (e.g. HSK 2 · Lesson 2 · Part 2). The shared Word Summary /
// Lesson Summary tab bar, each tab a study panel whose Learn/Train footer actions
// are now wired: Word Summary → flash cards / vocab trainer; Lesson Summary → the
// per-line lesson-card viewer / lesson trainer. Ported from
// Learning/web_app/templates/{vocab_learning,reading} + static/reading/reading.js.

import { Suspense, useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faListUl, faBookOpen } from "@fortawesome/free-solid-svg-icons";
import { useLessonOverview } from "@/hooks/lesson/useLessonOverview";
import { WordSummary } from "@/components/page/learner/lesson/WordSummary";
import { LessonSummary } from "@/components/page/learner/lesson/LessonSummary";
import { LessonStudyShell } from "@/components/page/learner/lesson/LessonStudyShell";
import { LessonFlow } from "@/components/page/learner/lesson/LessonFlow";
import {
  TrainTypePicker,
  type TrainerEngine,
} from "@/components/page/learner/trainer/TrainTypePicker";
import { useT } from "@/components/i18n/I18nProvider";
import { readExam } from "@/lib/lessons/exam";
import { isBookPassageId } from "@/lib/lessons/lessons";

type Domain = "vocab" | "lesson";

export default function LessonPage() {
  return (
    <Suspense fallback={null}>
      <LessonPageContent />
    </Suspense>
  );
}

// HSK parts run the lesson flow (docs/plans/dashboard-tabs.md §10); book parts keep the
// tabbed page, because books have no curated vocab and so have no steps 1-3. The id alone
// tells them apart, so the flow opens at once and is the only one to load the part.
function LessonPageContent() {
  const passageId = useSearchParams().get("lesson_id") ?? "";
  return passageId && !isBookPassageId(passageId) ? (
    <HskLesson passageId={passageId} />
  ) : (
    <BookLesson passageId={passageId} />
  );
}

// The milestone across every part, then Grammar, Translation and on to the next lesson —
// the same component the dashboard Lesson tab mounts.
function HskLesson({ passageId }: { passageId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const stepParam = Number(searchParams.get("step"));
  const initialStep = stepParam >= 1 && stepParam <= 6 ? stepParam : undefined;

  // ?master= opens the flow on an exam: from the part picker (with the picked skills),
  // or from the sidebar of a page that has no flow of its own (Grammar / Translation).
  const initialExam = readExam(searchParams);

  // Mirror the milestone's step into the URL so a refresh lands back on it.
  // Shallow (replace, not push), matching the learner home's ?tab= handling.
  const onStepChange = useCallback(
    (step: number) => {
      const params = new URLSearchParams(searchParams.toString());
      if (String(step) === params.get("step")) return;
      params.set("step", String(step));
      // The learner has left the exam; a refresh must not start it again.
      params.delete("master");
      params.delete("types");
      router.replace(`/learner/lesson?${params.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  return (
    <LessonFlow
      passageId={passageId}
      initialStep={initialStep}
      initialExam={initialExam}
      onStepChange={onStepChange}
    />
  );
}

function BookLesson({ passageId }: { passageId: string }) {
  const { t } = useT();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Book parts pass ?view=lesson to land on Lesson Summary, matching learning.js.
  const initialDomain: Domain =
    searchParams.get("view") === "lesson" ? "lesson" : "vocab";
  const [domain, setDomain] = useState<Domain>(initialDomain);
  const [trainEngine, setTrainEngine] = useState<TrainerEngine | null>(null);
  const { loading, error, passage, vocab, vocabError } =
    useLessonOverview(passageId);

  // Launch a trainer for this part: stash the chosen skills and open the route.
  function launchTraining(engine: TrainerEngine, types: string[]) {
    setTrainEngine(null);
    if (!passageId) return;
    try {
      if (engine === "vocab") {
        sessionStorage.setItem(
          "vocabTrainerActivityTypes",
          JSON.stringify(types),
        );
        router.push(
          `/learner/vocab-training-batch?mode=6&lesson_id=${encodeURIComponent(passageId)}`,
        );
      } else {
        sessionStorage.setItem(
          "lessonTrainerActivityTypes",
          JSON.stringify(types),
        );
        router.push(
          `/learner/lesson-training?lesson_id=${encodeURIComponent(passageId)}`,
        );
      }
    } catch {
      // sessionStorage unavailable (private mode); the trainer still starts, just
      // without a pre-filtered skill set.
      router.push(
        engine === "vocab"
          ? `/learner/vocab-training-batch?mode=6&lesson_id=${encodeURIComponent(passageId)}`
          : `/learner/lesson-training?lesson_id=${encodeURIComponent(passageId)}`,
      );
    }
  }

  return (
    <LessonStudyShell passageId={passageId} domain="lesson">
      <nav className="section-tabs lesson-view-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={domain === "vocab"}
          className={`tab${domain === "vocab" ? " active" : ""}`}
          onClick={() => setDomain("vocab")}
        >
          <FontAwesomeIcon icon={faListUl} /> {t("sidebar.word_summary")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={domain === "lesson"}
          className={`tab${domain === "lesson" ? " active" : ""}`}
          onClick={() => setDomain("lesson")}
        >
          <FontAwesomeIcon icon={faBookOpen} />{" "}
          {t("vocab_trainer.lesson_summary")}
        </button>
      </nav>

      {!passageId ? (
        <div className="lesson-learner-empty">
          {t("reading.failed_load_passage")}
        </div>
      ) : domain === "vocab" ? (
        <WordSummary
          vocab={vocab}
          loading={loading}
          error={vocabError}
          onLearn={() =>
            router.push(
              `/learner/vocab-learning?lesson_id=${encodeURIComponent(passageId)}&flow=lesson-part`,
            )
          }
          onTrain={() => setTrainEngine("vocab")}
        />
      ) : (
        <LessonSummary
          passage={passage}
          loading={loading}
          error={error}
          onLearn={() =>
            router.push(
              `/learner/lesson-learning?lesson_id=${encodeURIComponent(passageId)}`,
            )
          }
          onTrain={() => setTrainEngine("lesson")}
        />
      )}

      {trainEngine && (
        <TrainTypePicker
          engine={trainEngine}
          onStart={(types) => launchTraining(trainEngine, types)}
          onCancel={() => setTrainEngine(null)}
        />
      )}
    </LessonStudyShell>
  );
}
