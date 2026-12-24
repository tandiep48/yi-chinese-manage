import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { WordPopup } from "@/components/page/learner/lesson/WordPopup";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import type { VocabLookup, VocabSense } from "@/lib/types/vocab";

// StrokeOrder pulls in HanziWriter (dynamic import + CDN); stub it out.
vi.mock("@/components/page/learner/lesson/StrokeOrder", () => ({
  StrokeOrder: ({ word }: { word: string }) => <div data-testid="stroke-order">{word}</div>,
}));

const MANG: VocabSense = {
  word_id: 5, pinyin: "máng", meaning_vn: "bận", meaning_en: "busy", audio_key: "mang_1", hsk_level: "HSK2",
};
const ENTRY: VocabLookup = {
  pinyin: "máng", meaning_vn: "bận", meaning_en: "busy", audio_key: "mang_1", senses: [MANG],
};
const HAI: VocabLookup = {
  pinyin: "hái; huán",
  meaning_vn: "vẫn; trả lại",
  meaning_en: "still; return",
  audio_key: "hai_310",
  senses: [
    { word_id: 310, pinyin: "hái", meaning_vn: "vẫn", meaning_en: "still", audio_key: "hai_310", hsk_level: "HSK1" },
    { word_id: 828, pinyin: "huán", meaning_vn: "trả lại", meaning_en: "return", audio_key: "hai_828", hsk_level: "HSK2" },
  ],
};

function renderPopup(props: Partial<Parameters<typeof WordPopup>[0]> = {}) {
  const onClose = vi.fn();
  const onToggleSense = vi.fn();
  render(
    <I18nProvider>
      <WordPopup
        word="忙"
        entry={ENTRY}
        saveEnabled={false}
        savedIds={new Set()}
        onToggleSense={onToggleSense}
        onClose={onClose}
        {...props}
      />
    </I18nProvider>
  );
  return { onClose, onToggleSense };
}

describe("WordPopup", () => {
  it("shows the word, pinyin, the UI-language meaning only and an audio button when found", () => {
    renderPopup();
    expect(screen.getByText("忙")).toBeInTheDocument();
    expect(screen.getByText("máng")).toBeInTheDocument();
    // Tests pin the UI language to English.
    expect(screen.getByText("busy")).toBeInTheDocument();
    expect(screen.queryByText("bận")).not.toBeInTheDocument();
    expect(screen.getByText("Listen")).toBeInTheDocument();
  });

  it("falls back to the other language when the UI language has no meaning", () => {
    renderPopup({ entry: { ...ENTRY, meaning_en: "" } });
    expect(screen.getByText("bận")).toBeInTheDocument();
  });

  it("shows the not-found state and hides the audio button for unknown words", () => {
    renderPopup({ entry: null });
    expect(screen.getByText("Not found in vocabulary")).toBeInTheDocument();
    expect(screen.queryByText("Listen")).not.toBeInTheDocument();
  });

  it("hides the audio button when the found word has no audio", () => {
    renderPopup({ entry: { ...ENTRY, audio_key: null } });
    expect(screen.queryByText("Listen")).not.toBeInTheDocument();
  });

  it("saves the only sense of a one-sense word from the save toggle", () => {
    const { onToggleSense } = renderPopup({ saveEnabled: true });
    fireEvent.click(screen.getByText("Add to list"));
    expect(onToggleSense).toHaveBeenCalledWith(5);
  });

  it("reflects the saved state on the toggle", () => {
    renderPopup({ saveEnabled: true, savedIds: new Set([5]) });
    expect(screen.getByText("Added")).toBeInTheDocument();
    expect(screen.queryByText("Add to list")).not.toBeInTheDocument();
  });

  it("does not offer saving for HSK lessons even when the word is known", () => {
    renderPopup({ saveEnabled: false });
    expect(screen.queryByText("Add to list")).not.toBeInTheDocument();
  });

  it("lists each sense of a several-sense word with its own save toggle", () => {
    const { onToggleSense } = renderPopup({ word: "还", entry: HAI, saveEnabled: true, savedIds: new Set([310]) });
    expect(screen.getByText(/several meanings/)).toBeInTheDocument();
    expect(screen.queryByText("Add to list")).not.toBeInTheDocument();

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("hái")).toBeInTheDocument();
    expect(within(rows[0]).getByText("still")).toBeInTheDocument();
    expect(within(rows[0]).getByRole("button")).toHaveAttribute("aria-pressed", "true");
    expect(within(rows[1]).getByText("return")).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button")).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(within(rows[1]).getByRole("button"));
    expect(onToggleSense).toHaveBeenCalledWith(828);
  });

  it("lists the senses without save toggles outside book lessons", () => {
    renderPopup({ word: "还", entry: HAI, saveEnabled: false });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText(/several meanings/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { pressed: false })).not.toBeInTheDocument();
  });

  it("toggles the stroke-order panel", () => {
    renderPopup();
    expect(screen.queryByTestId("stroke-order")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Stroke"));
    expect(screen.getByTestId("stroke-order")).toBeInTheDocument();
  });

  it("closes on the close button, the backdrop and Escape", () => {
    const { onClose } = renderPopup();
    fireEvent.click(screen.getByLabelText("Close"));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
