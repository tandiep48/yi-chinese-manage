// tests/components/learner/HskLevelPicker.test.tsx
// The level picker shows a cover image for HSK 1-6 and a text tile for HSK 7-9.

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import HskLevelPickerPage from "@/app/learner/hsk/page";
import { I18nProvider } from "@/components/i18n/I18nProvider";

vi.mock("next/navigation", () => ({ usePathname: () => "/learner/hsk" }));
vi.mock("@/components/page/learner/picker/RecentLessonPanel", () => ({ RecentLessonPanel: () => null }));

function renderPicker() {
  return render(
    <I18nProvider>
      <HskLevelPickerPage />
    </I18nProvider>
  );
}

describe("HSK level picker", () => {
  it("links all nine levels", () => {
    renderPicker();
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    for (let n = 1; n <= 9; n++) expect(hrefs).toContain(`/learner/hsk/HSK${n}`);
  });

  it("renders a cover image for HSK 1-6", () => {
    renderPicker();
    for (let n = 1; n <= 6; n++) expect(screen.getByAltText(`HSK ${n}`)).toBeInTheDocument();
  });

  it("renders HSK 7-9 as text with no image", () => {
    renderPicker();
    for (let n = 7; n <= 9; n++) {
      expect(screen.getByText(`HSK ${n}`)).toBeVisible();
      expect(screen.queryByAltText(`HSK ${n}`)).toBeNull();
    }
  });
});
