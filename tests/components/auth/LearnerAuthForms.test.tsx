// tests/components/auth/LearnerAuthForms.test.tsx
// The learner sign-in / sign-up forms validate before calling the API.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import LoginPage from "@/app/learner/login/page";
import RegisterPage from "@/app/learner/register/page";

const push = vi.fn();
const login = vi.fn();
const register = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/page/learner/auth/GoogleSignIn", () => ({ GoogleSignIn: () => null }));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ login, register }) }));
vi.mock("@/components/i18n/I18nProvider", () => ({ useT: () => ({ t: (key: string) => key }) }));

const field = (name: string) => screen.getByLabelText(`auth.${name}_label`);

beforeEach(() => vi.clearAllMocks());

describe("LoginPage", () => {
  it("shows field errors and skips the API for blank input", async () => {
    render(<LoginPage />);
    await userEvent.click(screen.getByRole("button", { name: "auth.login_button" }));

    expect(field("username")).toHaveAccessibleDescription("auth.error_username_required");
    expect(field("password")).toHaveAccessibleDescription("auth.error_password_required");
    expect(login).not.toHaveBeenCalled();
  });

  it("submits the trimmed username", async () => {
    render(<LoginPage />);
    await userEvent.type(field("username"), " learner ");
    await userEvent.type(field("password"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "auth.login_button" }));

    expect(login).toHaveBeenCalledWith("learner", "pw");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/learner"));
  });
});

describe("RegisterPage", () => {
  it("refuses a password containing a space", async () => {
    render(<RegisterPage />);
    await userEvent.type(field("username"), "learner");
    await userEvent.type(field("email"), "l@example.com");
    await userEvent.type(field("password"), "secret 123");
    await userEvent.click(screen.getByRole("button", { name: "auth.register_button" }));

    expect(field("password")).toHaveAccessibleDescription("auth.error_password_spaces");
    expect(register).not.toHaveBeenCalled();
  });
});
