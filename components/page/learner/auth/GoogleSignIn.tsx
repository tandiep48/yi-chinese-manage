"use client";

// components/page/learner/auth/GoogleSignIn.tsx
// Google's own sign-in button, under the sign-in and sign-up forms. Signing in with a
// new Google account creates the learner account. Renders nothing until the API says a
// Google client id is set up.

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useT } from "@/components/i18n/I18nProvider";
import { fetchAuthConfig } from "@/lib/api/auth";

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const MAX_WIDTH = 400; // the widest button Google draws

export function GoogleSignIn() {
  const { t, lang } = useT();
  const { loginWithGoogle } = useAuth();
  const router = useRouter();
  const holder = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchAuthConfig()
      .then((config) => {
        if (!cancelled) setClientId(config.google_client_id);
      })
      .catch(() => {
        /* the password form still works */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(
    async ({ credential }: { credential: string }) => {
      setError("");
      try {
        await loginWithGoogle(credential);
        router.push("/learner");
      } catch (err) {
        setError(err instanceof Error ? err.message : t("auth.google_failed"));
      }
    },
    [loginWithGoogle, router, t],
  );

  useEffect(() => {
    const google = window.google?.accounts.id;
    const parent = holder.current;
    if (!ready || !clientId || !google || !parent) return;
    google.initialize({ client_id: clientId, callback: signIn });
    parent.replaceChildren(); // redrawn when the language changes
    google.renderButton(parent, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      width: Math.min(parent.clientWidth, MAX_WIDTH),
      locale: lang,
    });
  }, [ready, clientId, signIn, lang]);

  if (!clientId) return null;

  return (
    <div className="mt-5">
      <Script src={SCRIPT_SRC} onReady={() => setReady(true)} />
      <p className="mb-4 flex items-center gap-3 text-sm text-[var(--learner-text-muted)] before:h-px before:flex-1 before:bg-black/10 after:h-px after:flex-1 after:bg-black/10">
        {t("auth.or")}
      </p>
      <div ref={holder} className="flex min-h-10 justify-center" />
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
