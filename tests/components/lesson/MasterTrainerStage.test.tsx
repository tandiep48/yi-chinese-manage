// tests/components/lesson/MasterTrainerStage.test.tsx
// The end-of-lesson master trainer wrapper: it resolves the lesson-wide word set
// for Vocab, hands the part ids (mode="master") to the Lesson trainer, lets the
// learner skip while training, and offers the ways on at the recap. The trainers and
// the words endpoint are mocked; the real component owns only the nav + wiring.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { TrainerScreen } from "@/components/page/learner/trainer/TrainerShell";
import { MasterTrainerStage } from "@/components/page/learner/lesson/MasterTrainerStage";
import { resolveTrainerWords } from "@/lib/api/learner/vocabTrainer";

vi.mock("@/components/i18n/I18nProvider", () => ({
  useT: () => ({ t: (k: string) => k, lang: "en" }),
}));
vi.mock("@/lib/api/learner/vocabTrainer", () => ({ resolveTrainerWords: vi.fn() }));

// Each trainer mock records its props and exposes a button to drive onScreenChange,
// standing in for reaching the recap.
let vocabProps: Record<string, unknown> | null = null;
let lessonProps: Record<string, unknown> | null = null;
vi.mock("@/components/page/learner/vocab-training/VocabTrainerPage", () => ({
  VocabTrainerPage: (p: { onScreenChange?: (s: TrainerScreen) => void }) => {
    vocabProps = p as Record<string, unknown>;
    return (
      <div data-testid="vocab-trainer">
        <button onClick={() => p.onScreenChange?.("training")}>to-training</button>
        <button onClick={() => p.onScreenChange?.("complete")}>to-complete</button>
      </div>
    );
  },
}));
vi.mock("@/components/page/learner/lesson-training/LessonTrainerPage", () => ({
  LessonTrainerPage: (p: { onScreenChange?: (s: TrainerScreen) => void }) => {
    lessonProps = p as Record<string, unknown>;
    return (
      <div data-testid="lesson-trainer">
        <button onClick={() => p.onScreenChange?.("complete")}>to-complete</button>
      </div>
    );
  },
}));

const nav = (over = {}) => ({
  lessonId: "H2_2_1",
  onSkip: vi.fn(),
  next: { label: "next-stage", onClick: vi.fn() },
  nextLesson: { label: "next-lesson", onClick: vi.fn() },
  ...over,
});

const mockResolve = vi.mocked(resolveTrainerWords);

beforeEach(() => {
  vi.clearAllMocks();
  vocabProps = null;
  lessonProps = null;
});

describe("MasterTrainerStage — vocab", () => {
  it("resolves the lesson-wide words and runs the vocab trainer", async () => {
    mockResolve.mockResolvedValue([{ word: "好" }] as never);
    render(<MasterTrainerStage engine="vocab" passageIds={["H2_2_1", "H2_2_2"]} {...nav()} />);

    await waitFor(() => expect(screen.getByTestId("vocab-trainer")).toBeInTheDocument());
    expect(mockResolve).toHaveBeenCalledWith({ lesson_ids: ["H2_2_1", "H2_2_2"] });
    expect(vocabProps?.words).toEqual([{ word: "好" }]);
  });

  it("skips to onDone while training", async () => {
    mockResolve.mockResolvedValue([{ word: "好" }] as never);
    const onDone = vi.fn();
    render(<MasterTrainerStage engine="vocab" passageIds={["H2_2_1"]} {...nav({ onSkip: onDone })} />);

    await waitFor(() => expect(screen.getByTestId("vocab-trainer")).toBeInTheDocument());
    fireEvent.click(screen.getByText("milestone.skip_training"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("shows the next stage (not the trainer) when the lesson has no vocab", async () => {
    mockResolve.mockResolvedValue([]);
    const props = nav();
    render(<MasterTrainerStage engine="vocab" passageIds={["H2_2_1"]} {...props} />);

    await waitFor(() => expect(screen.getByText("milestone.no_vocab")).toBeInTheDocument());
    expect(screen.queryByTestId("vocab-trainer")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("next-stage"));
    expect(props.next.onClick).toHaveBeenCalledTimes(1);
  });

  it("offers the next stage and the next lesson on the recap", async () => {
    mockResolve.mockResolvedValue([{ word: "好" }] as never);
    const props = nav();
    render(<MasterTrainerStage engine="vocab" passageIds={["H2_2_1"]} {...props} />);

    await waitFor(() => expect(screen.getByTestId("vocab-trainer")).toBeInTheDocument());
    expect(screen.queryByText("next-lesson")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("to-complete")); // reach the recap
    fireEvent.click(screen.getByText("next-lesson"));
    expect(props.nextLesson.onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("milestone.skip_training")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("next-stage"));
    expect(props.next.onClick).toHaveBeenCalledTimes(1);
  });
});

describe("MasterTrainerStage — opened as an exam", () => {
  it("waits for the lesson's parts, then trains only the picked skills", async () => {
    mockResolve.mockResolvedValue([{ word: "好" }] as never);
    const props = nav();
    const { rerender } = render(<MasterTrainerStage engine="vocab" passageIds={[]} types={["listen"]} {...props} />);
    expect(screen.getByText("trainer.loading")).toBeInTheDocument();
    expect(mockResolve).not.toHaveBeenCalled();

    rerender(<MasterTrainerStage engine="vocab" passageIds={["H2_2_1"]} types={["listen"]} {...props} />);
    await waitFor(() => expect(vocabProps?.types).toEqual(["listen"]));
  });

  it("shows where the learner is", () => {
    render(<MasterTrainerStage engine="lesson" passageIds={["H2_2_1"]} {...nav()} />);
    expect(screen.getByRole("link", { name: "picker.lesson_prefix 2" })).toHaveAttribute("href", "/learner/hsk/HSK2/2");
    expect(screen.getByText("milestone.master_lesson_title")).toHaveAttribute("aria-current", "page");
  });
});

describe("MasterTrainerStage — lesson", () => {
  it("runs the lesson trainer in master mode over the given parts, no words fetch", () => {
    render(
      <MasterTrainerStage engine="lesson" passageIds={["H2_2_1", "H2_2_2"]} {...nav()} />
    );

    expect(screen.getByTestId("lesson-trainer")).toBeInTheDocument();
    expect(mockResolve).not.toHaveBeenCalled();
    expect(lessonProps?.mode).toBe("master");
    expect(lessonProps?.passageIds).toEqual(["H2_2_1", "H2_2_2"]);
  });
});

describe("MasterTrainerStage — running session", () => {
  it("reports a run only while the questions are being answered, and Skip needs no consent", async () => {
    mockResolve.mockResolvedValue([{ word: "好" }] as never);
    const onRunningChange = vi.fn();
    const props = nav();
    const { unmount } = render(
      <MasterTrainerStage engine="vocab" passageIds={["H2_2_1"]} onRunningChange={onRunningChange} {...props} />
    );
    await screen.findByTestId("vocab-trainer");
    expect(onRunningChange).not.toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByText("to-training"));
    expect(onRunningChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByText("milestone.skip_training"));
    expect(props.onSkip).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByText("to-complete"));
    expect(onRunningChange).toHaveBeenLastCalledWith(false);

    fireEvent.click(screen.getByText("next-stage"));
    unmount();
    expect(onRunningChange).toHaveBeenLastCalledWith(false);
  });
});
