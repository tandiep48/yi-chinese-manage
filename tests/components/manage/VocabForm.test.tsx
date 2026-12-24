// tests/components/manage/VocabForm.test.tsx
// The HSK level comes from the lessons: the form shows it when editing, hides
// it when creating, never offers a choice, and never sends it.

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VocabForm } from "@/components/page/vocab/VocabForm";
import type { Vocab } from "@/lib/types/vocab";

const word: Vocab = {
  id: 70, cn: "会", pinyin: "huì", meaning_en: "can", meaning_vn: "biết",
  audio_key: null, hsk_level: "HSK1", source: null,
};

function renderForm(initial: Vocab | null) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(<VocabForm open initial={initial} onClose={vi.fn()} onSubmit={onSubmit} />);
  return onSubmit;
}

describe("VocabForm HSK level", () => {
  it("shows the level as text when editing and does not send it", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm(word);

    expect(screen.getByLabelText("HSK Level")).toHaveTextContent("HSK1");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("hsk_level");
  });

  it("says when no lesson teaches the meaning", () => {
    renderForm({ ...word, hsk_level: null });
    expect(screen.getByLabelText("HSK Level")).toHaveTextContent("Not in any lesson");
  });

  it("hides the level when creating and does not send it", async () => {
    const user = userEvent.setup();
    const onSubmit = renderForm(null);

    expect(screen.queryByText("HSK Level")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/Chinese Word/), "会");
    await user.click(screen.getByRole("button", { name: "Add Vocabulary" }));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      cn: "会", pinyin: "", meaning_en: "", meaning_vn: "", audio_key: "", source: "",
    });
  });
});
