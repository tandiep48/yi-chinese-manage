// tests/components/learner/CompetitionActivities.test.tsx
// The competition (autoAdvance) mode added to the shared vocab activities: words lock
// and score one by one, a finished board advances itself, Skip reveals what is left,
// and the 1-5 shortcuts pick source cards. The solo defaults are covered too, since
// Learn Together must not change how /vocab-training-batch plays.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { TypingActivity } from "@/components/page/learner/vocab-training/TypingActivity";
import { MatchActivity } from "@/components/page/learner/vocab-training/MatchActivity";
import { AUTO_ADVANCE_DELAY_MS, type Activity, type TrainerWord } from "@/lib/lessons/vocabTrainer";

vi.mock("@/components/i18n/I18nProvider", () => ({
  useT: () => ({ t: (key: string) => key, lang: "en" }),
}));

// The activities portal their primary button into the trainer action slot; without a
// slot element the portal is skipped, so tests that need the button provide one.
let slot: HTMLElement | null = null;
vi.mock("@/components/page/learner/trainer/TrainerShell", () => ({
  useTrainerActionSlot: () => slot,
}));

const WORDS: TrainerWord[] = [
  { word: "水", cn: "水", pinyin: "shuǐ", meaning_en: "water", meaning_vn: "nước", audio_key: "a1", level: "HSK1" },
  { word: "火", cn: "火", pinyin: "huǒ", meaning_en: "fire", meaning_vn: "lửa", audio_key: "a2", level: "HSK1" },
];

function activity(type: Activity["type"]): Activity {
  return { groupIndex: 0, type, words: WORDS };
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  slot = document.createElement("div");
  document.body.appendChild(slot);
  window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  if (slot) slot.remove();
  slot = null;
  vi.clearAllMocks();
});

function typeInto(idx: number, value: string) {
  const inputs = document.querySelectorAll<HTMLInputElement>(".bt-type-input");
  fireEvent.change(inputs[idx], { target: { value } });
}

describe("TypingActivity in competition mode", () => {
  it("locks and scores each word the moment it is typed correctly", () => {
    const onRecord = vi.fn();
    render(
      <TypingActivity activity={activity("typing")} onRecord={onRecord} onAdvance={vi.fn()} autoAdvance />
    );

    typeInto(0, "水");

    expect(onRecord).toHaveBeenCalledTimes(1);
    expect(onRecord.mock.calls[0][0]).toMatchObject({ word: "水" });
    expect(onRecord.mock.calls[0][3]).toBe(true);
    expect(document.querySelectorAll<HTMLInputElement>(".bt-type-input")[0].disabled).toBe(true);
  });

  it("advances on its own once every word is solved, after the reveal audio", () => {
    const onAdvance = vi.fn();
    render(
      <TypingActivity activity={activity("typing")} onRecord={vi.fn()} onAdvance={onAdvance} autoAdvance />
    );

    typeInto(0, "水");
    expect(onAdvance).not.toHaveBeenCalled();
    typeInto(1, "火");

    // It now holds for the last word's reveal audio instead of the fixed pause, so the
    // short delay alone no longer advances; the safety cap still moves it on if the
    // audio's "ended" never fires.
    act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
    expect(onAdvance).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(4000));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("advances the moment the last word's reveal audio finishes", () => {
    const captured: HTMLAudioElement[] = [];
    const RealAudio = window.Audio;
    // Capture the Audio the activity creates so the test can end its playback.
    window.Audio = function () {
      const a = new RealAudio();
      captured.push(a);
      return a;
    } as unknown as typeof Audio;
    try {
      const onAdvance = vi.fn();
      render(
        <TypingActivity activity={activity("typing")} onRecord={vi.fn()} onAdvance={onAdvance} autoAdvance />
      );

      typeInto(0, "水");
      typeInto(1, "火");

      // Still playing: the fixed pause does not advance on its own.
      act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
      expect(onAdvance).not.toHaveBeenCalled();

      // The audio finishing advances immediately, before the cap.
      act(() => void captured[captured.length - 1].dispatchEvent(new Event("ended")));
      expect(onAdvance).toHaveBeenCalledTimes(1);
    } finally {
      window.Audio = RealAudio;
    }
  });

  it("skips by revealing the unsolved words as misses, then waits for Next", () => {
    const onRecord = vi.fn();
    const onAdvance = vi.fn();
    render(
      <TypingActivity activity={activity("typing")} onRecord={onRecord} onAdvance={onAdvance} autoAdvance />
    );

    typeInto(0, "水");
    onRecord.mockClear();

    fireEvent.click(screen.getByText("vocab_trainer.skip"));

    // Only the unsolved word is recorded again, as incorrect.
    expect(onRecord).toHaveBeenCalledTimes(1);
    expect(onRecord.mock.calls[0][0]).toMatchObject({ word: "火" });
    expect(onRecord.mock.calls[0][3]).toBe(false);

    // A revealed board does not auto-advance — it waits for Next.
    act(() => void vi.advanceTimersByTime(1000));
    expect(onAdvance).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("lesson.next"));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("keeps the solo Check flow when autoAdvance is off", () => {
    const onRecord = vi.fn();
    render(<TypingActivity activity={activity("typing")} onRecord={onRecord} onAdvance={vi.fn()} />);

    expect(screen.getByText("vocab_trainer.check")).toBeInTheDocument();
    typeInto(0, "水");
    // Solo mode scores the whole group on Check, not per word.
    expect(onRecord).not.toHaveBeenCalled();
  });

  it("scores the last typed word correctly when the group auto-finishes", () => {
    // Regression: typing the final word used to score it against the not-yet-committed
    // values state, recording the correct last word as a miss.
    const onRecord = vi.fn();
    const onAdvance = vi.fn();
    render(<TypingActivity activity={activity("typing")} onRecord={onRecord} onAdvance={onAdvance} />);

    typeInto(0, "水");
    typeInto(1, "火");

    // Every word records once, and crucially the last one is correct.
    expect(onRecord).toHaveBeenCalledTimes(2);
    const lastCall = onRecord.mock.calls.find((c) => c[0].word === "火")!;
    expect(lastCall[2]).toBe("火"); // the typed answer, not stale ""
    expect(lastCall[3]).toBe(true);

    // It now holds for the reveal audio instead of the fixed pause, so the short
    // delay alone no longer advances; the safety cap still moves it on if the
    // audio's "ended" never fires.
    act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
    expect(onAdvance).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(4000));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("auto-advances as soon as the last word's reveal audio finishes", () => {
    const captured: HTMLAudioElement[] = [];
    const RealAudio = window.Audio;
    // Capture the Audio the activity creates so the test can end its playback.
    window.Audio = function () {
      const a = new RealAudio();
      captured.push(a);
      return a;
    } as unknown as typeof Audio;
    try {
      const onAdvance = vi.fn();
      render(<TypingActivity activity={activity("typing")} onRecord={vi.fn()} onAdvance={onAdvance} />);

      typeInto(0, "水");
      typeInto(1, "火");

      // Still playing: the fixed pause does not advance on its own.
      act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
      expect(onAdvance).not.toHaveBeenCalled();

      // The audio finishing advances immediately, before the cap.
      act(() => void captured[captured.length - 1].dispatchEvent(new Event("ended")));
      expect(onAdvance).toHaveBeenCalledTimes(1);
    } finally {
      window.Audio = RealAudio;
    }
  });
});

describe("TypingActivity moves to the next word", () => {
  const inputs = () => document.querySelectorAll<HTMLTextAreaElement>(".bt-type-input");
  const three: Activity = {
    groupIndex: 0,
    type: "typing",
    words: [...WORDS, { ...WORDS[0], word: "土", cn: "土", audio_key: "a3" }],
  };

  it.each([false, true])("jumps past solved words, back to skipped ones (autoAdvance %s)", (autoAdvance) => {
    render(<TypingActivity activity={three} onRecord={vi.fn()} onAdvance={vi.fn()} autoAdvance={autoAdvance} />);

    typeInto(1, "水"); // wrong word: stay put
    act(() => void vi.advanceTimersByTime(1));
    expect(document.activeElement).toBe(inputs()[0]);

    typeInto(1, "火");
    act(() => void vi.advanceTimersByTime(1));
    expect(document.activeElement).toBe(inputs()[2]);

    typeInto(2, "土");
    act(() => void vi.advanceTimersByTime(1));
    expect(document.activeElement).toBe(inputs()[0]);
  });
});

describe("TypingActivity locks a solved word", () => {
  const inputs = () => document.querySelectorAll<HTMLTextAreaElement>(".bt-type-input");

  it("solo: disables the field, ignores more typing, and still scores it correct", () => {
    const onRecord = vi.fn();
    render(<TypingActivity activity={activity("typing")} onRecord={onRecord} onAdvance={vi.fn()} />);

    typeInto(0, "火"); // wrong word: still editable
    expect(inputs()[0]).toBeEnabled();
    typeInto(0, "水");
    expect(inputs()[0]).toBeDisabled();
    expect(inputs()[1]).toBeEnabled();

    typeInto(0, "水水");
    expect(inputs()[0]).toHaveValue("水");

    fireEvent.click(screen.getByText("vocab_trainer.check"));
    expect(onRecord.mock.calls.map((c) => c[3])).toEqual([true, false]);
  });

  it("Enter skips over a solved field", () => {
    const three: Activity = {
      groupIndex: 0,
      type: "typing",
      words: [...WORDS, { ...WORDS[0], word: "土", cn: "土", audio_key: "a3" }],
    };
    render(<TypingActivity activity={three} onRecord={vi.fn()} onAdvance={vi.fn()} />);
    typeInto(1, "火");
    act(() => void vi.advanceTimersByTime(1));
    inputs()[0].focus();
    fireEvent.keyDown(inputs()[0], { key: "Enter" });
    expect(document.activeElement).toBe(inputs()[2]);
  });
});

describe("TypingActivity after a jump", () => {
  const field = (i: number) => document.querySelectorAll<HTMLTextAreaElement>(".bt-type-input")[i];

  it.each([false, true])("drops the previous answer a phone keyboard repeats (autoAdvance %s)", (autoAdvance) => {
    const onRecord = vi.fn();
    render(<TypingActivity activity={activity("typing")} onRecord={onRecord} onAdvance={vi.fn()} autoAdvance={autoAdvance} />);
    typeInto(0, "水");
    typeInto(1, "水");
    expect(field(1).value).toBe("");
    // Still there under the learner's own typing: only the new character counts.
    typeInto(1, "水火");
    expect(field(1)).toHaveValue("火");
    expect(field(1)).toBeDisabled();
  });

  it("empties a half-typed field it jumps to", () => {
    render(<TypingActivity activity={activity("typing")} onRecord={vi.fn()} onAdvance={vi.fn()} />);
    typeInto(1, "大");
    typeInto(0, "水");
    expect(field(1).value).toBe("");
  });
});

describe("TypingActivity skips the reveal audio on demand", () => {
  function captureAudio() {
    const captured: HTMLAudioElement[] = [];
    const RealAudio = window.Audio;
    window.Audio = function () {
      const a = new RealAudio();
      captured.push(a);
      return a;
    } as unknown as typeof Audio;
    return { captured, restore: () => (window.Audio = RealAudio) };
  }

  it.each([
    ["solo", false, "lesson.continue"],
    ["Learn Together", true, "lesson.next"],
  ])("%s: the button advances at once, stops the clip, and never advances twice", (_, auto, label) => {
    const { captured, restore } = captureAudio();
    const pause = vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    try {
      const onAdvance = vi.fn();
      render(
        <TypingActivity activity={activity("typing")} onRecord={vi.fn()} onAdvance={onAdvance} autoAdvance={auto} />
      );
      typeInto(0, "水");
      typeInto(1, "火");

      fireEvent.click(screen.getByText(label));
      expect(onAdvance).toHaveBeenCalledTimes(1);
      expect(pause).toHaveBeenCalled();

      // Neither the clip ending nor the safety cap advances a second time.
      act(() => void captured[captured.length - 1].dispatchEvent(new Event("ended")));
      act(() => void vi.advanceTimersByTime(5000));
      expect(onAdvance).toHaveBeenCalledTimes(1);
    } finally {
      restore();
      pause.mockRestore();
    }
  });

  it("does not advance after unmounting mid-audio", () => {
    const { captured, restore } = captureAudio();
    try {
      const onAdvance = vi.fn();
      const { unmount } = render(
        <TypingActivity activity={activity("typing")} onRecord={vi.fn()} onAdvance={onAdvance} />
      );
      typeInto(0, "水");
      typeInto(1, "火");
      unmount();

      act(() => void captured[captured.length - 1].dispatchEvent(new Event("ended")));
      act(() => void vi.advanceTimersByTime(5000));
      expect(onAdvance).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  });
});

// Both modes: a solved pair is green in both rows, and the meaning moves into the
// slot under its source card, so a finished board reads as pairs.
describe("MatchActivity solved pairs", () => {
  const BOARD: TrainerWord[] = ["一", "二", "三", "四"].map((w, i) => ({
    word: w, cn: w, pinyin: "", meaning_en: `m${i}`, meaning_vn: `v${i}`, audio_key: "", level: "HSK1",
  }));
  const rows = () =>
    [...document.querySelectorAll(".bt-match-col")].map((c) => [...c.querySelectorAll("button")]);
  const meanings = () => rows()[1].map((b) => b.textContent);

  it.each([false, true])("marks both cards and slides the meaning under its card (autoAdvance %s)", (autoAdvance) => {
    // Fisher-Yates with every draw at 0 rotates the meaning row by one, so the
    // starting order is known and no meaning begins under its own card.
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    render(
      <MatchActivity
        activity={{ groupIndex: 0, type: "reading", words: BOARD }}
        onRecord={vi.fn()}
        onAdvance={vi.fn()}
        autoAdvance={autoAdvance}
      />
    );
    random.mockRestore();
    const start = meanings();
    expect(start.every((m, i) => m !== `m${i}`)).toBe(true);

    fireEvent.click(rows()[0][2]);
    fireEvent.click(rows()[1].find((b) => b.textContent === "m2")!);

    const [top, bottom] = rows();
    expect(top[2]).toHaveClass("solved");
    expect(bottom[2]).toHaveTextContent("m2");
    expect(bottom[2]).toHaveClass("solved");
    // Only the meaning that was in slot 3 moved, into the slot m2 left.
    expect(meanings().filter((m, i) => m !== start[i])).toHaveLength(2);
    expect(meanings()[start.indexOf("m2")]).toBe(start[2]);
  });

  it("lines every pair up once the board is finished", () => {
    render(
      <MatchActivity activity={{ groupIndex: 0, type: "reading", words: BOARD }} onRecord={vi.fn()} onAdvance={vi.fn()} />
    );
    BOARD.forEach((_, i) => {
      fireEvent.click(rows()[0][i]);
      fireEvent.click(rows()[1].find((b) => b.textContent === `m${i}`)!);
    });
    expect(meanings()).toEqual(["m0", "m1", "m2", "m3"]);
    expect(rows()[1].every((b) => b.classList.contains("solved"))).toBe(true);
  });

  it("lines up the revealed pairs when Learn Together skips the board", () => {
    render(
      <MatchActivity activity={{ groupIndex: 0, type: "reading", words: BOARD }} onRecord={vi.fn()} onAdvance={vi.fn()} autoAdvance />
    );
    fireEvent.click(screen.getByRole("button", { name: "vocab_trainer.skip" }));
    expect(meanings()).toEqual(["m0", "m1", "m2", "m3"]);
  });
});

describe("MatchActivity in competition mode", () => {
  function solvePair(word: string) {
    const left = document.querySelectorAll(".bt-match-col")[0];
    const right = document.querySelectorAll(".bt-match-col")[1];
    const leftBtn = [...left.querySelectorAll("button")].find((b) => b.textContent?.includes(word));
    const meaning = WORDS.find((w) => w.word === word)!.meaning_en;
    const rightBtn = [...right.querySelectorAll("button")].find((b) => b.textContent === meaning);
    fireEvent.click(leftBtn!);
    fireEvent.click(rightBtn!);
  }

  it("advances itself once the board is fully matched", () => {
    const onAdvance = vi.fn();
    render(
      <MatchActivity
        activity={activity("reading")}
        onRecord={vi.fn()}
        onAdvance={onAdvance}
        autoAdvance
      />
    );

    solvePair("水");
    solvePair("火");
    act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("shows Skip instead of Continue and records the rest as misses", () => {
    const onRecord = vi.fn();
    render(
      <MatchActivity
        activity={activity("reading")}
        onRecord={onRecord}
        onAdvance={vi.fn()}
        autoAdvance
      />
    );

    expect(screen.queryByText("lesson.continue")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("vocab_trainer.skip"));

    expect(onRecord).toHaveBeenCalledTimes(2);
    expect(onRecord.mock.calls.every((call) => call[3] === false)).toBe(true);
    expect(screen.getByText("lesson.next")).toBeInTheDocument();
  });

  it("picks a source card with its number key when shortcuts are on", () => {
    render(
      <MatchActivity
        activity={activity("reading")}
        onRecord={vi.fn()}
        onAdvance={vi.fn()}
        autoAdvance
        keyboardShortcuts
      />
    );

    // Badges label the source column 1..n.
    expect(screen.getByText("1")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "2" });

    const left = document.querySelectorAll(".bt-match-col")[0];
    const selected = left.querySelector(".bt-match-item.selected");
    expect(selected?.textContent).toContain("火");
  });

  it("numbers the reading source cards and enables 1-5 in solo mode too", () => {
    // The reading ("type meaning") board now labels its source words 1..n and wires
    // the 1-5 shortcut in solo as well, matching the listening board; only the
    // Continue button stays, since solo match is not auto-advance.
    render(<MatchActivity activity={activity("reading")} onRecord={vi.fn()} onAdvance={vi.fn()} />);

    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("lesson.continue")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "2" });
    const left = document.querySelectorAll(".bt-match-col")[0];
    expect(left.querySelectorAll(".bt-match-item")[1].classList.contains("selected")).toBe(true);
  });

  it("numbers the listening source cards and enables 1-5 even in solo mode", () => {
    // Audio cards are identical speaker icons, so the listening board always labels
    // them 1..n (and wires the shortcut), the same as the reading board now does.
    render(<MatchActivity activity={activity("listen")} onRecord={vi.fn()} onAdvance={vi.fn()} />);

    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "2" });
    const left = document.querySelectorAll(".bt-match-col")[0];
    expect(left.querySelectorAll(".bt-match-item")[1].classList.contains("selected")).toBe(true);
  });

  it("auto-advances in solo mode once the board is fully matched", () => {
    // Solo used to wait for a manual Continue click; it now auto-advances like
    // competition, so no correct answer needs a click.
    const onAdvance = vi.fn();
    render(<MatchActivity activity={activity("reading")} onRecord={vi.fn()} onAdvance={onAdvance} />);

    solvePair("水");
    // One pair left: nothing happens even after the delay.
    act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
    expect(onAdvance).not.toHaveBeenCalled();

    solvePair("火");
    act(() => void vi.advanceTimersByTime(AUTO_ADVANCE_DELAY_MS));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });
});
