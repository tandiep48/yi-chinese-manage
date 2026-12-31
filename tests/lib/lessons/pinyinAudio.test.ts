// tests/lib/lessons/pinyinAudio.test.ts
// Which recording a tone plays, and what happens without one or when clicks overlap.

import { beforeEach, describe, expect, it, vi } from "vitest";
import toneAudio from "@/lib/lessons/pinyin_tone_audio.json";
import { ADVANCED_PINYIN, getTones, playPinyin, playTone, toneAudioUrl } from "@/lib/lessons/pinyin";

const speak = vi.fn();
const play = vi.spyOn(window.HTMLMediaElement.prototype, "play");
vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("speechSynthesis", { speak, cancel: vi.fn() });
  vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; constructor(public text: string) {} });
});

describe("toneAudioUrl", () => {
  it.each([
    ["ǎ", "/audio_pinyin/%C7%8E.mp3"],
    ["yī", "/audio_pinyin/%C4%AB.mp3"],
    ["wù", "/audio_pinyin/%C3%B9.mp3"],
    ["yú", "/audio_pinyin/%C7%98.mp3"],
  ])("plays %s from the pinyin folder", (tone, path) => {
    expect(toneAudioUrl(tone)).toContain(path);
  });

  it("plays a whole syllable from a word that reads that way", () => {
    expect(toneAudioUrl("bǎ")).toMatch(/\/vocab_audio\/ba_\d+\.mp3$/);
    expect(toneAudioUrl("nǚ")).toMatch(/\/vocab_audio\/nu_\d+\.mp3$/);
  });

  it("maps only tones the chart offers", () => {
    const offered = new Set(
      ADVANCED_PINYIN.tables.flat().flatMap((row) => row.cells.flatMap((c) => (c ? getTones(c) : [])))
    );
    expect(Object.keys(toneAudio).filter((tone) => !offered.has(tone))).toEqual([]);
  });
});

describe("playback", () => {
  it("speaks a tone that has no recording", () => {
    expect(toneAudioUrl("bán")).toBeNull();
    playTone("bán");
    expect(play).not.toHaveBeenCalled();
    expect(speak.mock.calls[0][0].text).toBe("bán");
  });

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

  it("speaks when the recording can't be played", async () => {
    play.mockRejectedValueOnce(new Error("404"));
    playTone("bǎ");
    await vi.waitFor(() => expect(speak).toHaveBeenCalledOnce());
  });
});
