// lib/lessons/pinyin.ts
// Data + client helpers for the HSK 1 Lesson 1 pinyin guides (basic + advanced).
// Ported 1:1 from Learning/web_app/templates/lesson/{basic,advanced}_pinyin.html
// and static/lesson/pinyin.js. The advanced initial×final matrix is extracted
// into advanced_pinyin_data.json (401 syllables) so it renders from data.
import advancedData from "./advanced_pinyin_data.json";
import toneAudio from "./pinyin_tone_audio.json";
import { pinyinAudioUrl, vocabAudioUrl } from "@/lib/audio";

// ── Basic guide: the fixed 8-column grid (Initials | Finals, plus Tones) ──────
// Each sub-array is one row of four cells; null = an intentionally empty cell.
export const BASIC_INITIAL_ROWS: (string | null)[][] = [
  ["b", "p", "m", "f"],
  ["d", "t", "n", "l"],
  ["g", "k", "h", null],
  ["j", "q", "x", null],
  ["zh", "ch", "sh", "r"],
  ["z", "c", "s", null],
];

// Toned single vowels shown under the "Tones" header (left half, rows 8-13).
export const BASIC_TONE_ROWS: (string | null)[][] = [
  ["ā", "á", "ǎ", "à"],
  ["ō", "ó", "ǒ", "ò"],
  ["ē", "é", "ě", "è"],
  ["ī", "í", "ǐ", "ì"],
  ["ū", "ú", "ǔ", "ù"],
  ["ǖ", "ǘ", "ǚ", "ǜ"],
];

// Finals fill the right half for every one of the 13 rows.
export const BASIC_FINAL_ROWS: (string | null)[][] = [
  ["i", "u", "ü", "er"],
  ["a", "ia", "ua", null],
  ["o", "uo", null, null],
  ["e", "ie", "üe", null],
  ["ai", "uai", null, null],
  ["ei", "uei(ui)", null, null],
  ["ao", "iao", null, null],
  ["ou", "iou(iu)", null, null],
  ["an", "ian", "uan", "üan"],
  ["en", "in", "uen(un)", "ün"],
  ["ang", "iang", "uang", null],
  ["eng", "ing", "ueng", null],
  ["ong", "iong", null, null],
];

// English pronunciation hints for the initials (mirrors pinyin.js). Finals/tones
// fall back to the generic pinyin.pronunciation_for message.
export const PRONUNCIATION_MAP: Record<string, string> = {
  b: "Like 'p' in 'spit'",
  p: "Like 'p' in 'pit'",
  m: "Like 'm' in 'man'",
  f: "Like 'f' in 'fan'",
  d: "Like 't' in 'stop'",
  t: "Like 't' in 'top'",
  n: "Like 'n' in 'not'",
  l: "Like 'l' in 'lot'",
  g: "Like 'k' in 'skill'",
  k: "Like 'k' in 'kill'",
  h: "Like 'h' in 'hat'",
  j: "Like 'j' in 'jeep'",
  q: "Like 'ch' in 'cheat'",
  x: "Like 'sh' in 'sheet'",
  zh: "Like 'j' in 'jump'",
  ch: "Like 'ch' in 'church'",
  sh: "Like 'sh' in 'shoe'",
  r: "Like 'r' in 'run' but with tongue curled back",
  z: "Like 'ds' in 'pads'",
  c: "Like 'ts' in 'cats'",
  s: "Like 's' in 'sun'",
};

// ── Advanced guide: initial×final matrix (from advanced_pinyin_data.json) ──────
export interface AdvancedRow {
  final: string;
  // 22 entries: [bare-final, then one per initial in INITIALS order]. null = gap.
  cells: (string | null)[];
}

export interface AdvancedPinyinData {
  initials: string[];
  tables: AdvancedRow[][];
}

export const ADVANCED_PINYIN: AdvancedPinyinData = advancedData as AdvancedPinyinData;

// ── Tone helpers (ported from pinyin.js addTone/getTones) ─────────────────────
const TONE_MARKS: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"],
  o: ["ō", "ó", "ǒ", "ò"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

// Place the tone mark on the correct vowel, following the standard priority
// (a > o > e; the second vowel of iu/ui; then i/u/ü) — identical to pinyin.js.
export function addTone(syllable: string, toneIndex: number): string {
  let target = "";
  if (syllable.includes("a")) target = "a";
  else if (syllable.includes("o")) target = "o";
  else if (syllable.includes("e")) target = "e";
  else if (syllable.includes("iu")) target = "u";
  else if (syllable.includes("ui")) target = "i";
  else if (syllable.includes("i")) target = "i";
  else if (syllable.includes("u")) target = "u";
  else if (syllable.includes("ü")) target = "ü";

  if (target) {
    return syllable.replace(target, TONE_MARKS[target][toneIndex]);
  }
  return syllable;
}

// The four toned forms (1st → 4th tone) of a base syllable.
export function getTones(syllable: string): string[] {
  return [0, 1, 2, 3].map((i) => addTone(syllable, i));
}

// ── Audio playback (client only) ──────────────────────────────────────────────
let currentAudio: HTMLAudioElement | null = null;

// Speak a syllable with the browser's Chinese voice, for sounds with no recording.
function speakSyllable(text: string): void {
  if (!("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  window.speechSynthesis.speak(utterance);
}

function stopSound(): void {
  currentAudio?.pause();
  currentAudio = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

// Plays a recording, or speaks `fallback` when it can't be played.
function playClip(url: string, fallback: string): void {
  stopSound();
  const audio = new Audio(url);
  currentAudio = audio;
  audio.play().catch(() => {
    // A newer click interrupted this one: that is not a missing recording.
    if (currentAudio === audio) speakSyllable(fallback);
  });
}

// Basic chart: every initial, final and single toned vowel is in audio_pinyin.
export function playPinyin(syllable: string): void {
  const ttsText = syllable
    .replace(/[āáǎà]/g, "a")
    .replace(/[ōóǒò]/g, "o")
    .replace(/[ēéěè]/g, "e")
    .replace(/[īíǐì]/g, "i")
    .replace(/[ūúǔù]/g, "u")
    .replace(/[ǖǘǚǜü]/g, "v");
  playClip(pinyinAudioUrl(syllable), ttsText);
}

// The recording of a toned syllable, or null when there is none. audio_pinyin only holds
// toned vowels, so whole syllables use the recording of a one-character word that reads
// that way (pinyin_tone_audio.json: "bǎ" → 把; each one's pitch was checked against its
// tone, as some words were recorded with another of their readings).
export function toneAudioUrl(toned: string): string | null {
  // yi, wu and yu are the spellings of i, u and ü standing alone.
  const vowel = toned
    .replace(/^y([ūúǔù])$/, (_, u: string) => TONE_MARKS["ü"][TONE_MARKS.u.indexOf(u)])
    .replace(/^y([īíǐì])$/, "$1")
    .replace(/^w([ūúǔù])$/, "$1");
  if (vowel.length === 1) return pinyinAudioUrl(vowel);
  const key = (toneAudio as Record<string, string>)[toned];
  return key ? vocabAudioUrl(key) : null;
}

// Advanced chart: play the tone picked in the dropdown.
export function playTone(toned: string): void {
  const url = toneAudioUrl(toned);
  if (url) {
    playClip(url, toned);
    return;
  }
  stopSound();
  speakSyllable(toned);
}
