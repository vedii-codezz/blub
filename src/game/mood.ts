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

/** First match wins: the priority table in docs/SPEC.md. */
export function getMood({ needs, sleeping }: PetState): Mood {
  const { hunger, fun, cleanliness, energy } = needs;
  const lowest = Math.min(hunger, fun, cleanliness, energy);
  if (sleeping) return "sleeping";
  if (lowest < SAD_BELOW) return "sad";
  if (hunger < LOW_BELOW) return "hungry";
  if (cleanliness < LOW_BELOW) return "dirty";
  if (fun < LOW_BELOW) return "bored";
  if (energy < LOW_BELOW) return "sleepy";
  return lowest >= HAPPY_AT ? "happy" : "content";
}
