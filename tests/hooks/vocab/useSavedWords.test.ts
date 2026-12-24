import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useSavedWords } from "@/hooks/vocab/useSavedWords";
import * as api from "@/lib/api/learner/vocab";
import type { LessonPassageDetail } from "@/lib/types/lesson";

vi.mock("@/lib/api/learner/vocab");

const HSK: LessonPassageDetail = { lesson_id: "H2_2_2", hsk_level: "HSK2", lines: [] };
const BOOK: LessonPassageDetail = { lesson_id: "AML_1_1", hsk_level: null, book_code: "AML", lines: [] };

describe("useSavedWords", () => {
  beforeEach(() => vi.resetAllMocks());

  it("is disabled and never fetches for HSK passages", async () => {
    const { result } = renderHook(() => useSavedWords(HSK));
    await waitFor(() => expect(result.current.enabled).toBe(false));
    expect(api.getSavedSenses).not.toHaveBeenCalled();
  });

  it("loads the saved sense ids for a book passage", async () => {
    vi.mocked(api.getSavedSenses).mockResolvedValue([
      { word_id: 310, cn: "还" },
      { word_id: 828, cn: "还" },
      { word_id: 5, cn: "忙" },
    ]);
    const { result } = renderHook(() => useSavedWords(BOOK));
    await waitFor(() => expect(result.current.saved.size).toBe(3));
    expect(api.getSavedSenses).toHaveBeenCalledWith("AML_1_1");
    expect(result.current.saved.has(828)).toBe(true);
  });

  it("optimistically adds one sense then persists it via the API", async () => {
    vi.mocked(api.getSavedSenses).mockResolvedValue([]);
    vi.mocked(api.addSavedSense).mockResolvedValue();
    const { result } = renderHook(() => useSavedWords(BOOK));
    await waitFor(() => expect(result.current.enabled).toBe(true));

    await act(async () => {
      await result.current.toggle(828);
    });
    expect(api.addSavedSense).toHaveBeenCalledWith("AML_1_1", 828);
    expect(result.current.saved).toEqual(new Set([828]));
  });

  it("removes only the toggled sense of a word", async () => {
    vi.mocked(api.getSavedSenses).mockResolvedValue([
      { word_id: 310, cn: "还" },
      { word_id: 828, cn: "还" },
    ]);
    vi.mocked(api.removeSavedSense).mockResolvedValue();
    const { result } = renderHook(() => useSavedWords(BOOK));
    await waitFor(() => expect(result.current.saved.size).toBe(2));

    await act(async () => {
      await result.current.toggle(310);
    });
    expect(api.removeSavedSense).toHaveBeenCalledWith("AML_1_1", 310);
    expect(result.current.saved).toEqual(new Set([828]));
  });

  it("reverts the optimistic add when the API call fails", async () => {
    vi.mocked(api.getSavedSenses).mockResolvedValue([]);
    vi.mocked(api.addSavedSense).mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useSavedWords(BOOK));
    await waitFor(() => expect(result.current.enabled).toBe(true));

    await act(async () => {
      await result.current.toggle(828);
    });
    expect(result.current.saved.has(828)).toBe(false);
  });
});
