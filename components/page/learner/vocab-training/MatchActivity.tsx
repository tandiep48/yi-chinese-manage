"use client";

// components/page/learner/vocab-training/MatchActivity.tsx
// A listening- or reading-match group of the batch vocab trainer: two columns of the
// same words, the left column the scored anchor (audio for listening, the character
// for reading), the right column their meanings, shuffled. Ported from
// renderMatchActivity() in Learning/web_app/static/vocab/vocab_trainer_core.js. The
// first pairing attempt per left item is recorded once, on solve, with the mistake
// count; wrong pairs flash and reset, and the board must be fully matched to continue.
// A solved meaning turns green with its source card and slides into the slot under
// it, so a finished board reads as pairs. The solo board lays its pairs out side by
// side when it is narrow and as two rows when it is wide (.bt-match-pairs).
//
// Two modes, like the legacy core:
//   - solo (default): a fully-matched board auto-advances after a short pause; the
//     Continue button is a skip-the-wait shortcut that advances immediately.
//   - autoAdvance (Learn Together): the board advances on its own the moment every
//     pair is solved, a Skip button reveals whatever is left (scored wrong) before
//     Next, and `keyboardShortcuts` lets 1-5 pick the source cards.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowDown, faVolumeHigh, faStop } from "@fortawesome/free-solid-svg-icons";
import { useT } from "@/components/i18n/I18nProvider";
import { vocabAudioUrl } from "@/lib/audio";
import { now } from "@/lib/clock";
import { playSfx } from "@/lib/sfx";
import { pickMeaning } from "@/lib/lessons/meaning";
import {
  AUTO_ADVANCE_DELAY_MS,
  MATCH_CONFIG,
  placeUnderPartner,
  shuffle,
  type Activity,
  type TrainerWord,
} from "@/lib/lessons/vocabTrainer";
import { useTrainerActionSlot } from "@/components/page/learner/trainer/TrainerShell";
import { useSlideReorder } from "@/hooks/shared/useSlideReorder";
// Source (left) cards are picked with 1-5, by their position in the column. The legacy
// core badges only the left column, so the port does too.
const LEFT_KEYS = ["1", "2", "3", "4", "5"];
// A meaning longer than this drops to smaller type, so it does not stretch every card.
const LONG_MEANING_CHARS = 40;

export function MatchActivity({
  activity,
  onRecord,
  onAdvance,
  autoAdvance = false,
  keyboardShortcuts = false,
  boardLabels,
}: {
  activity: Activity;
  onRecord: (
    row: TrainerWord,
    type: string,
    answer: string,
    isCorrect: boolean,
    responseMs: number,
    wrongAttempts: number
  ) => void;
  onAdvance: () => void;
  // Learn Together plays without a Continue button; see the file header.
  autoAdvance?: boolean;
  keyboardShortcuts?: boolean;
  // Learn Together's Jade board: a caption over the source row, a divider pill between
  // the rows, and a "playing" tag on the audio card that is sounding. Solo omits them.
  boardLabels?: { source: string; divider: string; playing: string };
}) {
  const { t, lang } = useT();
  const slot = useTrainerActionSlot();
  const matchCfg = MATCH_CONFIG[activity.type as "listen" | "reading"];
  const words = activity.words;

  // The anchor (left) column always carries a 1-5 number badge + keyboard shortcut.
  // Listening needs it because the source cards are identical speaker icons; the
  // reading board ("type meaning") gets the same 1-5 picking in solo too — not only
  // in Learn Together, which forces it on via keyboardShortcuts.
  const showKeys =
    keyboardShortcuts || matchCfg.leftKind === "audio" || matchCfg.leftKind === "word";

  // The meaning row starts shuffled; each solved meaning then swaps into the slot
  // under its source card (placeUnderPartner). The board remounts per activity.
  const [rightOrder, setRightOrder] = useState<string[]>(() => shuffle(words).map((w) => w.word));
  const rightWords = rightOrder.map((word) => words.find((w) => w.word === word) ?? words[0]);
  const slide = useSlideReorder(rightOrder);
  const wordChars =
    matchCfg.leftKind === "word" ? Math.max(1, ...words.map((w) => [...w.word].length)) : 1;

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  // Which left (audio) card is currently playing, so its speaker shows a stop icon.
  const [playingWord, setPlayingWord] = useState<string | null>(null);
  const [solved, setSolved] = useState<Set<string>>(() => new Set());
  const [wrong, setWrong] = useState<Set<string>>(() => new Set());
  // Auto-advance mode: the board was skipped, so its answers are on screen and the
  // button has become Next.
  const [revealed, setRevealed] = useState(false);

  const startRef = useRef(now());
  const firstSelectedAt = useRef<Record<string, number>>({});
  const wrongAttempts = useRef<Record<string, number>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const total = words.length;
  const allSolved = solved.size === total;

  function playWordAudio(audioKey: string, word: string) {
    if (!audioKey) return;
    try {
      if (!audioRef.current) audioRef.current = new Audio();
      const a = audioRef.current;
      // Clear the playing marker when this clip ends or is interrupted, so the card
      // flips back from the stop icon to the speaker.
      a.onended = () => setPlayingWord(null);
      a.onerror = () => setPlayingWord(null);
      a.src = vocabAudioUrl(audioKey);
      a.currentTime = 0;
      setPlayingWord(word);
      void a.play().catch(() => setPlayingWord(null));
    } catch {
      setPlayingWord(null);
    }
  }

  function stopWordAudio() {
    const a = audioRef.current;
    if (a) {
      try {
        a.pause();
        a.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    setPlayingWord(null);
  }

  function evaluate(leftWord: string, rightWord: string) {
    const row = words.find((w) => w.word === leftWord) ?? words[0];
    playSfx(leftWord === rightWord ? "correct" : "wrong");
    if (leftWord === rightWord) {
      const startedAt = firstSelectedAt.current[leftWord] ?? startRef.current;
      onRecord(
        row,
        matchCfg.db,
        pickMeaning(row, lang),
        true,
        now() - startedAt,
        wrongAttempts.current[leftWord] || 0
      );
      setSolved((prev) => new Set(prev).add(leftWord));
      slide.capture();
      setRightOrder((prev) => placeUnderPartner(prev, words.map((w) => w.word), leftWord));
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      wrongAttempts.current[leftWord] = (wrongAttempts.current[leftWord] || 0) + 1;
      const flashKeys = new Set([`left:${leftWord}`, `right:${rightWord}`]);
      setWrong(flashKeys);
      setSelectedLeft(null);
      setSelectedRight(null);
      window.setTimeout(() => setWrong(new Set()), 700);
    }
  }

  function selectLeft(word: string) {
    if (solved.has(word)) return;
    if (matchCfg.leftKind === "audio") {
      const row = words.find((w) => w.word === word);
      if (row) {
        if (playingWord === word) stopWordAudio();
        else playWordAudio(row.audio_key, word);
      }
    }
    if (!firstSelectedAt.current[word]) firstSelectedAt.current[word] = now();
    if (selectedLeft === word) {
      setSelectedLeft(null);
      return;
    }
    setSelectedLeft(word);
    if (selectedRight) evaluate(word, selectedRight);
  }

  function selectRight(word: string) {
    if (solved.has(word)) return;
    if (selectedRight === word) {
      setSelectedRight(null);
      return;
    }
    setSelectedRight(word);
    if (selectedLeft) evaluate(selectedLeft, word);
  }

  // A fully-matched board moves on by itself after a short pause, in solo as well as
  // Learn Together — matching the typing activity, so no correct answer needs a manual
  // Continue click. The solo Continue button stays as a skip-the-wait shortcut. A
  // skipped board (auto-advance mode only) does not auto-advance: it waits for the
  // learner to read the revealed pairs and press Next.
  useEffect(() => {
    if (revealed || !allSolved) return;
    const id = window.setTimeout(onAdvance, AUTO_ADVANCE_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [revealed, allSolved, onAdvance]);

  // 1-5 pick a source card by its position, unless a text field has focus.
  useEffect(() => {
    if (!showKeys) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const idx = LEFT_KEYS.indexOf((e.key || "").toLowerCase());
      if (idx < 0) return;
      const row = words[idx];
      if (!row || solved.has(row.word)) return;
      e.preventDefault();
      selectLeft(row.word);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // Skip: reveal the correct pairing for every unsolved item (scored as incorrect).
  function revealUnsolved() {
    setRevealed(true);
    setSelectedLeft(null);
    setSelectedRight(null);
    words.forEach((row) => {
      if (solved.has(row.word)) return;
      const startedAt = firstSelectedAt.current[row.word] ?? startRef.current;
      onRecord(row, matchCfg.db, "", false, now() - startedAt, wrongAttempts.current[row.word] || 0);
    });
    setSolved(new Set(words.map((w) => w.word)));
    // Every answer slides under its source card, so the revealed board reads as pairs.
    slide.capture();
    setRightOrder(words.map((w) => w.word));
  }

  function itemClass(side: "left" | "right", word: string, extra = "") {
    const isSolved = solved.has(word);
    const isSelected = side === "left" ? selectedLeft === word : selectedRight === word;
    const isWrong = wrong.has(`${side}:${word}`);
    return [
      "bt-match-item",
      extra,
      isSolved ? "solved" : "",
      isSelected ? "selected" : "",
      isWrong ? "wrong" : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  const actionButton = autoAdvance ? (
    <button
      type="button"
      className="btn primary bt-primary-action"
      onClick={() => (revealed ? onAdvance() : revealUnsolved())}
    >
      {revealed ? t("lesson.next") : t("vocab_trainer.skip")}
    </button>
  ) : (
    <button
      type="button"
      className="btn primary bt-primary-action"
      disabled={!allSolved}
      onClick={onAdvance}
    >
      {t("lesson.continue")}
    </button>
  );

  return (
    <div className="batch-activity">
      <div className="bt-match">
        <div className="instruction">{t(`vocab_trainer.${matchCfg.instruction}`)}</div>
        <div
          className={`bt-match-board bt-match-board-rows${boardLabels ? "" : " bt-match-pairs"}`}
          // Slots are sized for the longest word, so no word breaks across lines.
          style={{ "--bt-word-chars": wordChars, "--bt-count": total } as CSSProperties}
        >
          {boardLabels && (
            <div className="bt-board-label">
              <span>{boardLabels.source}</span>
            </div>
          )}
          <div className="bt-match-col">
            {words.map((row, idx) => {
              const keyChar = showKeys ? LEFT_KEYS[idx] : null;
              return (
                <button
                  key={`left-${row.word}`}
                  // A row takes its new meaning's height, so the sources glide along.
                  ref={slide.register(`left:${row.word}`)}
                  type="button"
                  className={itemClass(
                    "left",
                    row.word,
                    [matchCfg.leftKind === "audio" ? "bt-match-audio" : "bt-match-word", keyChar ? "bt-has-key" : ""]
                      .filter(Boolean)
                      .join(" ")
                  )}
                  onClick={() => selectLeft(row.word)}
                  aria-label={matchCfg.leftKind === "audio" ? t("lesson.play_audio") : undefined}
                >
                  {matchCfg.leftKind === "audio" ? (
                    <FontAwesomeIcon icon={playingWord === row.word ? faStop : faVolumeHigh} aria-hidden />
                  ) : (
                    row.word
                  )}
                  {keyChar && <span className="bt-key-hint">{keyChar.toUpperCase()}</span>}
                  {boardLabels && playingWord === row.word && (
                    <span className="bt-playing">{boardLabels.playing}</span>
                  )}
                </button>
              );
            })}
          </div>
          {boardLabels && (
            <div className="bt-board-divider">
              <span>
                <FontAwesomeIcon icon={faArrowDown} aria-hidden /> {boardLabels.divider}
              </span>
            </div>
          )}
          <div className="bt-match-col">
            {rightWords.map((row) => {
              const meaning = pickMeaning(row, lang);
              const long = meaning.length > LONG_MEANING_CHARS;
              return (
                <button
                  key={`right-${row.word}`}
                  ref={slide.register(row.word)}
                  type="button"
                  className={itemClass("right", row.word, `bt-match-meaning${long ? " bt-long" : ""}`)}
                  onClick={() => selectRight(row.word)}
                >
                  {meaning}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {slot && createPortal(actionButton, slot)}
    </div>
  );
}
