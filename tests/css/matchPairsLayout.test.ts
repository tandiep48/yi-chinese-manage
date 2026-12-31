// @vitest-environment node
// tests/css/matchPairsLayout.test.ts
// The solo match board never wraps a card onto a row of its own: narrow, the pairs sit
// side by side and share row heights; wide, there is one column per word.

import { readFileSync } from "node:fs";
import path from "node:path";
import postcss, { type AtRule } from "postcss";
import { expect, it } from "vitest";

const css = postcss.parse(
  readFileSync(
    path.resolve(__dirname, "../../components/page/learner/trainer/vocab-trainer.css"),
    "utf8"
  )
);

function value(prop: string, inContainer: boolean) {
  let found = "";
  css.walkRules(".vocab-trainer .bt-match-pairs .bt-match-col", (rule) => {
    if (((rule.parent as AtRule).name === "container") !== inContainer) return;
    rule.walkDecls(prop, (d) => {
      found = d.value;
    });
  });
  return found;
}

it("pairs share their rows when narrow and get one column each when wide", () => {
  expect(value("grid-template-rows", false)).toBe("subgrid");
  expect(value("grid-template-columns", false)).toBe("minmax(0, 1fr)");
  expect(value("grid-template-columns", true)).toBe("repeat(var(--bt-count), minmax(0, 1fr))");
});
