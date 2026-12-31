"use client";

// components/layout/QuitSessionDialog.tsx
// The "Quit Session?" popup, shown by a trainer's own Quit button and by anything else
// that would end the session: a link, another lesson part or step, a home tab, logout.

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import "./quit-session.css";

export function QuitSessionDialog({ onCancel, onQuit }: { onCancel: () => void; onQuit: () => void }) {
  const { t } = useT();
  return (
    <div
      className="quit-session-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="quit-session-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="quit-session-title"
      >
        <div className="quit-session-icon" aria-hidden>
          <FontAwesomeIcon icon={faTriangleExclamation} />
        </div>
        <h3 id="quit-session-title" className="quit-session-title">
          {t("trainer.quit_modal_title")}
        </h3>
        <p
          className="quit-session-body"
          dangerouslySetInnerHTML={{ __html: t("trainer.quit_modal_body") }}
        />
        <div className="quit-session-btns">
          <button type="button" className="quit-session-cancel" onClick={onCancel}>
            {t("trainer.cancel")}
          </button>
          <button type="button" className="quit-session-confirm" onClick={onQuit}>
            {t("trainer.yes_quit")}
          </button>
        </div>
      </div>
    </div>
  );
}
