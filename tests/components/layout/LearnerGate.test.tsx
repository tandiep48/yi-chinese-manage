// What a signed-out visitor sees on each kind of learner page.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LearnerGate } from "@/components/layout/LearnerGate";

const nav = vi.hoisted(() => ({ pathname: "/learner", query: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => nav,
}));
const auth = vi.hoisted(() => ({ user: null as object | null, loading: false }));
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => auth }));
vi.mock("@/components/i18n/I18nProvider", () => ({ useT: () => ({ t: (k: string) => k }) }));

function open(pathname: string, query = "") {
  Object.assign(nav, { pathname, query });
  render(<LearnerGate>page</LearnerGate>);
}

beforeEach(() => {
  nav.replace.mockClear();
  Object.assign(auth, { user: null, loading: false });
});

describe("LearnerGate", () => {
  it("opens a free lesson", () => {
    open("/learner/lesson", "lesson_id=H1_2_1");
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("offers an account in place of a locked lesson", () => {
    open("/learner/lesson", "lesson_id=H1_3_1");
    expect(screen.queryByText("page")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "guest.create_account" })).toHaveAttribute("href", "/learner/register");
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("sends an account-only page to the login page", () => {
    open("/learner/vocab");
    expect(screen.queryByText("page")).not.toBeInTheDocument();
    expect(nav.replace).toHaveBeenCalledWith("/learner/login");
  });

  it.each([
    ["while the session is being checked", { loading: true }],
    ["for a signed-in learner", { user: { id: 1 } }],
  ])("shows every page %s", (_, state) => {
    Object.assign(auth, state);
    open("/learner/vocab");
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(nav.replace).not.toHaveBeenCalled();
  });
});
