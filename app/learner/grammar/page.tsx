"use client";

// app/learner/grammar/page.tsx
// The lesson Grammar study page — lesson-wide grammar rules for the passage's
// lesson (all parts). Ported from Learning/web_app/templates/grammar/grammar.html
// + static/grammar/grammar.js. Reached from the study sidebar's Grammar section.

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useGrammar } from "@/hooks/shared/useGrammar";
import { LessonStudyShell } from "@/components/page/learner/lesson/LessonStudyShell";
import { GrammarPanel } from "@/components/page/learner/grammar/GrammarPanel";
import { MilestoneHeader } from "@/components/page/learner/milestone/MilestoneHeader";
import { useT } from "@/components/i18n/I18nProvider";

export default function GrammarPage() {
  return (
    <Suspense fallback={null}>
      <GrammarPageContent />
    </Suspense>
  );
}

function GrammarPageContent() {
  const { t } = useT();
  const searchParams = useSearchParams();
  const passageId = searchParams.get("lesson_id") ?? "";
  const { loading, error, sections } = useGrammar(passageId);

  return (
    <LessonStudyShell passageId={passageId} domain="grammar">
      {passageId && (
        <div className="lesson-study-topbar">
          <MilestoneHeader passageId={passageId} current={t("grammar.page_title")} />
        </div>
      )}

      {!passageId ? (
        <div className="lesson-learner-empty">{t("grammar.error_loading")}</div>
      ) : (
        <GrammarPanel sections={sections} loading={loading} error={error} />
      )}
    </LessonStudyShell>
  );
}
