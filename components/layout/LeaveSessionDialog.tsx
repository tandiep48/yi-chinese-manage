"use client";

// components/layout/LeaveSessionDialog.tsx
// Asks before a sidebar click abandons an activity running on the learner home.

import { useT } from "@/components/i18n/I18nProvider";
import "./learner-nav.css";

export function LeaveSessionDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const { t } = useT();
  return (
    <div
      className="learner-nav-guard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onStay();
      }}
    >
      <div
        className="learner-nav-guard-box"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="learner-nav-guard-title"
      >
        <h2 id="learner-nav-guard-title" className="learner-nav-guard-title">
          {t("nav.leave_session_title")}
        </h2>
        <p className="learner-nav-guard-body">{t("nav.leave_session_body")}</p>
        <div className="learner-nav-guard-actions">
          <button type="button" className="learner-nav-guard-stay" onClick={onStay}>
            {t("nav.leave_session_stay")}
          </button>
          <button type="button" className="learner-nav-guard-leave" onClick={onLeave}>
            {t("nav.leave_session_leave")}
          </button>
        </div>
      </div>
    </div>
  );
}
