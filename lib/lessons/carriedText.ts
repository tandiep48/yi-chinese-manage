// lib/lessons/carriedText.ts
// A phone keyboard (IME) can deliver the word it was composing a second time, into the
// field the cursor has just jumped to, so the next answer starts with the previous one.
// This drops that text from what the new field reports.

export interface CarriedText {
  // The answer that was just solved.
  text: string;
  // When the cursor jumped.
  at: number;
}

// Text arriving this soon after the jump cannot have been typed by hand.
export const CARRY_WINDOW_MS = 400;

export function dropCarriedText(value: string, carried: CarriedText, target: string, at: number): string {
  if (!carried.text || !value.startsWith(carried.text)) return value;
  // Later on it may be the learner's own typing, when the target starts the same way
  // (中国 -> 中国人).
  const byHand = at - carried.at > CARRY_WINDOW_MS && target.startsWith(carried.text);
  return byHand ? value : value.slice(carried.text.length);
}
