"use client";

// components/page/learner/lesson/LessonSidebar.tsx
// Lesson-study navigation sidebar — ported from Learning/web_app/templates/
// shared/sidebar.html + static/shared/sidebar.{css,js}. Three accordion sections
// (Lesson Parts, Grammar, Translation): Parts lists the lesson's parts with mini
// progress stats and opens each part's study view; Grammar and Translation open
// the matching lesson-wide study page (navigateToDomain in the original). The
// section for the current `domain` is expanded and highlighted. Collapses to a
// floating toggle, matching the Jinja behaviour.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faChevronRight,
  faBars,
  faBookOpen,
  faFont,
  faLanguage,
  faCaretUp,
  faCaretDown,
  faGraduationCap,
} from "@fortawesome/free-solid-svg-icons";
import {
  useLessonParts,
  type SidebarPart,
  type UseLessonPartsReturn,
} from "@/hooks/lesson/useLessonParts";
import { ExamEngineChooser } from "@/components/page/learner/trainer/ExamEngineChooser";
import { useLearnerSession } from "@/components/layout/LearnerSessionContext";
import { useT } from "@/components/i18n/I18nProvider";
import { examHref } from "@/lib/lessons/exam";
import "./lesson-sidebar.css";

export type StudyDomain = "lesson" | "grammar" | "translation";
// Only Lesson Parts is an accordion now; Grammar and Translation are direct buttons.
type Section = "parts";

export function LessonSidebar({
  passageId,
  domain = "lesson",
  exam = false,
  open,
  onOpenChange,
  onSelectPart,
  onSelectDomain,
  onStartMaster,
  lesson,
}: {
  passageId: string;
  domain?: StudyDomain;
  // A whole-lesson exam is running, so Exam is the current entry rather than a part.
  exam?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The lesson's parts, when the host (LessonStudyShell) has already loaded them;
  // otherwise the sidebar loads its own.
  lesson?: UseLessonPartsReturn;
  // When given, picking a part switches it in place via this callback instead of
  // navigating to /learner/lesson — the dashboard's embedded milestone uses this to
  // swap the running part without leaving the home tab.
  onSelectPart?: (passageId: string) => void;
  // When given, Grammar / Translation render in place via this callback instead of
  // navigating to their pages — the dashboard switches its embedded view this way.
  onSelectDomain?: (target: StudyDomain) => void;
  // When given, the Master Vocab / Master Lesson entries start that end-of-lesson
  // trainer sequence in place (the lesson flow owns it). Without it — the standalone
  // Grammar / Translation pages — they navigate to the lesson flow with ?master=.
  onStartMaster?: (engine: "vocab" | "lesson") => void;
}) {
  const { t } = useT();
  const router = useRouter();
  const { guard } = useLearnerSession();
  // An empty id makes the hook a no-op when the host supplied the parts.
  const own = useLessonParts(lesson ? "" : passageId);
  const { loading, error, parts, lessonProgress, header } = lesson ?? own;
  // Lesson Parts is the one accordion: open on the lesson view, collapsed while a
  // Grammar/Translation study page is showing. Clicking its header toggles it.
  const [openSection, setOpenSection] = useState<Section | null>(
    domain === "lesson" ? "parts" : null,
  );
  // The single Exam entry opens a vocab/lesson chooser before starting that master.
  const [examOpen, setExamOpen] = useState(false);
  const toggleSection = (section: Section) =>
    setOpenSection((current) => (current === section ? null : section));

  const navigateToPart = (id: string) => {
    if (onSelectPart) {
      // The part already on screen keeps its session.
      if (!exam && domain === "lesson" && id === passageId) onSelectPart(id);
      else guard(() => onSelectPart(id));
      return;
    }
    // Only a no-op when the lesson view for this exact part is already on screen.
    // From the grammar/translation pages the passage is the same, so clicking its
    // part must still navigate back to the lesson view (it was silently ignored).
    if (domain === "lesson" && id === passageId) return;
    router.push(`/learner/lesson?lesson_id=${encodeURIComponent(id)}`);
  };

  const navigateToDomain = (target: StudyDomain) => {
    if (target === domain) return;
    if (onSelectDomain) {
      guard(() => onSelectDomain(target));
      return;
    }
    const route =
      target === "grammar" ? "/learner/grammar" : "/learner/translation";
    router.push(`${route}?lesson_id=${encodeURIComponent(passageId)}`);
  };

  // Master Vocab / Master Lesson: the whole-lesson trainer sequence. In the lesson
  // flow this runs in place (confirm → run → the next master → Grammar); from the
  // standalone Grammar / Translation pages there is no flow mounted, so hand off to
  // the lesson flow with ?master= and let it open on that confirm.
  const startMaster = (engine: "vocab" | "lesson") => {
    if (onStartMaster) {
      guard(() => onStartMaster(engine));
      return;
    }
    router.push(examHref(passageId, engine));
  };

  return (
    <>
      {/* Mobile-only (CSS): dims the lesson behind the open drawer; tap to close. */}
      {open && (
        <div
          className="lesson-sidebar-backdrop"
          onClick={() => onOpenChange(false)}
          aria-hidden
        />
      )}
      <aside data-overflow-ok className={`lesson-sidebar${open ? "" : " collapsed"}`}>
        <div className="lesson-sidebar-header">
          <button
            type="button"
            className="lesson-sidebar-close"
            onClick={() => onOpenChange(false)}
            aria-label={t("sidebar.close_sidebar_aria")}
          >
            <span>{t("sidebar.collapse")}</span>
            <FontAwesomeIcon icon={faChevronRight} aria-hidden />
          </button>
        </div>

        <div className="lesson-sidebar-accordion">
          {/* Lesson Parts */}
          <AccordionItem
            icon={faBookOpen}
            label={t("sidebar.lesson_parts")}
            expanded={openSection === "parts"}
            onToggle={() => toggleSection("parts")}
          >
            <nav className="sidebar-nav">
              {loading && parts.length === 0 ? (
                <div className="sidebar-loader">{t("widgets.loading")}</div>
              ) : error ? (
                <div className="sidebar-loader">
                  {t("sidebar.failed_load_parts")}
                </div>
              ) : parts.length === 0 ? (
                <div className="sidebar-loader">
                  {t("sidebar.no_parts_found")}
                </div>
              ) : (
                parts.map((p) => (
                  <PartStep
                    key={p.passageId}
                    part={p}
                    active={!exam && domain === "lesson" && p.passageId === passageId}
                    onSelect={navigateToPart}
                  />
                ))
              )}
            </nav>
          </AccordionItem>

          {/* Exam — one entry between the parts and the lesson-wide study pages that
              runs the whole lesson's vocab or sentences. It opens a chooser to pick
              which master trainer, and shows the lesson's total vocab + lesson progress
              like the parts do. Books have no curated vocab, so it is HSK-only. */}
          {!header?.isBook && (
            <div className={`acc-item${exam ? " active" : ""}`}>
              <button
                type="button"
                className="acc-header acc-header-link"
                aria-current={exam ? "page" : undefined}
                onClick={() => setExamOpen(true)}
              >
                <span className="acc-icon">
                  <FontAwesomeIcon icon={faGraduationCap} />
                </span>
                <span className="acc-title">{t("sidebar.exam")}</span>
              </button>
              {lessonProgress && (
                <div className="acc-exam-stats">
                  <MiniStats progress={lessonProgress} />
                </div>
              )}
            </div>
          )}

          {/* Grammar / Translation: lesson-wide study pages, opened in one click. */}
          <DomainButton
            icon={faFont}
            label={t("grammar.page_title")}
            active={domain === "grammar"}
            onSelect={() => navigateToDomain("grammar")}
          />
          <DomainButton
            icon={faLanguage}
            label={t("translation.page_title")}
            active={domain === "translation"}
            onSelect={() => navigateToDomain("translation")}
          />
        </div>
      </aside>

      {!open && (
        <button
          type="button"
          className="lesson-sidebar-toggle"
          onClick={() => onOpenChange(true)}
          aria-label={t("sidebar.open_sidebar_aria")}
        >
          <FontAwesomeIcon icon={faBars} />
        </button>
      )}

      {examOpen && (
        <ExamEngineChooser
          onSelect={(engine) => {
            setExamOpen(false);
            startMaster(engine);
          }}
          onCancel={() => setExamOpen(false)}
        />
      )}
    </>
  );
}

function AccordionItem({
  icon,
  label,
  expanded,
  onToggle,
  children,
}: {
  icon: IconDefinition;
  label: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={`acc-item${expanded ? " active" : ""}`}>
      <button
        type="button"
        className="acc-header"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <span className="acc-icon">
          <FontAwesomeIcon icon={icon} />
        </span>
        <span className="acc-title">{label}</span>
        <FontAwesomeIcon
          icon={expanded ? faCaretUp : faCaretDown}
          className="acc-arrow"
        />
      </button>
      {expanded && <div className="acc-body">{children}</div>}
    </div>
  );
}

// A top-level sidebar entry that navigates straight to its study page (Grammar or
// Translation) in a single click — the accordion shell without a collapsible body.
function DomainButton({
  icon,
  label,
  active,
  onSelect,
}: {
  icon: IconDefinition;
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <div className={`acc-item${active ? " active" : ""}`}>
      <button
        type="button"
        className="acc-header acc-header-link"
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
      >
        <span className="acc-icon">
          <FontAwesomeIcon icon={icon} />
        </span>
        <span className="acc-title">{label}</span>
      </button>
    </div>
  );
}

type Translate = ReturnType<typeof useT>["t"];

function partLabel(part: SidebarPart, t: Translate): string {
  return (
    part.title ||
    (part.isNumber
      ? t("picker.number_part")
      : `${t("picker.part_prefix")} ${part.partNum}`)
  );
}

function PartStep({
  part,
  active,
  onSelect,
}: {
  part: SidebarPart;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const { t } = useT();
  const iconContent = part.isNumber ? "#" : part.partNum;

  return (
    <button
      type="button"
      className={`sidebar-step${active ? " active" : ""}`}
      onClick={() => onSelect(part.passageId)}
    >
      <span className="step-icon">{iconContent}</span>
      <span className="step-info">
        <span className="step-label">
          {partLabel(part, t)}
          {active && <span className="step-badge">{t("sidebar.studying")}</span>}
        </span>
        {part.progress && <MiniStats progress={part.progress} />}
      </span>
    </button>
  );
}

function MiniStats({
  progress,
}: {
  progress: NonNullable<SidebarPart["progress"]>;
}) {
  const { t } = useT();
  const wordsPct = pct(progress.learnedWords, progress.totalWords);
  const lessonPct = clampPct(progress.progressPct);
  const wordsFull = progress.totalWords > 0 && wordsPct >= 100;
  const lessonFull = lessonPct >= 100;

  return (
    <span className="sidebar-part-stats">
      {progress.totalWords > 0 && (
        <span className="mini-stat">
          <span className="label">{t("picker.words_label")}</span>
          <span className="mini-progress-bg">
            <span
              className={`mini-progress-fill${wordsFull ? " success" : ""}`}
              style={{ width: `${wordsPct}%` }}
            />
          </span>
          <span className={`value${wordsFull ? " success-text" : ""}`}>
            {progress.learnedWords}/{progress.totalWords}
          </span>
        </span>
      )}
      <span className="mini-stat">
        <span className="label">{t("picker.lesson_progress_label")}</span>
        <span className="mini-progress-bg">
          <span
            className={`mini-progress-fill${lessonFull ? " success" : ""}`}
            style={{ width: `${lessonPct}%` }}
          />
        </span>
        <span className={`value${lessonFull ? " success-text" : ""}`}>
          {lessonPct}%
        </span>
      </span>
    </span>
  );
}

function clampPct(value: number | null | undefined): number {
  return Math.max(0, Math.min(100, Math.round(value || 0)));
}

function pct(done: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((done || 0) / total) * 100)));
}
