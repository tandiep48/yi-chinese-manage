// A visitor's finished steps, kept in the browser and served through the same API
// wrappers the signed-in pages use.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { legacyApiFetch, UnauthenticatedError } from "@/lib/api/client";
import { clearPassagesCache, getPickerProgress } from "@/lib/api/learner/lessons";
import { getMilestone, markMilestoneStep } from "@/lib/api/learner/milestone";
import { guestMilestone, guestPickerProgress, markGuestStep } from "@/lib/lessons/guestProgress";
import type { PickerPassage } from "@/lib/types/lesson";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  legacyApiFetch: vi.fn(),
}));
const mockFetch = vi.mocked(legacyApiFetch);
const passage = (lesson_id: string) => ({ lesson_id, hsk_level: "HSK1" }) as PickerPassage;

beforeEach(() => {
  localStorage.clear();
  clearPassagesCache();
  mockFetch.mockReset();
});

describe("guest progress", () => {
  it("counts the steps before a finished one and never goes back", () => {
    markGuestStep("H1_2_1", 3);
    const milestone = markGuestStep("H1_2_1", 1);
    expect(milestone.current_step).toBe(4);
    expect(milestone.steps.map((s) => s.completed)).toEqual([true, true, true, false, false, false]);
    expect(guestMilestone("H1_2_2").current_step).toBe(1);
  });

  it("averages the parts of a lesson and leaves locked lessons out", () => {
    markGuestStep("H1_2_1", 6);
    const progress = guestPickerProgress(["H1_2_1", "H1_2_2", "H1_3_1"].map(passage));
    expect(progress.parts["H1_2_1"].progress_pct).toBe(100);
    expect(progress.lessons["2"].progress_pct).toBe(50);
    expect(progress.lessons["3"]).toBeUndefined();
  });

  it("survives a broken stored value", () => {
    localStorage.setItem("guestLessonSteps", "{oops");
    expect(guestMilestone("H1_2_1").current_step).toBe(1);
    localStorage.setItem("guestLessonSteps", '{"H1_2_1":"x"}');
    expect(guestMilestone("H1_2_1").current_step).toBe(1);
  });
});

describe("API wrappers when signed out", () => {
  it("keep the milestone of a free lesson in the browser", async () => {
    mockFetch.mockRejectedValue(new UnauthenticatedError());
    await markMilestoneStep("H1_2_1", 2);
    expect((await getMilestone("H1_2_1")).current_step).toBe(3);
  });

  it("still fail for a locked lesson and for other errors", async () => {
    mockFetch.mockRejectedValue(new UnauthenticatedError());
    await expect(getMilestone("H1_3_1")).rejects.toBeInstanceOf(UnauthenticatedError);
    mockFetch.mockRejectedValue(new Error("offline"));
    await expect(markMilestoneStep("H1_2_1", 1)).rejects.toThrow("offline");
    expect(localStorage.getItem("guestLessonSteps")).toBeNull();
  });

  it("show that progress in the lesson picker", async () => {
    markGuestStep("H1_2_1", 3);
    mockFetch.mockImplementation((path: string) =>
      path.includes("picker-progress")
        ? Promise.reject(new UnauthenticatedError())
        : Promise.resolve({ passages: [passage("H1_2_1")] }),
    );
    expect((await getPickerProgress("HSK1"))?.parts["H1_2_1"].progress_pct).toBe(50);
  });
});
