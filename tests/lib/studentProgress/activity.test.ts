import { describe, it, expect } from "vitest";
import { axisTicks, bucketLabel, defaultRange, durationLabel, lessonLabel, percent } from "@/lib/studentProgress/activity";

describe("defaultRange", () => {
  const thursday = new Date(2026, 11, 17, 0, 30).getTime();
  it.each([
    ["day", "2026-11-18"],
    ["week", "2026-09-28"], // a Monday
    ["month", "2026-01-01"],
  ] as const)("starts a %s range on a whole bucket", (period, from) => {
    expect(defaultRange(period, thursday)).toEqual({ date_from: from, date_to: "2026-12-17" });
  });
});

describe("axisTicks", () => {
  it.each([
    [0, [0, 1]],
    [1, [0, 1]],
    [3, [0, 1, 2, 3]],
    [44, [0, 20, 40, 60]],
    [9025, [0, 5000, 10000]],
  ])("covers %i with round whole numbers", (max, ticks) => {
    expect(axisTicks(max)).toEqual(ticks);
  });
});

it("labels buckets and durations", () => {
  expect(bucketLabel("2026-11-02", "day")).toBe("2 Nov");
  expect(bucketLabel("2026-11-01", "month")).toBe("Nov 2026");
  expect(durationLabel(45 * 60_000)).toBe("45 min");
  expect(durationLabel(90 * 60_000)).toBe("1.5 h");
});

it.each([
  ["H2_10_3", "HSK 2 · Lesson 10 · Part 3"],
  ["AML_1_2", "AML · Lesson 1 · Part 2"],
  ["numbers", "numbers"],
])("names lesson %s", (id, label) => {
  expect(lessonLabel(id)).toBe(label);
});

it("has no percentage of nothing", () => {
  expect(percent(1, 3)).toBe("33%");
  expect(percent(0, 0)).toBe("–");
});
