// tests/components/layout/LearnerSessionContext.test.tsx
// While a learning session runs, every way out asks first with the "Quit Session?" popup.
/* eslint-disable @next/next/no-html-link-for-pages -- plain links, to read whether a click was held */

import { useEffect } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { LearnerSessionProvider, useLearnerSession } from "@/components/layout/LearnerSessionContext";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const action = vi.fn();
function Page({ running }: { running: boolean }) {
  const { setActive, guard } = useLearnerSession();
  useEffect(() => setActive(running), [running, setActive]);
  return (
    <>
      <a href="/learner/hsk?x=1"><span>Library</span></a>
      <a href="/learner/hsk" target="_blank">New tab</a>
      <a href="https://example.com/">Elsewhere</a>
      <button onClick={() => guard(action)}>Part 2</button>
    </>
  );
}

const renderPage = (running: boolean) =>
  render(
    <I18nProvider>
      <LearnerSessionProvider>
        <Page running={running} />
      </LearnerSessionProvider>
    </I18nProvider>
  );

// Clicks and tells whether the guard held the click back.
function held(name: string, init = {}): boolean {
  const el = screen.getByText(name);
  const event = createEvent.click(el, init);
  fireEvent(el, event);
  return event.defaultPrevented;
}
const popup = () => screen.queryByRole("alertdialog", { name: "Quit Session?" });

describe("LearnerSessionProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("ui_language", "en");
  });

  it("holds a link until the learner agrees to quit", () => {
    renderPage(true);
    expect(held("Library")).toBe(true);
    expect(popup()).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Yes, Quit" }));
    expect(push).toHaveBeenCalledExactlyOnceWith("/learner/hsk?x=1");
    expect(popup()).not.toBeInTheDocument();
  });

  it("stays on Cancel", () => {
    renderPage(true);
    held("Library");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(popup()).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("holds a guarded action the same way", () => {
    renderPage(true);
    fireEvent.click(screen.getByText("Part 2"));
    expect(action).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, Quit" }));
    expect(action).toHaveBeenCalledOnce();
  });

  it("leaves clicks that keep this page open alone", () => {
    renderPage(true);
    expect(held("Library", { ctrlKey: true })).toBe(false);
    expect(held("New tab")).toBe(false);
    expect(popup()).not.toBeInTheDocument();
  });

  it("asks nothing when no session is running", () => {
    renderPage(false);
    expect(held("Library")).toBe(false);
    fireEvent.click(screen.getByText("Part 2"));
    expect(action).toHaveBeenCalledOnce();
    expect(popup()).not.toBeInTheDocument();
  });
});
