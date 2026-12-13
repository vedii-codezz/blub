import { HAPPY_AT, LOW_BELOW, SAD_BELOW } from "./config";
import type { PetState } from "./pet";

export type Mood =
  | "happy"
  | "content"
  | "hungry"
  | "bored"
  | "dirty"
  | "sleepy"
  | "sad"
  | "sleeping";

export const isLow = (need: number) => need < LOW_BELOW;

/** First match wins: the priority table in docs/SPEC.md. */
export function getMood({ needs, sleeping }: PetState): Mood {
  const { hunger, fun, cleanliness, energy } = needs;
  const lowest = Math.min(hunger, fun, cleanliness, energy);
  if (sleeping) return "sleeping";
  if (lowest < SAD_BELOW) return "sad";
  if (isLow(hunger)) return "hungry";
  if (isLow(cleanliness)) return "dirty";
  if (isLow(fun)) return "bored";
  if (isLow(energy)) return "sleepy";
  return lowest >= HAPPY_AT ? "happy" : "content";
}
