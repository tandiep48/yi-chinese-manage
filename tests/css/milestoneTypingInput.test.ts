// @vitest-environment node
// tests/css/milestoneTypingInput.test.ts
// Milestone steps 2 and 5 (.vl-input) use the same typing box as step 3
// (.bt-type-input), on desktop and on phones. The two live in different
// stylesheets, so this fails when one is resized without the other.

import { readFileSync } from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const BOX = ["font-size", "padding", "border-radius", "line-height"];

// The box properties a selector ends up with at a viewport width, in source order.
function boxAt(width: number, sheets: [file: string, selector: string][]) {
  const box: Record<string, string> = {};
  for (const [file, selector] of sheets) {
    const css = readFileSync(path.resolve(__dirname, "../../components/page/learner", file), "utf8");
    postcss.parse(css).walkRules((rule) => {
      if (!rule.selectors.includes(selector)) return;
      const media = rule.parent?.type === "atrule" ? (rule.parent as postcss.AtRule).params : "";
      const [, bound, px] = media.match(/(min|max)-width:\s*(\d+)px/) ?? [];
      if (bound === "min" && width < Number(px)) return;
      if (bound === "max" && width > Number(px)) return;
      rule.walkDecls((d) => {
        if (BOX.includes(d.prop)) box[d.prop] = d.value;
      });
    });
  }
  return box;
}

describe("milestone typing box", () => {
  it.each([393, 600, 601, 1280])("matches step 3 at %ipx", (width) => {
    const learnerSteps = boxAt(width, [
      ["vocab-learning/flashcards.css", ".lesson-study .vl-input"],
      ["vocab-learning/flashcards.css", ".lesson-study .vl-milestone .vl-input"],
    ]);
    const trainerStep = boxAt(width, [
      ["trainer/vocab-trainer.css", ".vocab-trainer .bt-type-input"],
      ["trainer/trainer-compact.css", ".trainer-shell.compact .bt-type-row .bt-type-input"],
    ]);
    expect(Object.keys(trainerStep)).toHaveLength(BOX.length);
    expect(learnerSteps).toEqual(trainerStep);
  });
});
