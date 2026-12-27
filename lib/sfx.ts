// lib/sfx.ts
// Short interface sounds for the learner app (public/sfx). Playback is best-effort:
// a blocked or missing sound never interrupts the lesson. Learners can switch the
// sounds off in the settings modal; the choice is kept per browser.

const FILES = {
  correct: "answer_correct",
  wrong: "answer_wrong",
  congratulation: "congratulation",
  nextMilestone: "next_milestone",
  nextPart: "next_part",
  nextLesson: "next_lesson",
} as const;

export type Sfx = keyof typeof FILES;

const ENABLED_KEY = "learnerSfx";
// Quiet enough that a word's pronunciation starting right after stays clear.
const VOLUME = 0.5;

const players = new Map<Sfx, HTMLAudioElement>();

export function isSfxEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setSfxEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(ENABLED_KEY, enabled ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
}

export function playSfx(name: Sfx): void {
  if (!isSfxEnabled()) return;
  try {
    let player = players.get(name);
    if (!player) {
      player = new Audio(`/sfx/${FILES[name]}.mp3`);
      player.volume = VOLUME;
      players.set(name, player);
    }
    player.currentTime = 0;
    player.play()?.catch(() => {});
  } catch {
    /* ignore playback errors */
  }
}
