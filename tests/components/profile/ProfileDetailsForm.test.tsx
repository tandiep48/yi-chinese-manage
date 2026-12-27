// tests/components/profile/ProfileDetailsForm.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ProfileDetailsForm } from "@/components/page/learner/profile/ProfileDetailsForm";
import { updateProfileDetails } from "@/lib/api/learner/profile";

const patchUser = vi.fn();
vi.mock("@/lib/api/learner/profile");
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ patchUser }) }));
vi.mock("@/components/i18n/I18nProvider", () => ({ useT: () => ({ t: (key: string) => key }) }));

const NONE = { full_name: null, target_level: null, learning_goal: null, daily_goal_minutes: null };
const save = () => userEvent.click(screen.getByRole("button", { name: "profile.save_details" }));

beforeEach(() => vi.clearAllMocks());

describe("ProfileDetailsForm", () => {
  it("saves the entered details and updates the signed-in user", async () => {
    const saved = {
      full_name: "Mèo", target_level: 9, learning_goal: "exam" as const, daily_goal_minutes: 20,
    };
    vi.mocked(updateProfileDetails).mockResolvedValue(saved);
    render(<ProfileDetailsForm initial={NONE} />);
    await userEvent.type(screen.getByLabelText("profile.full_name"), " Mèo ");
    await userEvent.selectOptions(screen.getByLabelText("profile.target_level"), "9");
    await userEvent.selectOptions(screen.getByLabelText("profile.learning_goal"), "exam");
    await userEvent.type(screen.getByLabelText("profile.daily_goal"), "20");
    await save();
    expect(updateProfileDetails).toHaveBeenCalledWith(saved);
    expect(patchUser).toHaveBeenCalledWith(saved);
    expect(screen.getByRole("status")).toHaveTextContent("profile.details_saved");
  });

  it("sends null for cleared fields and shows a refusal", async () => {
    vi.mocked(updateProfileDetails).mockRejectedValue(new Error("refused"));
    render(<ProfileDetailsForm initial={{ ...NONE, full_name: "Ann", target_level: 3 }} />);
    await userEvent.clear(screen.getByLabelText("profile.full_name"));
    await userEvent.selectOptions(screen.getByLabelText("profile.target_level"), "");
    await save();
    expect(updateProfileDetails).toHaveBeenCalledWith(NONE);
    expect(screen.getByRole("status")).toHaveTextContent("refused");
    expect(patchUser).not.toHaveBeenCalled();
  });
});
