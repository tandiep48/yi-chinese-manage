// tests/lib/sfx.test.ts
// Interface sounds: each name maps to a file that ships in public/sfx, one player is
// reused per sound, and nothing plays once the learner switches sounds off.

import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Sfx } from "@/lib/sfx";

const ALL: Sfx[] = ["correct", "wrong", "congratulation", "nextMilestone", "nextPart", "nextLesson"];
const play = vi.fn().mockResolvedValue(undefined);
let sources: string[] = [];

beforeEach(() => {
  vi.resetModules();
  sources = [];
  play.mockClear();
  localStorage.removeItem("learnerSfx");
  vi.stubGlobal(
    "Audio",
    class {
      volume = 1;
      currentTime = 0;
      play = play;
      constructor(src: string) {
        sources.push(src);
      }
    }
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("playSfx", () => {
  it("plays a file that exists for every sound", async () => {
    const { playSfx } = await import("@/lib/sfx");
    ALL.forEach(playSfx);
    expect(play).toHaveBeenCalledTimes(ALL.length);
    sources.forEach((src) => expect(existsSync(path.join(process.cwd(), "public", src))).toBe(true));
  });

  it("reuses one player per sound", async () => {
    const { playSfx } = await import("@/lib/sfx");
    playSfx("correct");
    playSfx("correct");
    expect(sources).toHaveLength(1);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("stays silent when switched off", async () => {
    const { playSfx, setSfxEnabled } = await import("@/lib/sfx");
    setSfxEnabled(false);
    playSfx("correct");
    expect(play).not.toHaveBeenCalled();
  });
});
