// @vitest-environment node
// tests/lib/lessons/hskLevels.test.ts
// The HSK level table covers 1-9.

import { describe, it, expect } from "vitest";
import { HSK_LEVELS, getLevel, hskLevelFromPassageId, partPickerHref } from "@/lib/lessons/lessons";
import { HSK_LEVELS as ROOM_LEVELS } from "@/lib/competition/roomLogic";

describe("HSK level table", () => {
  it("lists HSK 1-9 in order", () => {
    expect(HSK_LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(HSK_LEVELS.map((l) => l.key)).toEqual(HSK_LEVELS.map((l) => `HSK${l.level}`));
  });

  it("colors each level like its cover image background", () => {
    expect(HSK_LEVELS.map((l) => l.color.toUpperCase())).toEqual(
      ["CFCFCF", "B8E9C4", "83CEE7", "F6C960", "FDAD57", "E75048", "9761BC", "3F57A5", "8A2F49"].map(
        (hex) => `#${hex}`
      )
    );
  });

  it("looks a level up by key, case-insensitively", () => {
    expect(getLevel("hsk8")?.level).toBe(8);
  });

  it("feeds the Learn Together level select", () => {
    expect(ROOM_LEVELS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("passage prefix -> level", () => {
  it.each([
    ["H7_1_1", "HSK7"],
    ["H8_2_3", "HSK8"],
    ["H9_10_1", "HSK9"],
    ["H79_1_1", "HSK7-9"],
  ])("%s -> %s", (id, level) => {
    expect(hskLevelFromPassageId(id)).toBe(level);
  });

  it("routes an upper-level part back to its lesson picker", () => {
    expect(partPickerHref("H8_2_3")).toBe("/learner/hsk/HSK8/2");
  });
});
