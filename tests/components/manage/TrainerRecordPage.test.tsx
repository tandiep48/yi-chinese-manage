// tests/components/manage/TrainerRecordPage.test.tsx
// Trainer activity charts and the confirm-first "mark old data" flow.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { TrainerRecordPage } from "@/components/page/trainer_record/TrainerRecordPage";
import { getTrainerActivity, markOldData, previewOldData } from "@/lib/api/manage/trainerRecord";

let permissions: string[] = [];

vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user: { permissions } }) }));
vi.mock("@/lib/api/manage/trainerRecord", () => ({
  getTrainerActivity: vi.fn(),
  previewOldData: vi.fn(),
  markOldData: vi.fn(),
}));

const getActivity = vi.mocked(getTrainerActivity);
const preview = vi.mocked(previewOldData);
const mark = vi.mocked(markOldData);

const measures = {
  vocab_answers: 30, lesson_answers: 10, correct_answers: 20, study_ms: 600_000, active_learners: 2,
};
const zero = {
  vocab_answers: 0, lesson_answers: 0, correct_answers: 0, study_ms: 0, active_learners: 0,
};
const activity = {
  totals: measures,
  items: [{ date: "2026-11-01", ...zero }, { date: "2026-11-02", ...measures }],
};

beforeEach(() => {
  vi.clearAllMocks();
  permissions = ["user:read", "user:write"];
  getActivity.mockResolvedValue(activity);
});

describe("TrainerRecordPage activity", () => {
  it("shows the totals and reads a column out on hover and by keyboard", async () => {
    render(<TrainerRecordPage />);

    expect(await screen.findByText("50%", { selector: "dd" })).toBeInTheDocument();
    expect(screen.getByText("10 min", { selector: "dd" })).toBeInTheDocument();

    const chart = screen.getByRole("group", { name: /^Answers/ });
    fireEvent.pointerEnter(chart.querySelectorAll("[data-testid=chart-column]")[1]);
    expect(screen.getByRole("status")).toHaveTextContent("2 Nov30Vocab trainer10Lesson trainer");

    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("1 Nov0Vocab trainer0Lesson trainer");
  });

  it("refetches when a filter changes", async () => {
    render(<TrainerRecordPage />);
    await screen.findByText("50%", { selector: "dd" });

    await userEvent.selectOptions(screen.getByLabelText("Show"), "month");
    await userEvent.click(screen.getByLabelText("Include old data"));

    await waitFor(() =>
      expect(getActivity).toHaveBeenLastCalledWith(
        expect.objectContaining({ period: "month", include_old: true })
      )
    );
  });

  it("shows an empty state and an error", async () => {
    getActivity.mockResolvedValueOnce({ totals: zero, items: [] });
    const { unmount } = render(<TrainerRecordPage />);
    expect(await screen.findByText(/No trainer answers/)).toBeInTheDocument();
    unmount();

    getActivity.mockRejectedValueOnce(new Error("boom"));
    render(<TrainerRecordPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
  });
});

describe("TrainerRecordPage old data", () => {
  it("marks a level only after the counts are confirmed", async () => {
    preview.mockResolvedValue({ vocab_records: 975, lesson_records: 274, learners: 1 });
    mark.mockResolvedValue({ vocab_records: 975, lesson_records: 274 });
    render(<TrainerRecordPage />);

    await userEvent.selectOptions(screen.getByLabelText("HSK level"), "3");
    await userEvent.click(screen.getByRole("button", { name: "Mark as old…" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("975 vocab answers and 274 lesson");
    expect(mark).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Mark HSK 3 as old" }));
    expect(mark).toHaveBeenCalledWith(3);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(getActivity).toHaveBeenCalledTimes(2);
  });

  it("offers nothing to confirm for a level without answers", async () => {
    preview.mockResolvedValue({ vocab_records: 0, lesson_records: 0, learners: 0 });
    render(<TrainerRecordPage />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as old…" }));

    expect(await screen.findByRole("dialog")).toHaveTextContent("no current trainer answers");
    expect(screen.queryByRole("button", { name: /^Mark HSK/ })).not.toBeInTheDocument();
  });

  it("is hidden without user:write", async () => {
    permissions = ["user:read"];
    render(<TrainerRecordPage />);
    await screen.findByText("50%", { selector: "dd" });
    expect(screen.queryByText("Mark old data")).not.toBeInTheDocument();
  });
});
