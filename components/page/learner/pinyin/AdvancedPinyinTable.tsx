"use client";

// components/page/learner/pinyin/AdvancedPinyinTable.tsx
// The advanced pinyin chart: the full initial×final matrix, whose initials and finals
// stay in view while it scrolls. Click any syllable to open a popover of its four tones;
// click a tone to hear it.

import { useCallback, useEffect, useState } from "react";
import { ADVANCED_PINYIN, getTones, playTone } from "@/lib/lessons/pinyin";

const ROWS = ADVANCED_PINYIN.tables.flat();

// The popover's size in pinyin-guide.css: four 40px tones plus its padding and border.
const POPOVER = { width: 88, height: 170 };

interface PopoverState {
  syllable: string;
  top: number;
  left: number;
}

export function AdvancedPinyinTable() {
  const [popover, setPopover] = useState<PopoverState | null>(null);

  const close = useCallback(() => setPopover(null), []);

  const openFor = useCallback(
    (syllable: string, el: HTMLElement) => {
      setPopover((prev) => {
        if (prev?.syllable === syllable) return null; // toggle off
        const rect = el.getBoundingClientRect();
        // Opens upward near the bottom of the screen, and never past its right edge.
        const fitsBelow = rect.bottom + POPOVER.height <= window.innerHeight;
        return {
          syllable,
          top: fitsBelow ? rect.bottom : Math.max(0, rect.top - POPOVER.height),
          left: Math.max(0, Math.min(rect.left, window.innerWidth - POPOVER.width)),
        };
      });
    },
    []
  );

  // Close when clicking anywhere outside the popover or a trigger, on Escape, or when
  // the chart scrolls away from under it.
  useEffect(() => {
    if (!popover) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".pinyin-popover") && !target.closest(".btn-pinyin")) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    document.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("scroll", close, true);
    };
  }, [popover, close]);

  return (
    <div>
      <div className="pinyin-chart" data-overflow-ok>
        <table>
          <thead>
            <tr>
              <th aria-hidden />
              {/* The finals standing alone, with no initial. */}
              <th aria-hidden />
              {ADVANCED_PINYIN.initials.map((initial) => (
                <th scope="col" key={initial}>
                  {initial}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.final}>
                <th scope="row">{row.final}</th>
                {row.cells.map((syllable, i) => (
                  <td key={i}>
                    {syllable && (
                      <button
                        type="button"
                        className="btn-pinyin"
                        aria-expanded={popover?.syllable === syllable}
                        onClick={(e) => openFor(syllable, e.currentTarget)}
                      >
                        {syllable}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {popover && (
        <div
          className="pinyin-popover"
          style={{ top: popover.top, left: popover.left }}
        >
          {getTones(popover.syllable).map((tone) => (
            <button
              type="button"
              key={tone}
              className="tone-button"
              onClick={() => {
                playTone(tone);
                close();
              }}
            >
              {tone}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
