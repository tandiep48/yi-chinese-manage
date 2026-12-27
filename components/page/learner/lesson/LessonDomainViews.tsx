"use client";

// components/page/learner/lesson/LessonDomainViews.tsx
// The lesson-wide Grammar and Translation screens as LessonFlow renders them in
// place: the breadcrumb and panel of /learner/grammar and /learner/translation,
// above a flow nav bar when the flow drives them.

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { useGrammar } from "@/hooks/shared/useGrammar";
import { useTranslation } from "@/hooks/shared/useTranslation";
import { MilestoneHeader } from "@/components/page/learner/milestone/MilestoneHeader";
import { GrammarPanel } from "@/components/page/learner/grammar/GrammarPanel";
import { TranslationPanel } from "@/components/page/learner/translation/TranslationPanel";
import "./lesson-flow-nav.css";

interface FlowNav {
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
  nextDisabled?: boolean;
}

function LessonFlowNav({ onPrev, onNext, prevLabel, nextLabel, nextDisabled }: FlowNav) {
  return (
    <div className="lesson-flow-nav">
      <button type="button" className="lesson-flow-nav-btn lesson-flow-nav-prev" onClick={onPrev}>
        <FontAwesomeIcon icon={faArrowLeft} aria-hidden />
        <span>{prevLabel}</span>
      </button>
      <button
        type="button"
        className="lesson-flow-nav-btn lesson-flow-nav-next"
        onClick={onNext}
        disabled={nextDisabled}
      >
        <span>{nextLabel}</span>
        <FontAwesomeIcon icon={faArrowRight} aria-hidden />
      </button>
    </div>
  );
}

export function GrammarView({ passageId, flow }: { passageId: string; flow?: FlowNav }) {
  const { t } = useT();
  const { loading, error, sections } = useGrammar(passageId);
  return (
    <>
      <div className="lesson-study-topbar">
        <MilestoneHeader passageId={passageId} current={t("grammar.page_title")} />
      </div>
      <GrammarPanel sections={sections} loading={loading} error={error} />
      {flow && <LessonFlowNav {...flow} />}
    </>
  );
}

export function TranslationView({ passageId, flow }: { passageId: string; flow?: FlowNav }) {
  const { t } = useT();
  const { loading, error, rows } = useTranslation(passageId);
  return (
    <>
      <div className="lesson-study-topbar">
        <MilestoneHeader passageId={passageId} current={t("translation.page_title")} />
      </div>
      <TranslationPanel
        rows={rows}
        loading={loading}
        error={error}
        // The last sentence's Next is the flow's own Next (confirm → next lesson).
        finish={
          flow && {
            label: flow.nextLabel,
            onClick: flow.onNext,
            disabled: flow.nextDisabled,
          }
        }
      />
      {flow && <LessonFlowNav {...flow} />}
    </>
  );
}
