// tests/lib/lessons/pinyinAudio.test.ts
// Which recording a tone plays, and what happens without one or when clicks overlap.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADVANCED_PINYIN, BASIC_TONE_ROWS, getTones, playPinyin, playTone, toneAudioUrl } from "@/lib/lessons/pinyin";

const speak = vi.fn();
const play = vi.spyOn(window.HTMLMediaElement.prototype, "play");
vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("speechSynthesis", { speak, cancel: vi.fn() });
  vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; constructor(public text: string) {} });
});

const file = (tone: string) => decodeURIComponent(toneAudioUrl(tone).split("/audio_pinyin/")[1]);

describe("toneAudioUrl", () => {
  it.each([
    ["ǎ", "ǎ.mp3"],
    ["bǎo", "ǎ.mp3"],
    ["jiǔ", "ǔ.mp3"],
    ["guì", "ì.mp3"],
    ["wù", "ù.mp3"],
    ["nǚ", "ǚ.mp3"],
    ["yú", "ǘ.mp3"],
    ["qù", "ǜ.mp3"],
    ["xuě", "ě.mp3"],
  ])("plays %s with %s", (tone, name) => {
    expect(file(tone)).toBe(name);
  });

  it("finds a tone recording for everything the chart offers", () => {
    const recorded = new Set(BASIC_TONE_ROWS.flat().map((vowel) => `${vowel}.mp3`));
    const offered = ADVANCED_PINYIN.tables
      .flat()
      .flatMap((row) => row.cells.flatMap((syllable) => (syllable ? getTones(syllable) : [])));
    expect(offered.length).toBeGreaterThan(1500);
    expect(offered.filter((tone) => !recorded.has(file(tone)))).toEqual([]);
  });
});

describe("playback", () => {
  it("does not speak the sound a newer click interrupted", async () => {
    let interrupt = () => {};
    play.mockReturnValueOnce(new Promise((_, reject) => (interrupt = () => reject(new Error("AbortError")))));
    play.mockResolvedValueOnce(undefined);
    playPinyin("b");
    playPinyin("p");
    interrupt();
    await Promise.resolve();
    await Promise.resolve();
    expect(speak).not.toHaveBeenCalled();
  });

  it("speaks a tone whose recording fails to load", async () => {
    play.mockRejectedValueOnce(new Error("404"));
    playTone("bǎo");
    await vi.waitFor(() => expect(speak).toHaveBeenCalledOnce());
    expect(speak.mock.calls[0][0].text).toBe("bǎo");
  });
});
