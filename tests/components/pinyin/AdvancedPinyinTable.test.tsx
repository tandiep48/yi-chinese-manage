import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AdvancedPinyinTable } from "@/components/page/learner/pinyin/AdvancedPinyinTable";
import { I18nProvider } from "@/components/i18n/I18nProvider";

// jsdom implements neither audio playback nor speech synthesis; stub speech so a
// tone click (which speaks the syllable) exercises the handler without throwing.
beforeEach(() => {
  // @ts-expect-error minimal speechSynthesis stub
  window.speechSynthesis = { speak: vi.fn(), cancel: vi.fn() };
  // jsdom has no SpeechSynthesisUtterance; a stub that records the text is enough.
  class UtteranceStub {
    text: string;
    lang = "";
    constructor(text: string) {
      this.text = text;
    }
  }
  // @ts-expect-error assign stub onto the test global
  window.SpeechSynthesisUtterance = UtteranceStub;
});

function renderTable() {
  return render(
    <I18nProvider>
      <AdvancedPinyinTable />
    </I18nProvider>
  );
}

// The chart renders ~1350 nodes, hundreds of them buttons, so
// every *ByRole({ name }) recomputes accessible names across the lot — ~600ms a
// call, and again after each click. That is what pushed these cases past the 5s
// default under load. Syllables are unique text, so address them that way and
// assert the button role explicitly where it is the thing under test.
const syllable = (text: string) => screen.getByText(text);

describe("AdvancedPinyinTable", () => {
  it("renders the initial headers and final row labels", () => {
    renderTable();
    // One header row for the whole chart, so it can stay in view.
    const headers = screen.getAllByText("zh");
    expect(headers.map((h) => h.tagName)).toEqual(["TH"]);
    // The bare final appears twice: as the row label and as a clickable cell.
    expect(screen.getAllByText("ang").map((el) => el.tagName)).toEqual(["TH", "BUTTON"]);
  });

  it("opens a tone popover with the four tones of the clicked syllable", () => {
    renderTable();
    fireEvent.click(syllable("bao"));
    // The tones are real buttons; check that once here, then by text.
    expect(syllable("bāo").tagName).toBe("BUTTON");
    expect(syllable("báo")).toBeInTheDocument();
    expect(syllable("bǎo")).toBeInTheDocument();
    expect(syllable("bào")).toBeInTheDocument();
  });

  it("plays the picked tone's recording and closes the popover", () => {
    const play = vi.spyOn(window.HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    renderTable();
    fireEvent.click(syllable("bao"));
    fireEvent.click(syllable("bǎo"));
    expect((play.mock.contexts[0] as HTMLAudioElement).src).toMatch(/\/audio_pinyin\/b%C7%8Eo\.mp3$/);
    expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
    expect(screen.queryByText("bǎo")).not.toBeInTheDocument();
  });

  it("closes the popover when the chart scrolls", () => {
    renderTable();
    fireEvent.click(syllable("bao"));
    fireEvent.scroll(document.querySelector(".pinyin-chart")!);
    expect(screen.queryByText("bāo")).not.toBeInTheDocument();
  });

  it("toggles the popover closed when the same syllable is clicked again", () => {
    renderTable();
    const cell = syllable("bao");
    fireEvent.click(cell);
    expect(syllable("bāo")).toBeInTheDocument();
    fireEvent.click(cell);
    expect(screen.queryByText("bāo")).not.toBeInTheDocument();
  });
});
