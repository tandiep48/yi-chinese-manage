// tests/components/lesson/ReorderTask.test.tsx
// A correctly ordered sentence plays its audio, but Next is live at once: clicking it
// stops the clip and advances without waiting for the audio to finish.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ReorderTask } from "@/components/page/learner/lesson-training/ReorderTask";
import type { LessonTask } from "@/lib/types/lesson";

vi.mock("@/components/i18n/I18nProvider", () => ({
  useT: () => ({ t: (key: string) => key, lang: "en" }),
}));

let slot: HTMLElement | null = null;
vi.mock("@/components/page/learner/trainer/TrainerShell", () => ({
  useTrainerActionSlot: () => slot,
}));

const TASK: LessonTask = {
  type: "reorder",
  passage_id: "H2_2_1",
  line_id: 1,
  content: "你好",
  correct_answer: "你好",
  pinyin: "Nǐ hǎo",
  audio_key: "line_1",
  tokens: ["你", "好"],
  shuffled_tokens: ["好", "你"],
};

beforeEach(() => {
  slot = document.createElement("div");
  document.body.appendChild(slot);
  window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  if (slot) slot.remove();
  slot = null;
  vi.restoreAllMocks();
});

describe("ReorderTask Next", () => {
  it("advances at once on Next while the answer audio is still playing", () => {
    const pause = vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const onAdvance = vi.fn();
    render(<ReorderTask task={TASK} onResolved={vi.fn()} onAdvance={onAdvance} />);

    fireEvent.click(screen.getByText("你"));
    fireEvent.click(screen.getByText("好"));
    expect(window.HTMLMediaElement.prototype.play).toHaveBeenCalled();

    const next = screen.getByText("lesson.next") as HTMLButtonElement;
    expect(next).not.toBeDisabled();
    fireEvent.click(next);
    fireEvent.click(next);

    expect(onAdvance).toHaveBeenCalledTimes(1);
    expect(pause).toHaveBeenCalled();
  });
});
