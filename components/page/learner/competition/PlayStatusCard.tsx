"use client";

// components/page/learner/competition/PlayStatusCard.tsx
// The card above the board: where the player is in the round (group or task number,
// percent done and a progress bar) and the section countdown.

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStopwatch } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import {
  doneCount,
  formatCountdown,
  padTwo,
  progressPercent,
  type PlayProgress,
} from "@/lib/competition/playProgress";

export function PlayStatusCard({
  kind,
  progress,
  remainingMs,
}: {
  // Vocab rooms play groups of words; lesson rooms play single tasks.
  kind: "group" | "task";
  progress: PlayProgress;
  remainingMs: number | null;
}) {
  const { t } = useT();
  const pct = progressPercent(progress);
  const numberKey = kind === "group" ? "competition.group_n" : "competition.task_n";
  const totalKey = kind === "group" ? "competition.groups_total" : "competition.tasks_total";

  return (
    <div className="cp-status-card">
      <div className="cp-status-main">
        <div>
          <div className="cp-status-eyebrow">{t("competition.round_progress")}</div>
          <div className="cp-status-title">
            <strong>{t(numberKey, { n: padTwo(progress.current) })}</strong>
            <span>{t(totalKey, { total: progress.total })}</span>
          </div>
        </div>

        <div className="cp-status-bar">
          <div className="cp-status-bar-labels">
            <span>{t("competition.done_pct", { pct })}</span>
            <strong>
              {doneCount(progress)}/{progress.total}
            </strong>
          </div>
          <div
            className="cp-bar-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <div className="cp-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {remainingMs !== null && (
        <div className="cp-timer" role="timer" aria-label={t("competition.time_left")}>
          <FontAwesomeIcon icon={faStopwatch} aria-hidden />
          <span>{formatCountdown(remainingMs)}</span>
        </div>
      )}
    </div>
  );
}
