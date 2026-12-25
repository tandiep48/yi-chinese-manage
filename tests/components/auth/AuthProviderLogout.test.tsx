// Logging out drops what the account left in the browser and tells the other tabs.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "@/components/auth/AuthProvider";

const fetchMock = vi.fn();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function Probe() {
  const { user, logout } = useAuth();
  return <button onClick={() => void logout()}>{user ? user.username : "nobody"}</button>;
}

let logoutStatus = 200;
beforeEach(() => {
  logoutStatus = 200;
  fetchMock.mockImplementation((url: string) =>
    Promise.resolve(
      url.endsWith("/logout")
        ? json(logoutStatus, { success: logoutStatus === 200, data: {}, error: "x" })
        : json(200, { success: true, data: { id: 1, username: "tester", role: "learner" } }),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("logout", () => {
  it.each([
    ["a live session", 200],
    ["a session that had already expired", 401],
  ])("clears %s", async (_, status) => {
    logoutStatus = status;
    sessionStorage.setItem("selectedVocabFlashcards", "[]");
    render(<AuthProvider><Probe /></AuthProvider>);
    await userEvent.click(await screen.findByRole("button", { name: "tester" }));

    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("nobody"));
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.getItem("signedOutAt")).toBeTruthy();
  });
});
