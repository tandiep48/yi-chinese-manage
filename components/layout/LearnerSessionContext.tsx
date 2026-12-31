"use client";

// components/layout/LearnerSessionContext.tsx
// "A learning session is running right now", and the guard that asks before anything
// ends it. The host of a session (LessonFlow, HomeShell) sets the flag. While it is on,
// every in-app link asks first; a control that leaves without being a link wraps its
// action in `guard`.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { QuitSessionDialog } from "./QuitSessionDialog";

interface LearnerSessionValue {
  active: boolean;
  setActive: (active: boolean) => void;
  // Runs the action at once, or after the learner agrees to quit the running session.
  guard: (action: () => void) => void;
}

const LearnerSessionContext = createContext<LearnerSessionValue>({
  active: false,
  setActive: () => {},
  guard: (action) => action(),
});

// The in-app address a click is about to open in this tab, or null.
function clickedHref(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    return null;
  }
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
  const url = new URL(link.href);
  const { origin, pathname, search } = window.location;
  if (url.origin !== origin || (url.pathname === pathname && url.search === search)) return null;
  return url.pathname + url.search + url.hash;
}

export function LearnerSessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const guard = useCallback(
    (action: () => void) => {
      if (active) setPending(() => action);
      else action();
    },
    [active]
  );

  // Capture phase, so it runs before next/link, which leaves a prevented click alone.
  useEffect(() => {
    if (!active) return;
    const onClick = (e: MouseEvent) => {
      const href = clickedHref(e);
      if (!href) return;
      e.preventDefault();
      setPending(() => () => router.push(href));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [active, router]);

  const value = useMemo(() => ({ active, setActive, guard }), [active, guard]);
  return (
    <LearnerSessionContext.Provider value={value}>
      {children}
      {pending && (
        <QuitSessionDialog
          onCancel={() => setPending(null)}
          onQuit={() => {
            setPending(null);
            pending();
          }}
        />
      )}
    </LearnerSessionContext.Provider>
  );
}

export function useLearnerSession(): LearnerSessionValue {
  return useContext(LearnerSessionContext);
}
