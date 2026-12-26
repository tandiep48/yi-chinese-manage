// @vitest-environment node
import { describe, it, expect } from "vitest";
import { examHref, readExam } from "@/lib/lessons/exam";

const read = (query: string) => readExam(new URLSearchParams(query));

describe("exam link", () => {
  it("round-trips the engine and its skills", () => {
    const href = examHref("H2_1_1", "vocab", ["typing", "listen"]);
    expect(href).toMatch(/^\/learner\/lesson\?lesson_id=H2_1_1&/);
    expect(read(href.split("?")[1])).toEqual({ engine: "vocab", types: ["typing", "listen"] });
  });

  it("drops skills the engine does not have", () => {
    expect(read("master=lesson&types=listen,reorder,x")).toEqual({ engine: "lesson", types: ["reorder"] });
    expect(read("master=vocab&types=reorder")).toEqual({ engine: "vocab" });
  });

  it("is absent without a known engine", () => {
    expect(read("lesson_id=H2_1_1")).toBeUndefined();
    expect(read("master=other")).toBeUndefined();
  });
});
