"use client";

// components/page/learner/lesson/WordPopup.tsx
// The word popup shown when a learner clicks a Lesson Summary word. Ported from
// the #word-popup markup + showWordPopup()/updateSaveWordBtn() in Learning/web_app's
// reading.html / reading.js: hanzi, pinyin, the meaning in the UI language (or a
// "not found" state), a play-audio button (only when the word has audio, matching the legacy
// page), a stroke-order toggle, and — for book lessons — an Add/added save toggle.
// A word with several senses lists each one, and the learner saves the senses they mean.

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faVolumeHigh, faPenNib, faPlus, faCheck } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { vocabAudioUrl } from "@/lib/audio";
import { pickMeaning } from "@/lib/lessons/meaning";
import { StrokeOrder } from "./StrokeOrder";
import type { VocabLookup } from "@/lib/types/vocab";
import "./word-popup.css";

export function WordPopup({
  word,
  entry,
  saveEnabled,
  savedIds,
  onToggleSense,
  onClose,
}: {
  word: string;
  entry: VocabLookup | null;
  saveEnabled: boolean;
  // Saved sense ids (vocabulary.id) of the lesson's list.
  savedIds: ReadonlySet<number>;
  onToggleSense: (wordId: number) => void;
  onClose: () => void;
}) {
  const { t, lang } = useT();
  const [strokeOpen, setStrokeOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const notFound = entry === null;
  const senses = entry?.senses ?? [];
  const severalSenses = senses.length > 1;
  const canSave = saveEnabled && senses.length > 0;

  // Close on Escape; stop any popup audio when the popup unmounts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [onClose]);

  const playAudio = () => {
    if (!entry?.audio_key) return;
    audioRef.current?.pause();
    const audio = new Audio(vocabAudioUrl(entry.audio_key));
    audioRef.current = audio;
    audio.play().catch(() => {
      /* ignore playback errors, matching the legacy page */
    });
  };

  const saveLabel = (saved: boolean) => (saved ? t("widgets.added") : t("widgets.add_to_list"));

  return (
    <div className="word-popup-overlay open" onClick={onClose}>
      <div className="word-popup" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="word-popup-close" onClick={onClose} aria-label={t("widgets.close")}>
          <FontAwesomeIcon icon={faXmark} />
        </button>

        <div className="word-popup-hanzi" lang="zh-CN">
          {word}
        </div>

        {notFound ? (
          <div className="word-popup-meaning">
            <span className="word-popup-not-found">{t("reading.word_not_found")}</span>
          </div>
        ) : severalSenses ? (
          <>
            {canSave ? <p className="word-popup-sense-hint">{t("widgets.pick_sense")}</p> : null}
            <ul className="word-popup-senses">
              {senses.map((sense) => {
                const saved = savedIds.has(sense.word_id);
                return (
                  <li key={sense.word_id} className={`word-popup-sense${saved ? " saved" : ""}`}>
                    <div className="word-popup-sense-text">
                      <span className="word-popup-pinyin">{sense.pinyin}</span>
                      <span className="word-popup-meaning">{pickMeaning(sense, lang)}</span>
                    </div>
                    {canSave ? (
                      <button
                        type="button"
                        className={`word-popup-sense-btn${saved ? " active" : ""}`}
                        aria-pressed={saved}
                        aria-label={`${saveLabel(saved)}: ${sense.pinyin} ${pickMeaning(sense, lang)}`}
                        title={saveLabel(saved)}
                        onClick={() => onToggleSense(sense.word_id)}
                      >
                        <FontAwesomeIcon icon={saved ? faCheck : faPlus} />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            <div className="word-popup-pinyin">{entry.pinyin}</div>
            <div className="word-popup-meaning">{pickMeaning(entry, lang)}</div>
          </>
        )}

        <div className="word-popup-actions">
          {entry?.audio_key ? (
            <button type="button" className="word-popup-btn" onClick={playAudio}>
              <FontAwesomeIcon icon={faVolumeHigh} /> <span>{t("widgets.listen")}</span>
            </button>
          ) : null}
          <button
            type="button"
            className={`word-popup-btn${strokeOpen ? " active" : ""}`}
            onClick={() => setStrokeOpen((v) => !v)}
          >
            <FontAwesomeIcon icon={faPenNib} /> <span>{t("widgets.stroke")}</span>
          </button>
          {canSave && !severalSenses ? (
            <button
              type="button"
              className={`word-popup-btn${savedIds.has(senses[0].word_id) ? " active" : ""}`}
              onClick={() => onToggleSense(senses[0].word_id)}
            >
              <FontAwesomeIcon icon={savedIds.has(senses[0].word_id) ? faCheck : faPlus} />{" "}
              <span>{saveLabel(savedIds.has(senses[0].word_id))}</span>
            </button>
          ) : null}
        </div>

        {strokeOpen ? <StrokeOrder word={word} /> : null}
      </div>
    </div>
  );
}
