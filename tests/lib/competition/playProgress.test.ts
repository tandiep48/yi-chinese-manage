// @vitest-environment node
// tests/lib/competition/playProgress.test.ts
// The pure helpers behind the Learn Together play screen.

import { describe, expect, it } from "vitest";
import {
  doneCount,
  formatCountdown,
  padTwo,
  progressPercent,
  remainingMs,
  splitLeaderboard,
} from "@/lib/competition/playProgress";
import type { CompetitionScore } from "@/lib/types/competition";

function score(user_id: number, total_points: number, rank = 0): CompetitionScore {
  return {
    user_id,
    username: `u${user_id}`,
    listening_points: 0,
    reading_points: 0,
    total_points,
    total_response_time_ms: 0,
    rank,
    finished_at: null,
  };
}

describe("round progress", () => {
  it("counts finished groups, not the one in play", () => {
    expect(doneCount({ current: 1, total: 10 })).toBe(0);
    expect(doneCount({ current: 3, total: 10 })).toBe(2);
    expect(progressPercent({ current: 3, total: 10 })).toBe(20);
  });

  it("clamps to the round and survives an empty one", () => {
    expect(progressPercent({ current: 99, total: 10 })).toBe(100);
    expect(progressPercent({ current: 0, total: 10 })).toBe(0);
    expect(progressPercent({ current: 1, total: 0 })).toBe(0);
  });

  it("pads group numbers to two digits", () => {
    expect(padTwo(2)).toBe("02");
    expect(padTwo(12)).toBe("12");
  });
});

describe("countdown", () => {
  const END = "2026-12-10T10:00:00.000Z";
  const at = (iso: string) => Date.parse(iso);

  it("is null without a deadline", () => {
    expect(remainingMs(null, 0)).toBeNull();
    expect(remainingMs(undefined, 0)).toBeNull();
    expect(remainingMs("not a date", 0)).toBeNull();
  });

  it("reports the time left and never goes negative", () => {
    expect(remainingMs(END, at("2026-12-10T09:59:18.000Z"))).toBe(42_000);
    expect(remainingMs(END, at("2026-12-10T10:00:05.000Z"))).toBe(0);
  });

  it("formats mm:ss, rounding a partial second up", () => {
    expect(formatCountdown(42_000)).toBe("00:42");
    expect(formatCountdown(754_000)).toBe("12:34");
    expect(formatCountdown(41_001)).toBe("00:42");
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(-5)).toBe("00:00");
  });
});

describe("splitLeaderboard", () => {
  const eight = Array.from({ length: 8 }, (_, i) => score(i + 1, 100 - i * 10, i + 1));

  it("gives places 1-2 the podium and collapses the rest to two rows", () => {
    const split = splitLeaderboard(eight, false);
    expect(split.podium.map((r) => r.rank)).toEqual([1, 2]);
    expect(split.others.map((r) => r.rank)).toEqual([3, 4]);
    expect(split.hiddenCount).toBe(4);
    expect([split.hiddenFrom, split.hiddenTo]).toEqual([5, 8]);
  });

  it("lists everyone once expanded", () => {
    const split = splitLeaderboard(eight, true);
    expect(split.others.map((r) => r.rank)).toEqual([3, 4, 5, 6, 7, 8]);
    expect(split.hiddenCount).toBe(0);
  });

  it("falls back to list position when the server sends no rank", () => {
    const split = splitLeaderboard([score(1, 5), score(2, 3), score(3, 1)], false);
    expect(split.podium.map((r) => r.rank)).toEqual([1, 2]);
    expect(split.others.map((r) => r.rank)).toEqual([3]);
  });

  it("handles a room with one or no players", () => {
    expect(splitLeaderboard([], false)).toMatchObject({ podium: [], others: [], hiddenCount: 0 });
    expect(splitLeaderboard([score(1, 0)], false).podium).toHaveLength(1);
  });
});
