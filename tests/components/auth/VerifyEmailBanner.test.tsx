// tests/components/auth/VerifyEmailBanner.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { VerifyEmailBanner } from "@/components/page/learner/auth/VerifyEmailBanner";
import { confirmVerificationCode, sendVerificationCode } from "@/lib/api/auth";

const patchUser = vi.fn();
let user: { email: string; verification_required: boolean } | null;
let active = false;

vi.mock("@/lib/api/auth");
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ user, patchUser }) }));
vi.mock("@/components/layout/LearnerSessionContext", () => ({ useLearnerSession: () => ({ active }) }));
vi.mock("@/components/i18n/I18nProvider", () => ({ useT: () => ({ t: (key: string) => key }) }));

beforeEach(() => {
  vi.clearAllMocks();
  user = { email: "a@example.com", verification_required: true };
  active = false;
});

const confirmButton = () => screen.getByRole("button", { name: "verify_email.confirm" });

describe("VerifyEmailBanner", () => {
  it.each([
    ["signed out", () => { user = null; }],
    ["verified", () => { user!.verification_required = false; }],
    ["in a learning activity", () => { active = true; }],
  ])("stays away when %s", (_name, arrange) => {
    arrange();
    const { container } = render(<VerifyEmailBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("verifies a complete code, digits only", async () => {
    vi.mocked(confirmVerificationCode).mockResolvedValue({ email_verified: true });
    render(<VerifyEmailBanner />);
    await userEvent.type(screen.getByRole("textbox"), "12a345");
    expect(confirmButton()).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox"), "6");
    await userEvent.click(confirmButton());
    expect(confirmVerificationCode).toHaveBeenCalledWith("123456");
    expect(patchUser).toHaveBeenCalledWith({ email_verified: true, verification_required: false });
  });

  it("keeps the banner and shows the reason when the code is wrong", async () => {
    vi.mocked(confirmVerificationCode).mockRejectedValue(new Error("not correct"));
    render(<VerifyEmailBanner />);
    await userEvent.type(screen.getByRole("textbox"), "123456");
    await userEvent.click(confirmButton());
    expect(screen.getByRole("status")).toHaveTextContent("not correct");
    expect(patchUser).not.toHaveBeenCalled();
  });

  it("sends another code", async () => {
    vi.mocked(sendVerificationCode).mockResolvedValue({ email: "a@example.com" });
    render(<VerifyEmailBanner />);
    await userEvent.click(screen.getByRole("button", { name: "verify_email.resend" }));
    expect(screen.getByRole("status")).toHaveTextContent("verify_email.sent");
  });
});
