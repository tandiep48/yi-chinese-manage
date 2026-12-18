import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { GrammarPanel } from "@/components/page/learner/grammar/GrammarPanel";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import type { GrammarSection } from "@/hooks/shared/useGrammar";

const SECTIONS: GrammarSection[] = [
  [
    { grammar_id: "g1", type: 1, english_content: "Title EN", vietnamese_content: "Tiêu đề" },
    { grammar_id: "g2", type: 2, english_content: "A description.", vietnamese_content: "Mô tả." },
    { grammar_id: "g3", type: 3, english_content: "你好 ~ Hello", vietnamese_content: "你好 ~ Xin chào" },
    {
      grammar_id: "g4",
      type: 4,
      en_context: [{ Subject: "you", Adjective: "tall" }],
    },
  ],
];

function renderPanel(sections: GrammarSection[], loading = false, error: string | null = null) {
  return render(
    <I18nProvider>
      <GrammarPanel sections={sections} loading={loading} error={error} />
    </I18nProvider>
  );
}

describe("GrammarPanel", () => {
  it("renders title, description, example (cn/translation) and a context table", () => {
    renderPanel(SECTIONS);
    // English content on the default EN locale.
    expect(screen.getByRole("heading", { name: "Title EN" })).toBeInTheDocument();
    expect(screen.getByText("A description.")).toBeInTheDocument();
    expect(screen.getByText("你好")).toBeInTheDocument();
    expect(screen.getByText("Hello")).toBeInTheDocument();
    // type=4 table renders its context rows with headers.
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Subject" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "tall" })).toBeInTheDocument();
  });

  it("renders every row of a section even when rows share a grammar_id", () => {
    // Real data keys a rule's title + description + examples under one grammar_id,
    // so keying by grammar_id alone dropped the duplicates (React omits colliding keys).
    renderPanel([
      [
        { grammar_id: "H2-1-1", type: 1, english_content: "Shared Title" },
        { grammar_id: "H2-1-1", type: 2, english_content: "First line." },
        { grammar_id: "H2-1-1", type: 2, english_content: "Second line." },
      ],
    ]);
    expect(screen.getByRole("heading", { name: "Shared Title" })).toBeInTheDocument();
    expect(screen.getByText("First line.")).toBeInTheDocument();
    expect(screen.getByText("Second line.")).toBeInTheDocument();
  });

  const tableRef = (rows: string[][]): GrammarSection[] => [
    [{ grammar_id: "g5", type: 4, english_content: JSON.stringify({ sheet_name: "s", rows }) }],
  ];

  it("splits a multi-row table ref into rows and comma-separated columns", () => {
    renderPanel(
      tableRef([
        ["Subject", "Adverb", "Adjective"],
        ["我", "很", "好。"],
      ])
    );
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.querySelectorAll("td").length)).toEqual([3, 3]);
    expect(screen.getByRole("cell", { name: "很" })).toBeInTheDocument();
    expect(screen.queryByText(/sheet_name/)).not.toBeInTheDocument();
  });

  it("renders a single-row table ref as one row with one column", () => {
    renderPanel(tableRef([["A + 好 (A = noun, pronoun)", "B"]]));
    expect(screen.getAllByRole("row")).toHaveLength(1);
    expect(screen.getByRole("cell")).toHaveTextContent("A + 好 (A = noun, pronoun), B");
  });

  it("keeps a table ref that is not table JSON as plain text", () => {
    renderPanel([[{ grammar_id: "g6", type: 4, english_content: "H1-2-1-EN" }]]);
    expect(screen.getByText("H1-2-1-EN")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows the loading state", () => {
    renderPanel([], true);
    expect(screen.getByText("Loading grammar...")).toBeInTheDocument();
  });

  it("shows the error state", () => {
    renderPanel([], false, "boom");
    expect(screen.getByText("Error loading grammar.")).toBeInTheDocument();
  });

  it("shows the empty state when there are no rules", () => {
    renderPanel([]);
    expect(screen.getByText("No grammar rules for this passage.")).toBeInTheDocument();
  });
});
