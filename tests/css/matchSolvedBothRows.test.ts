// @vitest-environment node
// tests/css/matchSolvedBothRows.test.ts
// A matched pair turns green in both rows of the match board. Learn Together styles
// its meaning row with `.bt-match-col:last-child .bt-match-item`, which outweighs a
// plain `.bt-match-item.solved`, so every sheet that styles the board must give the
// solved look at least that weight for the meaning row too.

import { readFileSync } from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const SHEETS = ["competition/competition-play.css", "trainer/vocab-trainer.css"];

// Specificity as a class count: classes, pseudo-classes (not pseudo-elements).
const weight = (selector: string) =>
  (selector.match(/\.[-\w]+|:(?!:)[-\w]+/g) ?? []).filter((s) => s !== ":not").length;

describe.each(SHEETS)("%s", (file) => {
  const css = readFileSync(path.resolve(__dirname, "../../components/page/learner", file), "utf8");
  const rules: { selector: string; props: string[] }[] = [];
  postcss.parse(css).walkRules((rule) => {
    if (rule.parent?.type === "atrule") return;
    const props: string[] = [];
    rule.walkDecls((d) => {
      props.push(d.prop);
    });
    rule.selectors.forEach((selector) => rules.push({ selector, props }));
  });

  it("gives a solved meaning card a background at least as strong as its base rule", () => {
    const sets = (r: { props: string[] }) => r.props.some((p) => p.startsWith("background"));
    const meaningBase = rules.filter(
      (r) => /\.bt-match-item$/.test(r.selector) && sets(r)
    );
    const solved = rules.filter((r) => /\.bt-match-item\.solved$/.test(r.selector) && sets(r));
    expect(solved.length).toBeGreaterThan(0);
    const strongestSolved = Math.max(...solved.map((r) => weight(r.selector)));
    for (const base of meaningBase) expect(strongestSolved).toBeGreaterThanOrEqual(weight(base.selector));
  });
});
