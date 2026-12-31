// tests/components/lesson/LessonFlow.test.tsx
// Two end-of-lesson behaviours:
//  - Translation → Next asks to confirm, then (on confirm) makes the next lesson the
//    learner's current lesson so the dashboard follows it — no completion gate.
//  - Finishing the last part offers the two master trainers (Vocab, then Lesson)
//    before Grammar; each is independently skippable.
// The milestone, master stage, study panels, shell, data hooks and navigation are mocked.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { LessonFlow } from "@/components/page/learner/lesson/LessonFlow";
import { resolveNextLessonFirstPart } from "@/lib/api/learner/lessons";
import { saveRecentLearning } from "@/lib/api/learner/recent";
import { invalidateCurrentLesson } from "@/hooks/lesson/useCurrentLesson";

vi.mock("@/components/i18n/I18nProvider", () => ({
  useT: () => ({ t: (k: string) => k, lang: "en" }),
}));
const auth = vi.hoisted(() => ({ guest: false }));
vi.mock("@/components/auth/useIsGuest", () => ({ useIsGuest: () => auth.guest }));
vi.mock("@/hooks/lesson/useLessonParts", () => ({
  useLessonParts: () => ({
    loading: false,
    error: null,
    header: null,
    parts: [{ passageId: "H2_1_1", partNum: "1", isNumber: false, title: null, progress: null }],
  }),
}));
vi.mock("@/hooks/shared/useGrammar", () => ({
  useGrammar: () => ({ loading: false, error: null, sections: [] }),
}));
vi.mock("@/hooks/shared/useTranslation", () => ({
  useTranslation: () => ({ loading: false, error: null, rows: [] }),
}));
vi.mock("@/lib/api/learner/lessons", () => ({
  resolveNextLessonFirstPart: vi.fn(),
}));
vi.mock("@/lib/api/learner/recent", () => ({ saveRecentLearning: vi.fn() }));
vi.mock("@/hooks/lesson/useCurrentLesson", () => ({ invalidateCurrentLesson: vi.fn() }));

// The milestone exposes a button that fires onLessonComplete, so a test can reach the
// end-of-lesson sequence without driving the real six steps.
vi.mock("@/components/page/learner/milestone/MilestoneRunner", () => ({
  MilestoneRunner: ({ onLessonComplete }: { onLessonComplete?: () => void }) => (
    <div data-testid="milestone">
      <button onClick={() => onLessonComplete?.()}>complete-lesson</button>
    </div>
  ),
}));
// The master stage is driven only through its navigation seams here.
vi.mock("@/components/page/learner/lesson/MasterTrainerStage", () => ({
  MasterTrainerStage: (p: {
    engine: string;
    types?: string[];
    onSkip: () => void;
    next: { label: string; onClick: () => void };
    nextLesson: { onClick: () => void; disabled?: boolean };
  }) => (
    <div data-testid={`master-${p.engine}`} data-types={p.types?.join()}>
      <button onClick={p.onSkip}>master-skip</button>
      <button onClick={p.next.onClick}>{p.next.label}</button>
      <button onClick={p.nextLesson.onClick} disabled={p.nextLesson.disabled}>
        master-next-lesson
      </button>
    </div>
  ),
}));
vi.mock("@/components/page/learner/grammar/GrammarPanel", () => ({
  GrammarPanel: () => <div data-testid="grammar-panel" />,
}));
vi.mock("@/components/page/learner/translation/TranslationPanel", () => ({
  TranslationPanel: () => <div data-testid="translation-panel" />,
}));
vi.mock("@/components/page/learner/lesson/LessonStudyShell", () => ({
  LessonStudyShell: ({
    children,
    onSelectDomain,
  }: {
    children: React.ReactNode;
    onSelectDomain: (d: string) => void;
  }) => (
    <div>
      <button onClick={() => onSelectDomain("grammar")}>sidebar-grammar</button>
      {children}
    </div>
  ),
}));

const mockResolveNext = vi.mocked(resolveNextLessonFirstPart);
const mockSaveRecent = vi.mocked(saveRecentLearning);
const mockInvalidate = vi.mocked(invalidateCurrentLesson);

describe("LessonFlow — Translation → Next confirm (#1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSaveRecent.mockResolvedValue(undefined);
  });

  it.each([
    ["H2_2_1", false],
    ["H2_3_1", true],
  ])("rolls a visitor on to %s, locked: %s", async (next, locked) => {
    auth.guest = true;
    mockResolveNext.mockResolvedValue(next);
    render(<LessonFlow passageId="H2_1_1" initialDomain="translation" />);
    fireEvent.click(screen.getByText("milestone.next_lesson"));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("milestone.next_lesson"));
    await waitFor(() => expect(screen.queryByTestId("translation-panel")).not.toBeInTheDocument());
    expect(!!screen.queryByText("guest.locked_title")).toBe(locked);
    auth.guest = false;
  });

  it("confirms before rolling on, then persists the next lesson as current", async () => {
    mockResolveNext.mockResolvedValue("H2_2_1");
    render(<LessonFlow passageId="H2_1_1" initialDomain="translation" />);

    expect(screen.getByTestId("translation-panel")).toBeInTheDocument();
    // The nav Next opens the confirm dialog — it does not advance yet.
    fireEvent.click(screen.getByText("milestone.next_lesson"));
    expect(mockResolveNext).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("milestone.next_lesson_confirm_title")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByText("milestone.next_lesson"));
    await waitFor(() => {
      expect(mockResolveNext).toHaveBeenCalledWith("H2_1_1");
      expect(mockSaveRecent).toHaveBeenCalledWith("H2_2_1");
      expect(mockInvalidate).toHaveBeenCalled();
    });
  });

  it("cancelling the confirm keeps the learner on Translation and advances nothing", async () => {
    mockResolveNext.mockResolvedValue("H2_2_1");
    render(<LessonFlow passageId="H2_1_1" initialDomain="translation" />);

    fireEvent.click(screen.getByText("milestone.next_lesson"));
    fireEvent.click(screen.getByText("milestone.confirm_cancel_btn"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("translation-panel")).toBeInTheDocument();
    expect(mockResolveNext).not.toHaveBeenCalled();
    expect(mockSaveRecent).not.toHaveBeenCalled();
  });

  it("does not persist anything at the last lesson of the level", async () => {
    mockResolveNext.mockResolvedValue(null);
    render(<LessonFlow passageId="H2_1_1" initialDomain="translation" />);

    fireEvent.click(screen.getByText("milestone.next_lesson"));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("milestone.next_lesson"));

    await waitFor(() => expect(mockResolveNext).toHaveBeenCalled());
    expect(mockSaveRecent).not.toHaveBeenCalled();
    expect(mockInvalidate).not.toHaveBeenCalled();
  });
});

describe("LessonFlow — end-of-lesson master trainers (#5)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("runs Vocab then Lesson master, then Grammar, when both are confirmed", () => {
    render(<LessonFlow passageId="H2_1_1" />);

    fireEvent.click(screen.getByText("complete-lesson"));
    // First prompt: Master Vocab.
    expect(screen.getByText("milestone.master_vocab_confirm_title")).toBeInTheDocument();
    fireEvent.click(screen.getByText("milestone.confirm_start_btn"));
    expect(screen.getByTestId("master-vocab")).toBeInTheDocument();

    // Its results lead straight into Master Lesson.
    fireEvent.click(screen.getByText("picker.lesson_trainer_btn"));
    expect(screen.getByTestId("master-lesson")).toBeInTheDocument();

    // Finishing the lesson trainer continues the flow into Grammar.
    fireEvent.click(screen.getByText("grammar.page_title"));
    expect(screen.getByTestId("grammar-panel")).toBeInTheDocument();
  });

  it("skipping Vocab still offers Lesson; skipping that goes straight to Grammar", () => {
    render(<LessonFlow passageId="H2_1_1" />);

    fireEvent.click(screen.getByText("complete-lesson"));
    fireEvent.click(screen.getByText("milestone.confirm_skip_btn")); // skip Vocab
    expect(screen.queryByTestId("master-vocab")).not.toBeInTheDocument();
    expect(screen.getByText("milestone.master_lesson_confirm_title")).toBeInTheDocument();

    fireEvent.click(screen.getByText("milestone.confirm_skip_btn")); // skip Lesson
    expect(screen.getByTestId("grammar-panel")).toBeInTheDocument();
  });
});

describe("LessonFlow — opened as an exam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSaveRecent.mockResolvedValue(undefined);
  });

  it("starts at once with the picked skills, then trains the next engine in full", () => {
    render(<LessonFlow passageId="H2_1_1" initialExam={{ engine: "vocab", types: ["listen"] }} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("master-vocab")).toHaveAttribute("data-types", "listen");

    fireEvent.click(screen.getByText("picker.lesson_trainer_btn"));
    expect(screen.getByTestId("master-lesson")).not.toHaveAttribute("data-types");
  });

  it("leaves the exam for Grammar from the sidebar", () => {
    render(<LessonFlow passageId="H2_1_1" initialExam={{ engine: "vocab", types: ["listen"] }} />);
    fireEvent.click(screen.getByText("sidebar-grammar"));
    expect(screen.getByTestId("grammar-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("master-vocab")).not.toBeInTheDocument();
  });

  it("asks first when no skills were picked", () => {
    render(<LessonFlow passageId="H2_1_1" initialExam={{ engine: "lesson" }} />);
    expect(screen.getByText("milestone.master_lesson_confirm_title")).toBeInTheDocument();
  });

  it("moves on to the next lesson from the results", async () => {
    mockResolveNext.mockResolvedValue("H2_2_1");
    render(<LessonFlow passageId="H2_1_1" initialExam={{ engine: "vocab", types: ["listen"] }} />);
    fireEvent.click(screen.getByText("master-next-lesson"));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("milestone.next_lesson"));
    expect(await screen.findByTestId("milestone")).toBeInTheDocument();
    expect(mockSaveRecent).toHaveBeenCalledWith("H2_2_1");
  });

  it("stays on the results at the last lesson of the level", async () => {
    mockResolveNext.mockResolvedValue(null);
    render(<LessonFlow passageId="H2_1_1" initialExam={{ engine: "vocab", types: ["listen"] }} />);
    fireEvent.click(screen.getByText("master-next-lesson"));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("milestone.next_lesson"));
    await waitFor(() => expect(mockResolveNext).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText("master-next-lesson")).toBeDisabled());
    expect(screen.getByTestId("master-vocab")).toBeInTheDocument();
  });
});
