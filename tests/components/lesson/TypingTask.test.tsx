// tests/components/lesson/TypingTask.test.tsx
// The lesson trainer's typing task reveals the correct sentence in green when the
// learner skips (or submits a wrong answer), so the answer is clearly shown.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { TypingTask } from "@/components/page/learner/lesson-training/TypingTask";
import type { LessonTask } from "@/lib/types/lesson";

vi.mock("@/components/i18n/I18nProvider", () => ({
  useT: () => ({ t: (key: string) => key, lang: "en" }),
}));

// Keep `play` calls to the sentence audio, which these tests inspect.
vi.mock("@/lib/sfx", () => ({ playSfx: vi.fn() }));

let slot: HTMLElement | null = null;
vi.mock("@/components/page/learner/trainer/TrainerShell", () => ({
  useTrainerActionSlot: () => slot,
}));

const AUDIO_TASK: LessonTask = { ...TASK_BASE(), audio_key: "line_1" };

function TASK_BASE(): LessonTask {
  return {
    type: "typing",
    lesson_id: "H2_2_1",
    line_id: 1,
    content: "你好",
    correct_answer: "你好",
    pinyin: "Nǐ hǎo",
    audio_key: null,
  };
}

const TASK: LessonTask = {
  type: "typing",
  lesson_id: "H2_2_1",
  line_id: 1,
  content: "你好",
  correct_answer: "你好",
  pinyin: "Nǐ hǎo",
  audio_key: null,
};

beforeEach(() => {
  slot = document.createElement("div");
  document.body.appendChild(slot);
  window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  if (slot) slot.remove();
  slot = null;
  vi.clearAllMocks();
});

describe("TypingTask skip reveal", () => {
  it("turns every target character green when skipped", () => {
    render(<TypingTask task={TASK} onResolved={vi.fn()} onAdvance={vi.fn()} />);

    // Before skipping, nothing is judged (no glow).
    const before = [...document.querySelectorAll(".lt-typing-target .typing-char")];
    expect(before.every((c) => !c.className.includes("char-correct"))).toBe(true);

    fireEvent.click(screen.getByText("trainer.skip"));

    const after = [...document.querySelectorAll(".lt-typing-target .typing-char")];
    expect(after.length).toBe(2);
    expect(after.every((c) => c.className.includes("char-correct"))).toBe(true);
  });
});

describe("TypingTask lock", () => {
  it("disables the field once the sentence is typed correctly", () => {
    const onResolved = vi.fn();
    render(<TypingTask task={TASK} onResolved={onResolved} onAdvance={vi.fn()} />);
    const input = document.querySelector("textarea") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "你" } });
    expect(input).toBeEnabled();
    fireEvent.change(input, { target: { value: "你好" } });
    expect(input).toBeDisabled();
    fireEvent.change(input, { target: { value: "你好好" } });
    expect(input).toHaveValue("你好");
    expect(onResolved).toHaveBeenCalledTimes(1);
  });
});

describe("TypingTask answer audio", () => {
  function typeCorrect() {
    fireEvent.change(document.querySelector("textarea") as HTMLTextAreaElement, {
      target: { value: "你好" },
    });
  }

  function playedAudio(): HTMLAudioElement {
    return vi.mocked(window.HTMLMediaElement.prototype.play).mock.contexts[0] as HTMLAudioElement;
  }

  it("offers Next at once, and clicking it stops the audio and advances once", () => {
    const pause = vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const onAdvance = vi.fn();
    render(<TypingTask task={AUDIO_TASK} onResolved={vi.fn()} onAdvance={onAdvance} />);
    typeCorrect();

    const audio = playedAudio();
    const next = screen.getByText("lesson.next") as HTMLButtonElement;
    expect(next).not.toBeDisabled();
    fireEvent.click(next);
    expect(onAdvance).toHaveBeenCalledTimes(1);
    expect(pause).toHaveBeenCalled();

    // The clip's end handler is detached, so it cannot advance a second time.
    expect(audio.onended).toBeNull();
    pause.mockRestore();
  });

  it("still auto-advances when the audio ends without a click", async () => {
    const onAdvance = vi.fn();
    render(<TypingTask task={AUDIO_TASK} onResolved={vi.fn()} onAdvance={onAdvance} />);
    typeCorrect();

    act(() => {
      playedAudio().onended?.(new Event("ended"));
    });
    await waitFor(() => expect(onAdvance).toHaveBeenCalledTimes(1));
  });

  it("auto-advances when the audio fails to play", async () => {
    window.HTMLMediaElement.prototype.play = vi.fn().mockRejectedValue(new Error("blocked"));
    const onAdvance = vi.fn();
    render(<TypingTask task={AUDIO_TASK} onResolved={vi.fn()} onAdvance={onAdvance} />);
    typeCorrect();
    await waitFor(() => expect(onAdvance).toHaveBeenCalledTimes(1));
  });
});
