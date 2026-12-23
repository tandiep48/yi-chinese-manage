// tests/lib/api/learnerSavedSenses.test.ts
// The saved-word list is kept by sense: reads return { word_id, cn } rows and writes
// send { lesson_id, word_id } to /api/vocab/saved. legacyApiFetch is mocked.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { legacyApiFetch } from "@/lib/api/client";
import { getSavedSenses, addSavedSense, removeSavedSense } from "@/lib/api/learner/vocab";

vi.mock("@/lib/api/client", () => ({ legacyApiFetch: vi.fn() }));

const mock = vi.mocked(legacyApiFetch);

describe("saved senses API", () => {
  beforeEach(() => {
    mock.mockReset();
    mock.mockResolvedValue({});
  });

  it("reads the saved senses of a passage", async () => {
    mock.mockResolvedValue({ lesson_id: "AML_1_1", words: ["还"], senses: [{ word_id: 828, cn: "还" }] });
    await expect(getSavedSenses("AML_1_1")).resolves.toEqual([{ word_id: 828, cn: "还" }]);
    expect(mock).toHaveBeenCalledWith("/api/vocab/saved?lesson_id=AML_1_1");
  });

  it.each([
    ["POST", addSavedSense],
    ["DELETE", removeSavedSense],
  ] as const)("%s sends the lesson and the sense id", async (method, send) => {
    await send(" AML_1_1 ", 828);
    const [path, options] = mock.mock.calls[0];
    expect(path).toBe("/api/vocab/saved");
    expect(options?.method).toBe(method);
    expect(JSON.parse(options?.body as string)).toEqual({ lesson_id: "AML_1_1", word_id: 828 });
  });

  it("refuses an invalid sense id without calling the API", () => {
    expect(() => addSavedSense("AML_1_1", 0)).toThrow();
    expect(() => removeSavedSense("", 828)).toThrow();
    expect(mock).not.toHaveBeenCalled();
  });
});
