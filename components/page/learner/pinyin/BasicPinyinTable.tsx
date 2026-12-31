"use client";

// components/page/learner/pinyin/BasicPinyinTable.tsx
// The basic pinyin chart as three cards: initials, finals and toned vowels. Click a
// sound to hear it; hover to see a pronunciation hint.

import { useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import {
  BASIC_INITIAL_ROWS,
  BASIC_TONE_ROWS,
  BASIC_FINAL_ROWS,
  PRONUNCIATION_MAP,
  playPinyin,
} from "@/lib/lessons/pinyin";

// `key` names both the card's heading (pinyin.<key>) and its grid area.
const CARDS = [
  { key: "initials", rows: BASIC_INITIAL_ROWS },
  { key: "finals", rows: BASIC_FINAL_ROWS },
  { key: "tones", rows: BASIC_TONE_ROWS },
];

// Room the hint needs on the right of the pointer; past that it opens on the left.
const TIP_WIDTH = 300;

interface Tip {
  text: string;
  x: number;
  y: number;
}

export function BasicPinyinTable() {
  const { t } = useT();
  const [tip, setTip] = useState<Tip | null>(null);

  const showTip = (syllable: string, e: React.MouseEvent) =>
    setTip({
      text: PRONUNCIATION_MAP[syllable] ?? t("pinyin.pronunciation_for", { syllable }),
      x: e.clientX,
      y: e.clientY,
    });

  return (
    <div className="pinyin-basic">
      {CARDS.map(({ key, rows }) => (
        <section className={`pinyin-card is-${key}`} aria-labelledby={`pinyin-${key}`} key={key}>
          <h3 id={`pinyin-${key}`} className="pinyin-card-title">
            {t(`pinyin.${key}`)}
          </h3>
          <div className="pinyin-sounds">
            {rows.flat().map((sound, i) =>
              // A gap keeps related sounds in the same column.
              sound ? (
                <button
                  type="button"
                  key={i}
                  className="pinyin-sound"
                  onClick={() => playPinyin(sound)}
                  onMouseEnter={(e) => showTip(sound, e)}
                  onMouseMove={(e) => showTip(sound, e)}
                  onMouseLeave={() => setTip(null)}
                >
                  {sound}
                </button>
              ) : (
                <span key={i} aria-hidden />
              )
            )}
          </div>
        </section>
      ))}

      {tip && (
        <div
          className={`pinyin-tooltip${tip.x > window.innerWidth - TIP_WIDTH ? " is-left" : ""}`}
          style={{ left: tip.x, top: tip.y + 14 }}
        >
          {tip.text}
        </div>
      )}
    </div>
  );
}
