// tests/components/manage/StudentProgress.test.tsx
// The student list, one student's progress page, and the "mark old data" flow.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { StudentDetailPage } from "@/components/page/student_progress/StudentDetailPage";
import { StudentListPage } from "@/components/page/student_progress/StudentListPage";
import {
  getStudentActivity,
  getStudentProgress,
  listStudents,
} from "@/lib/api/manage/studentProgress";
import { markOldData, previewOldData } from "@/lib/api/manage/trainerRecord";
import type { StudentProgress } from "@/lib/types/studentProgress";

let permissions: string[] = [];

vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user: { permissions } }) }));
vi.mock("@/lib/api/manage/studentProgress", () => ({
  listStudents: vi.fn(),
  getStudentProgress: vi.fn(),
  getStudentActivity: vi.fn(),
}));
vi.mock("@/lib/api/manage/trainerRecord", () => ({ previewOldData: vi.fn(), markOldData: vi.fn() }));

const list = vi.mocked(listStudents);
const progress = vi.mocked(getStudentProgress);
const getActivity = vi.mocked(getStudentActivity);
const preview = vi.mocked(previewOldData);
const mark = vi.mocked(markOldData);

const lan = {
  id: 4, username: "lan", level: 2, words_learned: 1209, lessons_done: 7,
  study_ms: 5_400_000, active_days: 9, last_active_at: "2026-12-12T05:00:00+07:00",
};
const idle = {
  ...lan, id: 5, username: "minh", words_learned: 0, lessons_done: 0, study_ms: 0,
  active_days: 0, last_active_at: null,
};
const page = (items: (typeof lan | typeof idle)[], total = items.length) => ({
  items, total, page: 1, page_size: 20, total_pages: Math.max(1, Math.ceil(total / 20)),
});

const zero = {
  vocab: 0, lesson: 0, practice: 0, competition: 0, correct: 0, study_ms: 0, active_days: 0,
};
const measures = { ...zero, vocab: 30, lesson: 8, practice: 2, correct: 20, study_ms: 600_000, active_days: 1 };
const activity = {
  totals: measures,
  items: [{ date: "2026-11-01", ...zero }, { date: "2026-11-02", ...measures }],
};

const report: StudentProgress = {
  student: lan,
  current_lesson: { lesson_id: "H2_2_1", title: "Lili likes to run.", updated_at: null },
  levels: [{ level: 1, word_total: 500, word_done: 250, lesson_total: 102, lesson_done: 3 }],
  milestone_steps: 6,
  lessons: [{
    lesson_id: "H2_10_3", title: "Hello", steps_done: 4, completed_at: null, score_pct: 81,
    answers: 10, correct: 5, last_at: "2026-11-02T05:00:00+07:00",
  }],
  vocab_trainer: [{ mode: "typing", answers: 100, correct: 75, study_ms: 60_000 }],
  lesson_trainer: [],
  practice: [{ category: "exam", skill: "reading", answers: 4, correct: 1, study_ms: 0 }],
  competition: {
    games: 2, games_against_others: 1, wins: 0, points: 300,
    recent: [
      { session_id: 2, finished_at: null, category: "vocab", level: 1, points: 100, rank: 2, players: 2 },
      { session_id: 1, finished_at: null, category: "vocab", level: 1, points: 200, rank: 1, players: 1 },
    ],
  },
};
const empty: StudentProgress = {
  ...report, student: idle, current_lesson: null, lessons: [], vocab_trainer: [], practice: [],
  competition: { games: 0, games_against_others: 0, wins: 0, points: 0, recent: [] },
};

beforeEach(() => {
  vi.clearAllMocks();
  permissions = ["student_progress:read", "user:write"];
  list.mockResolvedValue(page([lan, idle]));
  progress.mockResolvedValue(report);
  getActivity.mockResolvedValue(activity);
});

describe("student list", () => {
  it("shows each student's key numbers and links to their page", async () => {
    render(<StudentListPage />);

    expect(await screen.findByRole("link", { name: "lan" })).toHaveAttribute(
      "href", "/manage/student_progress/4"
    );
    const [, first, second] = screen.getAllByRole("row");
    expect(first).toHaveTextContent("lan21,20971.5 h12 Dec 2026");
    expect(second).toHaveTextContent("minh2000 minNever");
  });

  it("searches from the first page and says when nothing matches", async () => {
    list.mockResolvedValueOnce(page([lan], 45));
    render(<StudentListPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(list).toHaveBeenLastCalledWith(2, 20, "");

    list.mockResolvedValue(page([]));
    await userEvent.type(screen.getByLabelText("Search students"), "zed{Enter}");
    expect(list).toHaveBeenLastCalledWith(1, 20, "zed");
    expect(await screen.findByText("No student matches “zed”.")).toBeInTheDocument();
  });

  it("shows an error instead of an empty list", async () => {
    list.mockRejectedValue(new Error("boom"));
    render(<StudentListPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("student page", () => {
  it("shows progress per level, lesson, area and game", async () => {
    render(<StudentDetailPage studentId={4} />);

    expect(await screen.findByRole("heading", { name: "lan" })).toBeInTheDocument();
    expect(progress).toHaveBeenCalledWith(4);
    expect(screen.getByRole("meter", { name: "HSK 1 words learned" })).toHaveAttribute("aria-valuenow", "250");
    expect(screen.getByText("250 / 500 (50%)")).toBeInTheDocument();

    const lessons = screen.getByRole("region", { name: "Lessons and milestones" });
    expect(lessons).toHaveTextContent("HSK 2 · Lesson 2 · Part 1 (Lili likes to run.)");
    expect(within(lessons).getAllByRole("row")[1]).toHaveTextContent(
      "HSK 2 · Lesson 10 · Part 3Hello4 / 6–81%1050%2 Nov 2026"
    );

    expect(screen.getByRole("meter", { name: "Vocab trainer: Typing correct answers" })).toBeInTheDocument();
    expect(screen.getByText("Exam, reading")).toBeInTheDocument();
    const games = screen.getByRole("region", { name: "Competition" });
    expect(games).toHaveTextContent("2 of 2");
    expect(games).toHaveTextContent("Played alone");
  });

  it("reads an activity column out on hover and by keyboard", async () => {
    render(<StudentDetailPage studentId={4} />);
    const chart = await screen.findByRole("group", { name: /^Answers/ });

    fireEvent.pointerEnter(chart.querySelectorAll("[data-testid=chart-column]")[1]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "2 Nov30Vocab trainer8Lesson trainer2HSK practice0Competition"
    );
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("1 Nov0Vocab trainer");
  });

  it("refetches only this student's activity when a filter changes", async () => {
    render(<StudentDetailPage studentId={4} />);
    await userEvent.selectOptions(await screen.findByLabelText("Show"), "month");
    await userEvent.click(screen.getByLabelText("Include old data"));

    await waitFor(() =>
      expect(getActivity).toHaveBeenLastCalledWith(
        4, expect.objectContaining({ period: "month", include_old: true })
      )
    );
    expect(progress).toHaveBeenCalledTimes(1);
  });

  it("has an empty state for every section", async () => {
    progress.mockResolvedValue(empty);
    getActivity.mockResolvedValue({ totals: zero, items: [] });
    render(<StudentDetailPage studentId={5} />);

    expect(await screen.findByText("No activity in this date range.")).toBeInTheDocument();
    expect(screen.getByText("No lesson started yet.")).toBeInTheDocument();
    expect(screen.getAllByText("No answers yet.")).toHaveLength(3);
    expect(screen.getByText("No competition games yet.")).toBeInTheDocument();
  });

  it("shows why a student could not be loaded", async () => {
    progress.mockRejectedValue(new Error("Student not found."));
    render(<StudentDetailPage studentId={9} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Student not found.");
    expect(getActivity).not.toHaveBeenCalled();
  });
});

describe("mark old data", () => {
  it("marks a level only after the counts are confirmed", async () => {
    preview.mockResolvedValue({ vocab_records: 975, lesson_records: 274, learners: 1 });
    mark.mockResolvedValue({ vocab_records: 975, lesson_records: 274 });
    render(<StudentListPage />);

    await userEvent.selectOptions(screen.getByLabelText("HSK level"), "3");
    await userEvent.click(screen.getByRole("button", { name: "Mark as old…" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("975 vocab answers and 274 lesson");
    expect(mark).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Mark HSK 3 as old" }));
    expect(mark).toHaveBeenCalledWith(3);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("offers nothing to confirm for a level without answers", async () => {
    preview.mockResolvedValue({ vocab_records: 0, lesson_records: 0, learners: 0 });
    render(<StudentListPage />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as old…" }));

    expect(await screen.findByRole("dialog")).toHaveTextContent("no current trainer answers");
    expect(screen.queryByRole("button", { name: /^Mark HSK/ })).not.toBeInTheDocument();
  });

  it("is hidden from an analyst", async () => {
    permissions = ["manage:access", "student_progress:read"];
    render(<StudentListPage />);
    await screen.findByRole("link", { name: "lan" });
    expect(screen.queryByText("Mark old data")).not.toBeInTheDocument();
  });
});
