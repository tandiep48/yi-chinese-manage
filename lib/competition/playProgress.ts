// lib/competition/playProgress.ts
// Pure helpers behind the Learn Together play screen: the round-progress card, the
// section countdown and the leaderboard split. Free of React and i18n so they stay
// unit-testable; the components translate the labels.

import type { CompetitionScore } from "@/lib/types/competition";

// Where the player is in the round: group (vocab rooms) or task (lesson rooms) number
// `current` of `total`, 1-based.
export interface PlayProgress {
  current: number;
  total: number;
}

// Groups / tasks already completed (the current one is still in progress).
export function doneCount({ current, total }: PlayProgress): number {
  return Math.min(Math.max(current - 1, 0), Math.max(total, 0));
}

// Share of the round already finished (the current group/task is still in progress),
// as a whole percentage.
export function progressPercent({ current, total }: PlayProgress): number {
  if (total <= 0) return 0;
  return Math.round((doneCount({ current, total }) / total) * 100);
}

// "2" -> "02" for the group / task number.
export function padTwo(n: number): string {
  return String(Math.max(0, Math.trunc(n))).padStart(2, "0");
}

// Milliseconds left until `endsAt` (an ISO timestamp), or null when the session has no
// deadline. Never negative.
export function remainingMs(endsAt: string | null | undefined, nowMs: number): number | null {
  if (!endsAt) return null;
  const end = Date.parse(endsAt);
  if (Number.isNaN(end)) return null;
  return Math.max(0, end - nowMs);
}

// 42_000 -> "00:42", 754_000 -> "12:34". Rounds up, so the clock reads 00:01 until the
// deadline actually passes.
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${padTwo(minutes)}:${padTwo(seconds)}`;
}

export const PODIUM_SIZE = 2;
const OTHERS_PREVIEW = 2;

export interface RankedScore {
  score: CompetitionScore;
  rank: number;
}

export interface LeaderboardSplit {
  podium: RankedScore[];
  others: RankedScore[];
  hiddenCount: number;
  // First and last rank hidden behind "show all" (0 when nothing is hidden).
  hiddenFrom: number;
  hiddenTo: number;
}

// The first two places get the medal cards; the rest list below them, collapsed to
// the next two unless `expanded`.
export function splitLeaderboard(scores: CompetitionScore[], expanded: boolean): LeaderboardSplit {
  const ranked = scores.map((score, index) => ({ score, rank: score.rank || index + 1 }));
  const podium = ranked.slice(0, PODIUM_SIZE);
  const rest = ranked.slice(PODIUM_SIZE);
  const others = expanded ? rest : rest.slice(0, OTHERS_PREVIEW);
  const hidden = expanded ? [] : rest.slice(OTHERS_PREVIEW);
  return {
    podium,
    others,
    hiddenCount: hidden.length,
    hiddenFrom: hidden[0]?.rank ?? 0,
    hiddenTo: hidden[hidden.length - 1]?.rank ?? 0,
  };
}
