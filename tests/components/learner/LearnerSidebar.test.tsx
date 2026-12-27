// tests/components/learner/LearnerSidebar.test.tsx
// The learner sidebar: nav items + active state, auth-dependent account block,
// the desktop collapse toggle, the mobile drawer, and the settings modal it
// opens. next/navigation, auth, and the hanzi provider are mocked; i18n is real
// so assertions use the shipped EN strings.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { usePathname } from "next/navigation";
import { LearnerSidebar } from "@/components/layout/LearnerSidebar";
import { SupportProvider } from "@/components/page/learner/support/SupportContext";

import { openFresh } from "@/lib/auth/openFresh";

vi.mock("@/lib/auth/openFresh", () => ({ openFresh: vi.fn() }));
const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: vi.fn(), useRouter: () => ({ push }) }));

// A controllable "activity running in the home" flag for the leave-session guard.
// Defaults off so the rendering/nav tests above are unguarded.
const session = vi.hoisted(() => ({ active: false }));
vi.mock("@/components/layout/LearnerSessionContext", () => ({
  useLearnerSession: () => ({ active: session.active, setActive: () => {} }),
}));

let mockAuth: {
  user: { username: string; avatar_url?: string | null } | null;
  loading: boolean;
  logout: () => void;
};
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => mockAuth }));

// The settings modal always renders its controls (toggled via `hidden`), so the
// hanzi control mounts even while closed — stub the provider it reads.
vi.mock("@/components/han/HanziSettingsProvider", () => ({
  useHanziSettings: () => ({
    script: "simplified",
    font: "Noto Sans",
    setScript: vi.fn(),
    setFont: vi.fn(),
  }),
}));

function renderSidebar() {
  return render(
    <I18nProvider>
      <SupportProvider>
        <LearnerSidebar />
      </SupportProvider>
    </I18nProvider>
  );
}

describe("LearnerSidebar", () => {
  beforeEach(() => {
    vi.mocked(usePathname).mockReturnValue("/learner/vocab");
    mockAuth = { user: null, loading: false, logout: vi.fn() };
    // Clear the persisted sidebar-collapse state, but keep the language pinned to
    // EN (the app default is now VI) so these assertions read the shipped EN strings.
    localStorage.clear();
    localStorage.setItem("ui_language", "en");
    push.mockClear();
    session.active = false;
  });

  it("renders every primary nav item linked to its route", () => {
    renderSidebar();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/learner");
    expect(screen.getByRole("link", { name: "Vocabulary" })).toHaveAttribute("href", "/learner/vocab");
    expect(screen.getByRole("link", { name: "Library" })).toHaveAttribute("href", "/learner/hsk");
    expect(screen.getByRole("link", { name: "Learn Together" })).toHaveAttribute(
      "href",
      "/learner/learn-together"
    );
    // Practice and Exam moved to the learning-page tabs, so they are gone from here.
    expect(screen.queryByRole("link", { name: "Practice" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Exam" })).not.toBeInTheDocument();
  });

  it("marks the active route and not the home prefix", () => {
    renderSidebar();
    expect(screen.getByRole("link", { name: "Vocabulary" }).className).toContain("bg-white/20");
    // "/learner" is a prefix of every route, so Dashboard is only active on an exact match.
    expect(screen.getByRole("link", { name: "Dashboard" }).className).not.toContain("bg-white/20");
  });

  it("shows Login and Register when signed out, not Logout", () => {
    renderSidebar();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });

  it("shows the username and Logout when signed in", async () => {
    mockAuth = { user: { username: "tester" }, loading: false, logout: vi.fn() };
    renderSidebar();
    expect(screen.getByRole("link", { name: /tester/ })).toHaveAttribute("href", "/learner/profile");
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
  });

  it("opens the login page afresh once logged out", async () => {
    mockAuth = { user: { username: "tester" }, loading: false, logout: vi.fn() };
    renderSidebar();
    await userEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(mockAuth.logout).toHaveBeenCalled();
    expect(openFresh).toHaveBeenCalledWith("/learner/login");
  });

  it("orders the account block as username, settings, then logout", () => {
    mockAuth = { user: { username: "tester" }, loading: false, logout: vi.fn() };
    renderSidebar();

    const username = screen.getByRole("link", { name: /tester/ });
    const settings = screen.getByRole("button", { name: "Settings" });
    const logout = screen.getByRole("button", { name: "Logout" });

    // Document order: username → settings → logout.
    expect(username.compareDocumentPosition(settings) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(settings.compareDocumentPosition(logout) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("toggles the support panel from Help, for signed-in learners only", async () => {
    const user = userEvent.setup();
    const { unmount } = renderSidebar();
    expect(screen.queryByRole("button", { name: "Help" })).not.toBeInTheDocument();
    unmount();

    mockAuth = { user: { username: "tester" }, loading: false, logout: vi.fn() };
    renderSidebar();
    const help = screen.getByRole("button", { name: "Help" });
    expect(help).toHaveAttribute("aria-expanded", "false");
    await user.click(help);
    expect(help).toHaveAttribute("aria-expanded", "true");
    await user.click(help);
    expect(help).toHaveAttribute("aria-expanded", "false");
  });

  it("places the collapse toggle above the primary nav", () => {
    const { container } = renderSidebar();
    const collapse = screen.getByRole("button", { name: "Collapse menu" });
    const nav = container.querySelector("nav") as HTMLElement;
    expect(collapse.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("opens the settings modal from the Settings button", async () => {
    const user = userEvent.setup();
    renderSidebar();
    // Closed modals are hidden, so the dialog is not in the accessibility tree yet.
    expect(screen.queryByRole("dialog", { name: "Settings" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeInTheDocument();
  });

  it("toggles the desktop rail between full and icon-only and remembers the choice", async () => {
    const user = userEvent.setup();
    const { container } = renderSidebar();
    const aside = container.querySelector("aside") as HTMLElement;
    expect(aside.className).toContain("md:w-64");

    await user.click(screen.getByRole("button", { name: "Collapse menu" }));

    expect(aside.className).toContain("md:w-16");
    expect(screen.getByRole("button", { name: "Expand menu" })).toBeInTheDocument();
    expect(localStorage.getItem("learnerNavCollapsed")).toBe("1");
  });

  it("restores the collapsed rail from storage on mount", () => {
    localStorage.setItem("learnerNavCollapsed", "1");
    const { container } = renderSidebar();
    const aside = container.querySelector("aside") as HTMLElement;
    expect(aside.className).toContain("md:w-16");
    expect(screen.getByRole("button", { name: "Expand menu" })).toBeInTheDocument();
  });

  it("opens the drawer backdrop from the hamburger and closes it from the backdrop", async () => {
    const user = userEvent.setup();
    const { container } = renderSidebar();
    expect(container.querySelector(".learner-drawer-backdrop")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const backdrop = container.querySelector(".learner-drawer-backdrop");
    expect(backdrop).not.toBeNull();

    await user.click(backdrop as Element);
    expect(container.querySelector(".learner-drawer-backdrop")).toBeNull();
  });

  // The leave-session guard: while a home activity is running, a nav click is held and
  // confirmed first (so a stray click can't abandon the session and bounce back to the
  // dashboard), then navigates straight to the target.
  it("confirms before leaving mid-activity, then navigates to the target once", async () => {
    const user = userEvent.setup();
    session.active = true;
    renderSidebar();

    await user.click(screen.getByRole("link", { name: "Library" }));

    expect(screen.getByRole("alertdialog", { name: "Session in progress" })).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Leave anyway" }));

    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/learner/hsk");
  });

  it("stays put and dismisses the confirm on Stay", async () => {
    const user = userEvent.setup();
    session.active = true;
    renderSidebar();

    await user.click(screen.getByRole("link", { name: "Library" }));
    await user.click(screen.getByRole("button", { name: "Stay here" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("leaves navigation unguarded when no activity is running", async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(screen.getByRole("link", { name: "Library" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
