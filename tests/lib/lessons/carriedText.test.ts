import { describe, expect, it } from "vitest";
import { CARRY_WINDOW_MS, dropCarriedText } from "@/lib/lessons/carriedText";

const carried = { text: "中国", at: 1000 };
const soon = 1000 + CARRY_WINDOW_MS;
const later = soon + 1;

describe("dropCarriedText", () => {
  it.each([
    ["中国", "学生", soon, ""],
    ["中国", "学生", later, ""],
    ["中国学", "学生", later, "学"],
    ["学", "学生", soon, "学"],
    // The next word starts the same way: only an instant repeat is the keyboard's.
    ["中国", "中国人", soon, ""],
    ["中国", "中国人", later, "中国"],
  ])("%s for %s at %i -> %j", (value, target, at, expected) => {
    expect(dropCarriedText(value, carried, target, at)).toBe(expected);
  });
});
