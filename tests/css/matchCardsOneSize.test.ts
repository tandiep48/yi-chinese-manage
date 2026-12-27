// @vitest-environment node
// tests/css/matchCardsOneSize.test.ts
// Every card in a match board row set shares one height, whatever its text length:
// the grid sizes all rows alike, and no card brings a height of its own.

import { readFileSync } from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

const SHEETS = [
  "trainer/vocab-trainer.css",
  "trainer/trainer-compact.css",
  "competition/competition-play.css",
  "competition/competition-trainer.css",
];

const read = (file: string) =>
  postcss.parse(
    readFileSync(path.resolve(__dirname, "../../components/page/learner", file), "utf8")
  );

describe("match board cards", () => {
  it("sizes every row of the board alike", () => {
    let rows = "";
    read(SHEETS[0]).walkRules(".vocab-trainer .bt-match-col", (rule) =>
      rule.walkDecls("grid-auto-rows", (d) => {
        rows = d.value;
      })
    );
    expect(rows).toMatch(/^minmax\(.+, 1fr\)$/);
  });

  it.each(SHEETS)("%s sets no height on a single card", (file) => {
    const offenders: string[] = [];
    read(file).walkRules(/\.bt-match-item/, (rule) =>
      rule.walkDecls(/^(min-|max-)?height$/, () => {
        offenders.push(rule.selector);
      })
    );
    expect(offenders).toEqual([]);
  });
});
