// @vitest-environment node
// tests/lib/lessons/lessonColor.test.ts
// The part picker's banner takes the background color of the level's lesson pictures.
import { describe, it, expect } from "vitest";
import { HSK_LEVELS } from "@/lib/lessons/lessons";

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("lesson picture color", () => {
  it.each(HSK_LEVELS)("$label is close to its level color and readable", (level) => {
    const cover = channels(level.color);
    channels(level.lessonColor).forEach((v, i) => expect(Math.abs(v - cover[i])).toBeLessThan(16));
    for (const color of [level.color, level.lessonColor]) {
      const l = luminance(color);
      const contrast = level.dark ? 1.05 / (l + 0.05) : (l + 0.05) / (luminance("#111111") + 0.05);
      expect(contrast).toBeGreaterThan(4.4);
    }
  });
});
