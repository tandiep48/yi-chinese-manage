"use client";

// components/page/learner/competition/Leaderboard.tsx
// The live leaderboard beside the board: gold and silver medal cards for the first two
// places, then the other members, collapsed to two rows until "Show all". The server
// only reports points, so a progress bar appears just for the viewer (their own
// round progress) — every other row shows points alone.

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faChevronUp, faCrown, faTrophy, faUsers } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import {
  doneCount,
  progressPercent,
  splitLeaderboard,
  type PlayProgress,
  type RankedScore,
} from "@/lib/competition/playProgress";
import type { CompetitionScore } from "@/lib/types/competition";

function initial(name: string): string {
  return (name.trim().charAt(0) || "?").toUpperCase();
}

function ProgressRow({ progress }: { progress: PlayProgress }) {
  const { t } = useT();
  return (
    <div className="cp-podium-progress">
      <span>{t("competition.progress_label")}</span>
      <div className="cp-bar-track">
        <div className="cp-bar-fill" style={{ width: `${progressPercent(progress)}%` }} />
      </div>
      <strong>
        {doneCount(progress)}/{progress.total}
      </strong>
    </div>
  );
}

export function Leaderboard({
  scores,
  userId,
  myProgress,
}: {
  scores: CompetitionScore[];
  userId: number | null;
  myProgress: PlayProgress | null;
}) {
  const { t } = useT();
  const [expanded, setExpanded] = useState(false);
  const { podium, others, hiddenCount, hiddenFrom, hiddenTo } = splitLeaderboard(scores, expanded);
  const isMe = (score: CompetitionScore) => Number(score.user_id) === Number(userId);

  function podiumCard({ score, rank }: RankedScore) {
    const first = rank === 1;
    const mine = isMe(score);
    return (
      <div key={score.user_id} className={`cp-podium ${first ? "cp-podium-gold" : "cp-podium-silver"}`}>
        <div className="cp-podium-row">
          <div className="cp-podium-who">
            <span className="cp-rank-badge">
              #{rank}
              {first && <FontAwesomeIcon icon={faCrown} className="cp-crown" aria-hidden />}
            </span>
            <span className="cp-avatar">{initial(score.username)}</span>
            <span className="cp-podium-name">{score.username}</span>
            {mine && <span className="cp-tag cp-tag-you">{t("competition.you_badge")}</span>}
            {!first && !mine && <span className="cp-tag">{t("competition.runner_up")}</span>}
          </div>
          <span className="cp-points">
            {score.total_points || 0} <small>pts</small>
          </span>
        </div>
        {mine && myProgress && <ProgressRow progress={myProgress} />}
      </div>
    );
  }

  return (
    <aside className="cp-leaderboard">
      <div className="cp-leaderboard-head">
        <h3>
          <FontAwesomeIcon icon={faTrophy} aria-hidden /> {t("competition.scoreboard")}
        </h3>
        <span className="cp-count-badge">{t("competition.players_count", { n: scores.length })}</span>
      </div>

      <div className="cp-leaderboard-body">
        {podium.map(podiumCard)}

        {(others.length > 0 || hiddenCount > 0) && (
          <div className="cp-others">
            <div className="cp-others-head">
              <span>{t("competition.other_members")}</span>
              <span>{t("competition.players_count", { n: scores.length - podium.length })}</span>
            </div>
            <ul>
              {others.map(({ score, rank }) => (
                <li key={score.user_id} className={isMe(score) ? "cp-other-me" : undefined}>
                  <span className="cp-other-who">
                    <span className="cp-other-rank">#{rank}</span>
                    <span className="cp-avatar cp-avatar-sm">{initial(score.username)}</span>
                    <span>{score.username}</span>
                    {isMe(score) && <span className="cp-tag cp-tag-you">{t("competition.you_badge")}</span>}
                  </span>
                  <span className="cp-other-points">
                    {isMe(score) && myProgress && (
                      <small>
                        {doneCount(myProgress)}/{myProgress.total}
                      </small>
                    )}
                    {score.total_points || 0} pts
                  </span>
                </li>
              ))}
            </ul>

            {(hiddenCount > 0 || expanded) && (
              <div className="cp-others-foot">
                <span>
                  <FontAwesomeIcon icon={faUsers} aria-hidden />{" "}
                  {hiddenCount > 0
                    ? t("competition.more_players", { n: hiddenCount, from: hiddenFrom, to: hiddenTo })
                    : ""}
                </span>
                <button type="button" onClick={() => setExpanded((v) => !v)}>
                  {expanded ? t("competition.show_less") : t("competition.show_all")}{" "}
                  <FontAwesomeIcon icon={expanded ? faChevronUp : faChevronDown} aria-hidden />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
