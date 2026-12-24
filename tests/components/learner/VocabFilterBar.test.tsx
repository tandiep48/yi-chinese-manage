// tests/components/learner/VocabFilterBar.test.tsx
// The HSK filter must offer every level the platform teaches (HSK 1-9).

import type { ComponentProps } from "react";
import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";

import { VocabFilterBar } from "@/components/page/learner/vocab/VocabFilterBar";
import { I18nProvider } from "@/components/i18n/I18nProvider";

const PROPS: ComponentProps<typeof VocabFilterBar> = {
  mode: "free",
  isHistoryMode: false,
  isBookMode: false,
  hskLevel: "",
  onHskChange: vi.fn(),
  bookOptions: [],
  selectedBook: "",
  onBookChange: vi.fn(),
  lessonOptions: [],
  selectedLessons: [],
  onLessonsChange: vi.fn(),
  partOptions: [],
  selectedParts: [],
  onPartsChange: vi.fn(),
  pageSize: 20,
  onPageSizeChange: vi.fn(),
};

describe("VocabFilterBar", () => {
  it("offers HSK 1 to HSK 9", () => {
    const { container } = render(
      <I18nProvider>
        <VocabFilterBar {...PROPS} />
      </I18nProvider>
    );
    const values = Array.from(
      container.querySelectorAll<HTMLOptionElement>("#filter-hsk option"),
      (o) => o.value
    );
    expect(values).toEqual(["", ...Array.from({ length: 9 }, (_, i) => `HSK${i + 1}`)]);
  });
});
