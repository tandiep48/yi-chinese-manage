// tests/components/auth/GoogleSignIn.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useEffect } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";

import { GoogleSignIn } from "@/components/page/learner/auth/GoogleSignIn";
import { fetchAuthConfig } from "@/lib/api/auth";

const push = vi.fn();
const router = { push };
const loginWithGoogle = vi.fn();
const t = (key: string) => key;

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/script", () => ({
  default: function FakeScript({ onReady }: { onReady: () => void }) {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => onReady(), []);
    return null;
  },
}));
vi.mock("@/lib/api/auth");
vi.mock("@/components/auth/AuthProvider", () => ({ useAuth: () => ({ loginWithGoogle }) }));
vi.mock("@/components/i18n/I18nProvider", () => ({ useT: () => ({ t, lang: "vi" }) }));

const initialize = vi.fn();
const renderButton = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  window.google = { accounts: { id: { initialize, renderButton } } };
});

async function chooseAccount() {
  await waitFor(() => expect(initialize).toHaveBeenCalled());
  const { callback } = initialize.mock.calls[0][0];
  await act(() => callback({ credential: "token" }));
}

describe("GoogleSignIn", () => {
  it("renders nothing while Google is not set up", async () => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ google_client_id: null });
    const { container } = render(<GoogleSignIn />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("draws the button in the current language and signs in", async () => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ google_client_id: "client-1" });
    render(<GoogleSignIn />);
    await chooseAccount();
    expect(initialize.mock.calls[0][0].client_id).toBe("client-1");
    expect(renderButton.mock.calls[0][1]).toMatchObject({ locale: "vi" });
    expect(loginWithGoogle).toHaveBeenCalledWith("token");
    expect(push).toHaveBeenCalledWith("/learner");
  });

  it("shows why the server refused", async () => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ google_client_id: "client-1" });
    loginWithGoogle.mockRejectedValueOnce(new Error("account exists"));
    render(<GoogleSignIn />);
    await chooseAccount();
    expect(screen.getByRole("alert")).toHaveTextContent("account exists");
    expect(push).not.toHaveBeenCalled();
  });
});
