// @vitest-environment node
import { describe, it, expect } from "vitest";
import { guestAccess, isFreeLesson, isFreeLessonNumber } from "@/lib/lessons/freeLessons";

describe("free lessons", () => {
  it.each([
    ["H1_1_1", true],
    ["H9_2_14", true],
    ["H1_3_1", false],
    ["H1_20_1", false],
    ["H1_0_1", false],
    ["H79_1_1", false],
    ["AML_1_1", false],
    ["", false],
  ])("%s -> %s", (id, free) => expect(isFreeLesson(id)).toBe(free));

  it("reads a lesson number strictly", () => {
    expect(["1", "2"].every(isFreeLessonNumber)).toBe(true);
    expect(["3", "12", "02", "Other", ""].some(isFreeLessonNumber)).toBe(false);
  });
});

describe("guestAccess", () => {
  it.each([
    ["/learner", null, "open"],
    ["/learner/login", null, "open"],
    ["/learner/hsk", null, "open"],
    ["/learner/hsk/HSK3", null, "open"],
    ["/learner/hsk/HSK3/2", null, "open"],
    ["/learner/hsk/HSK3/3", null, "locked"],
    ["/learner/lesson/basic-pinyin", null, "open"],
    ["/learner/lesson", "H3_2_1", "open"],
    ["/learner/lesson", "H3_3_1", "locked"],
    ["/learner/lesson", "AML_1_1", "locked"],
    ["/learner/grammar", null, "open"],
    ["/learner/vocab", null, "login"],
    ["/learner/profile", null, "login"],
    ["/learner/practice", null, "login"],
    ["/learner/hsk/HSK3/2/extra", null, "login"],
  ])("%s?lesson_id=%s -> %s", (path, id, access) => expect(guestAccess(path, id)).toBe(access));
});
