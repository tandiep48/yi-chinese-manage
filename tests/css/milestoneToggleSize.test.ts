// @vitest-environment node
// tests/css/milestoneToggleSize.test.ts
// The Pinyin / Meaning buttons of milestone steps 2 and 5 (.vl-toggle) are the same
// size as step 1's (.btn.vl-col-toggle), on desktop and on phones. The two live in
// different stylesheets, so this fails when one is resized without the other.

import { readFileSync } from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const SIZE = ["font-size", "font-weight", "padding", "gap", "min-width", "border-radius"];

// The size properties a selector ends up with at a viewport width, in source order.
function sizeAt(width: number, sheets: [file: string, selector: string][]) {
  const size: Record<string, string> = {};
  for (const [file, selector] of sheets) {
    const css = readFileSync(path.resolve(__dirname, "../../components/page/learner", file), "utf8");
    postcss.parse(css).walkRules((rule) => {
      if (!rule.selectors.includes(selector)) return;
      const media = rule.parent?.type === "atrule" ? (rule.parent as postcss.AtRule).params : "";
      const [, bound, px] = media.match(/(min|max)-width:\s*(\d+)px/) ?? [];
      if (bound === "min" && width < Number(px)) return;
      if (bound === "max" && width > Number(px)) return;
      rule.walkDecls((d) => {
        if (SIZE.includes(d.prop)) size[d.prop] = d.value;
        // Both buttons have a 1px border; its width is part of the size.
        if (d.prop === "border") size.border = d.value.split(" ")[0];
      });
    });
  }
  return size;
}

describe("milestone Pinyin / Meaning buttons", () => {
  it.each([393, 767, 768, 1280])("match step 1 at %ipx", (width) => {
    const summary = sizeAt(width, [
      ["lesson/lesson-study.css", ".lesson-study .btn"],
      ["lesson/word-summary.css", ".lesson-study .vl-col-toggle"],
    ]);
    const learnerSteps = sizeAt(width, [
      ["vocab-learning/flashcards.css", ".lesson-study .vl-milestone .vl-toggle"],
    ]);
    expect(Object.keys(summary)).toHaveLength(SIZE.length + 1);
    expect(learnerSteps).toEqual(summary);
  });
});
