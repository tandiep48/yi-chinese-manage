"use client";

// components/page/learner/home/HomeShell.tsx
// The tabbed learner home (docs/plans/dashboard-tabs.md Phase 1): one container
// holding Word Review, Lesson and Recommend, each running its activity in place
// instead of navigating away.
//
// Two rules hold this together:
//
// 1. §2 invariant — `.learner-home` is a NEW root that styles only its own chrome.
//    Each panel keeps its own root class and stylesheet as a non-descendant, so the
//    30 leaf class names those stylesheets share (`.btn`, `.rec-card`, `.active`, …)
//    never meet. tests/css/containerInvariants.test.ts enforces it.
// 2. Only the active panel is mounted, and each is a next/dynamic chunk — the
//    first dynamic imports in the repo. Eagerly shipping all three would cost
//    ~50-60 KB of JS and ~20 KB of CSS gzipped on a route where most learners
//    open one tab.
//
// Unmounting a running panel is safe because the Phase 0 trainer seams flush their
// pending answers on unmount; the guard below is about the learner's intent, not
// about data loss.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { getVocabReviewCount } from "@/lib/api/learner/vocab";
import { REVIEW_WORD_CAP } from "@/hooks/vocab/useVocabReview";
import { useLearnerHome } from "@/hooks/home/useLearnerHome";
import { useLearnerSession } from "@/components/layout/LearnerSessionContext";
import { HomeTabs } from "./HomeTabs";
import { HomePanelSkeleton } from "./HomePanelSkeleton";
import { CurrentLessonPanel } from "./CurrentLessonPanel";
import { LessonSidebarDockContext } from "@/components/page/learner/lesson/LessonSidebarDock";
import "./home-shell.css";

const loading = () => <HomePanelSkeleton />;

const ReviewTab = dynamic(() => import("./ReviewTab").then((m) => m.ReviewTab), { loading });
const LessonTab = dynamic(() => import("./LessonTab").then((m) => m.LessonTab), { loading });
const RecommendTab = dynamic(() => import("./RecommendTab").then((m) => m.RecommendTab), { loading });

export function HomeShell() {
  const { t } = useT();
  const { user, loading: authLoading } = useAuth();
  const home = useLearnerHome();
  const { setActive } = useLearnerSession();
  const [reviewCount, setReviewCount] = useState(0);

  // Mirror the running activity up to the layout so the sidebar can confirm before a
  // nav click abandons it. Cleared on unmount so leaving the home never leaves the
  // flag stuck on.
  useEffect(() => {
    setActive(home.sessionActive);
    return () => setActive(false);
  }, [home.sessionActive, setActive]);
  // The rail node the lesson-study sidebar docks into (item 7); set once the dock
  // below mounts, then handed to LessonStudyShell through context.
  const [sidebarDock, setSidebarDock] = useState<HTMLElement | null>(null);

  // The words-due badge is wanted before the tab is opened, so it can't wait for
  // the panel. /api/vocab/review/count exists for exactly this: the list route is
  // a full-table vocabulary load and costs ~11x as much (§4).
  //
  // Clamped to REVIEW_WORD_CAP so the badge never promises more than the Review tab
  // actually shows (the "Review word" list caps at 100).
  //
  // Depending on `run` re-counts once a run ends — training words is what changes
  // the number — while the early return keeps it from firing when one starts.
  // Switching tabs doesn't touch `run`, so it costs nothing.
  useEffect(() => {
    if (authLoading || !user || home.run) return;
    let cancelled = false;
    getVocabReviewCount()
      .then((n) => !cancelled && setReviewCount(Math.min(n, REVIEW_WORD_CAP)))
      .catch(() => {
        // Soft-fail: a missing badge is better than a broken dashboard.
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, home.run]);

  // Signed out (e.g. just after logout): show a sign-in prompt instead of the tabs,
  // which unmounts every panel so no previous session's data lingers. The read cache
  // is also cleared on logout (AuthProvider), so a re-login starts fresh.
  if (!authLoading && !user) {
    return (
      <div className="learner-home">
        <div className="learner-home-note">
          <p className="learner-home-note-text">{t("home.signed_out")}</p>
          <Link className="learner-home-note-link" href="/learner/login">
            {t("nav.login")}
          </Link>
          <Link className="learner-home-note-link" href="/learner/hsk">
            {t("guest.try_free")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <LessonSidebarDockContext.Provider value={sidebarDock}>
      <div className={`learner-home${user ? " has-rail" : ""}`}>
        <HomeTabs tab={home.tab} counts={{ review: reviewCount }} onSelect={home.requestTab} />

        {/* The tab panel only. The current-lesson rail is NOT grouped in here — it
            sits below as its own sibling block (see the dock after this div). */}
        <div className="learner-home-main">
          <div
            className="learner-home-panel"
            id={`learner-home-panel-${home.tab}`}
            role="tabpanel"
            aria-labelledby={`learner-home-tab-${home.tab}`}
          >
            {/* Switched rather than mapped, so each panel takes exactly the props it
                needs — Review is watch-only and runs nothing, so it declares none. */}
            {home.tab === "review" ? (
              <ReviewTab />
            ) : home.tab === "lesson" ? (
              <LessonTab run={home.run} setRun={home.setRun} />
            ) : (
              <RecommendTab run={home.run} setRun={home.setRun} />
            )}
          </div>
        </div>

        {home.pendingTab && (
          <div
            className="learner-home-guard"
            onClick={(e) => {
              if (e.target === e.currentTarget) home.cancelSwitch();
            }}
          >
            <div className="learner-home-guard-box" role="alertdialog" aria-modal="true" aria-labelledby="learner-home-guard-title">
              <h2 id="learner-home-guard-title" className="learner-home-guard-title">
                {t("home.guard_title")}
              </h2>
              <p className="learner-home-guard-body">{t("home.guard_body")}</p>
              <div className="learner-home-guard-actions">
                <button type="button" className="learner-home-guard-stay" onClick={home.cancelSwitch}>
                  {t("home.guard_stay")}
                </button>
                <button type="button" className="learner-home-guard-leave" onClick={home.confirmSwitch}>
                  {t("home.guard_leave")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Current-lesson rail: a sibling of `.learner-home`, not a child, so it is
          not grouped with the tabs/panel. On web it floats to the right as a fixed
          rail (Duolingo-style); below lg it stacks under the panel. */}
      {user && (
        <div className="learner-home-aside-dock">
          <CurrentLessonPanel />
          {/* The Lesson tab's study sidebar docks here (item 7); empty on other tabs. */}
          <div ref={setSidebarDock} className="learner-home-aside-sidebar-dock" />
        </div>
      )}
    </LessonSidebarDockContext.Provider>
  );
}
