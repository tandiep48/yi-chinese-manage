// tests/components/learner/CompetitionPlayScreen.test.tsx
// The Jade play screen: room header, round-progress card with countdown, the
// leaderboard (medals, collapse, own progress) and the Leave-room action — and no chat.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Leaderboard } from "@/components/page/learner/competition/Leaderboard";
import { PlayStatusCard } from "@/components/page/learner/competition/PlayStatusCard";
import { RoomHeader } from "@/components/page/learner/competition/RoomHeader";
import { SectionScreen } from "@/components/page/learner/competition/SectionScreen";
import type { CompetitionRoom, CompetitionScore, CompetitionSession } from "@/lib/types/competition";

vi.mock("@/components/i18n/I18nProvider", () => ({
  useT: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      vars ? `${key}:${Object.values(vars).join(",")}` : key,
    lang: "en",
  }),
}));

vi.mock("@/hooks/competition/useCompetitionTrainer", () => ({
  useCompetitionTrainer: () => ({
    status: "loading",
    activity: null,
    activityKey: 0,
    progress: { current: 3, total: 10 },
    recordAnswer: vi.fn(),
    advance: vi.fn(),
  }),
}));
vi.mock("@/hooks/competition/useCompetitionLessonTrainer", () => ({
  useCompetitionLessonTrainer: () => ({
    status: "empty",
    task: null,
    taskKey: 0,
    progress: { current: 0, total: 0 },
    recordAnswer: vi.fn(),
    advance: vi.fn(),
  }),
}));

function score(user_id: number, total_points: number, rank: number): CompetitionScore {
  return {
    user_id,
    username: `player${user_id}`,
    listening_points: 0,
    reading_points: 0,
    total_points,
    total_response_time_ms: 0,
    rank,
    finished_at: null,
  };
}

const EIGHT = Array.from({ length: 8 }, (_, i) => score(i + 1, 450 - i * 50, i + 1));

const ROOM = {
  id: 1,
  room_code: "GGTM5G",
  level: 2,
  lesson_ids: ["H2_2_1"],
  category: "vocab",
  activity_type: "all",
  members: [],
} as unknown as CompetitionRoom;

describe("Leaderboard", () => {
  it("shows medal cards for 1st and 2nd and collapses the rest", () => {
    render(<Leaderboard scores={EIGHT} userId={1} myProgress={null} />);
    expect(screen.getByText("player1")).toBeInTheDocument();
    expect(screen.getByText("player4")).toBeInTheDocument();
    expect(screen.queryByText("player5")).toBeNull();
    expect(screen.getByText("competition.more_players:4,5,8")).toBeInTheDocument();
  });

  it("expands to everyone and collapses again", () => {
    render(<Leaderboard scores={EIGHT} userId={1} myProgress={null} />);
    fireEvent.click(screen.getByRole("button", { name: /competition.show_all/ }));
    expect(screen.getByText("player8")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /competition.show_less/ }));
    expect(screen.queryByText("player8")).toBeNull();
  });

  it("tags the viewer and shows only their round progress", () => {
    render(<Leaderboard scores={EIGHT} userId={1} myProgress={{ current: 9, total: 10 }} />);
    expect(screen.getByText("competition.you_badge")).toBeInTheDocument();
    expect(screen.getByText("8/10")).toBeInTheDocument();
    // Only the viewer's row carries a bar — the server reports no progress for others.
    expect(document.querySelectorAll(".cp-bar-fill")).toHaveLength(1);
    expect(screen.getAllByText("competition.runner_up")).toHaveLength(1);
  });
});

describe("PlayStatusCard", () => {
  it("shows the group, percent done and the countdown", () => {
    render(<PlayStatusCard kind="group" progress={{ current: 3, total: 10 }} remainingMs={42_000} />);
    expect(screen.getByText("competition.group_n:03")).toBeInTheDocument();
    expect(screen.getByText("competition.groups_total:10")).toBeInTheDocument();
    expect(screen.getByText("competition.done_pct:20")).toBeInTheDocument();
    expect(screen.getByText("2/10")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("00:42");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "20");
  });

  it("labels tasks for lesson rooms and hides the timer without a deadline", () => {
    render(<PlayStatusCard kind="task" progress={{ current: 1, total: 5 }} remainingMs={null} />);
    expect(screen.getByText("competition.task_n:01")).toBeInTheDocument();
    expect(screen.queryByRole("timer")).toBeNull();
  });
});

describe("RoomHeader", () => {
  it("shows the room code and the lesson chip, and copies the code", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<RoomHeader room={ROOM} />);

    expect(screen.getByText("GGTM5G")).toBeInTheDocument();
    expect(screen.getByText("competition.lesson_chip:HSK 2,2")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "competition.copy_room_code" }));
    });
    expect(writeText).toHaveBeenCalledWith("GGTM5G");
  });
});

describe("SectionScreen", () => {
  const session = { id: 7, section_ends_at: null, lesson_tasks: [] } as unknown as CompetitionSession;

  function renderScreen(onLeave = vi.fn()) {
    render(
      <SectionScreen
        room={ROOM}
        session={session}
        scores={EIGHT}
        userId={1}
        onVocabAnswer={vi.fn()}
        onLessonAnswer={vi.fn()}
        onFinish={vi.fn()}
        onLeave={onLeave}
      />
    );
    return onLeave;
  }

  beforeEach(() => vi.spyOn(window, "confirm").mockReturnValue(false));
  afterEach(() => vi.restoreAllMocks());

  it("has no chat box", () => {
    renderScreen();
    expect(screen.queryByPlaceholderText(/message/i)).toBeNull();
    expect(document.querySelector(".chat-panel, .chat-list, .chat-input-row")).toBeNull();
  });

  it("leaves the room only after the player confirms", () => {
    vi.mocked(window.confirm).mockReturnValueOnce(false).mockReturnValueOnce(true);
    const onLeave = renderScreen();
    const quit = screen.getByRole("button", { name: /competition.quit_room$/ });

    fireEvent.click(quit);
    expect(onLeave).not.toHaveBeenCalled();
    fireEvent.click(quit);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it("hosts the activity's action button in the action bar", () => {
    renderScreen();
    expect(document.querySelector(".competition-action-bar .cp-action-slot")).not.toBeNull();
  });
});
