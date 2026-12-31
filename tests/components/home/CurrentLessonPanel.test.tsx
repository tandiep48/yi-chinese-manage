// tests/components/home/CurrentLessonPanel.test.tsx
// The learner home's current-lesson rail: a loading skeleton, an empty state that
// points at the picker, and the populated card with lesson context and milestone
// progress. The card is informational — it carries no Continue button. The two
// data hooks are mocked; i18n is real so assertions use the shipped EN strings.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { useCurrentLesson } from "@/hooks/lesson/useCurrentLesson";
import { useLessonMilestone } from "@/hooks/lesson/useLessonMilestone";
import { CurrentLessonPanel } from "@/components/page/learner/home/CurrentLessonPanel";

vi.mock("@/hooks/lesson/useCurrentLesson", () => ({ useCurrentLesson: vi.fn() }));
vi.mock("@/hooks/lesson/useLessonMilestone", () => ({ useLessonMilestone: vi.fn() }));

const mockLesson = vi.mocked(useCurrentLesson);
const mockMilestone = vi.mocked(useLessonMilestone);

function milestone(step: number, done: number[]) {
  return {
    loading: false,
    error: null,
    milestone: {
      lesson_id: "H2_3_1",
      total_steps: 6,
      current_step: step,
      steps: [1, 2, 3, 4, 5, 6].map((s) => ({ step: s, completed: done.includes(s), completed_at: null })),
    },
    totalSteps: 6,
    step,
    goToStep: vi.fn(),
    isCompleted: (n: number) => done.includes(n),
    completeAndAdvance: vi.fn(),
    refreshAfterRun: vi.fn(),
    saving: false,
  } as never;
}

const DASH_LESSON = {
  lesson_id: "H2_3_1",
  hsk_level: "HSK2",
  level: 2,
  lesson: 3,
  part: 1,
  lesson_ids: ["H2_3_1", "H2_3_2"],
  updated_at: null,
};

function renderPanel() {
  render(
    <I18nProvider>
      <CurrentLessonPanel />
    </I18nProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockMilestone.mockReturnValue(milestone(1, []));
});

describe("CurrentLessonPanel", () => {
  it("shows a skeleton while the lesson loads", () => {
    mockLesson.mockReturnValue({ loading: true, lesson: null, error: null });
    const { container } = render(
      <I18nProvider>
        <CurrentLessonPanel />
      </I18nProvider>
    );
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("prompts to browse lessons when there is no current lesson", () => {
    mockLesson.mockReturnValue({ loading: false, lesson: null, error: null });
    renderPanel();
    expect(screen.getByText("You haven't started a lesson yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse lessons" })).toHaveAttribute("href", "/learner/hsk");
  });

  it("shows a finished lesson at its last step, though a visit opens on step 1", () => {
    mockLesson.mockReturnValue({ loading: false, lesson: DASH_LESSON, error: null });
    const finished = milestone(7, [1, 2, 3, 4, 5, 6]) as { step: number };
    mockMilestone.mockReturnValue({ ...finished, step: 1 } as never);
    renderPanel();
    expect(screen.getByText(/Step 6 of 6/)).toBeInTheDocument();
  });

  it("shows the lesson context and milestone progress, with no Continue button", () => {
    mockLesson.mockReturnValue({ loading: false, lesson: DASH_LESSON, error: null });
    mockMilestone.mockReturnValue(milestone(3, [1, 2]));

    renderPanel();

    expect(screen.getByText("HSK2 · Lesson 3 · Part 1")).toBeInTheDocument();
    expect(screen.getByText(/Step 3 of 6/)).toBeInTheDocument();
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "2");
    expect(bar).toHaveAttribute("aria-valuemax", "6");

    expect(screen.queryByRole("button", { name: /Continue/ })).toBeNull();
  });
});
