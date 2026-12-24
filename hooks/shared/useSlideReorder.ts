"use client";

// hooks/shared/useSlideReorder.ts
// Animates elements of a list into their new places when the list is reordered
// (FLIP: First, Last, Invert, Play). Register each element with `register(key)`;
// call `capture()` just before changing the order (in the event handler, never in
// render). After the reorder commits, each element that moved starts at its old
// place and slides to its new one. Learners who ask for reduced motion get the
// reorder without the slide.

import { useCallback, useLayoutEffect, useRef } from "react";

export const SLIDE_MS = 320;

export function useSlideReorder(order: readonly string[]) {
  const elements = useRef(new Map<string, HTMLElement>());
  const before = useRef<Map<string, DOMRect> | null>(null);

  const register = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) elements.current.set(key, el);
      else elements.current.delete(key);
    },
    []
  );

  const capture = useCallback(() => {
    const rects = new Map<string, DOMRect>();
    elements.current.forEach((el, key) => rects.set(key, el.getBoundingClientRect()));
    before.current = rects;
  }, []);

  useLayoutEffect(() => {
    const first = before.current;
    before.current = null;
    if (!first) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    elements.current.forEach((el, key) => {
      const was = first.get(key);
      if (!was) return;
      const now = el.getBoundingClientRect();
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (!dx && !dy) return;
      el.animate?.(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: SLIDE_MS, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
      );
    });
  }, [order]);

  return { register, capture };
}
