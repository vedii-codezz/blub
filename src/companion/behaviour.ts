/** Chooses Blub's tricks. Pure: time and random are passed in. */
import { COMPANION } from "../game/config";

export type Trick = keyof typeof COMPANION.tricks;
export type Silliness = keyof typeof COMPANION.silliness;
/** When each trick may be picked again. */
export type ReadyAt = Partial<Record<Trick, number>>;

export const between = ([from, to]: readonly number[], rand: () => number) =>
  from + rand() * (to - from);

/** The pause before the next trick. Sillier means shorter. */
export const trickGap = (level: Silliness, rand: () => number) =>
  between(COMPANION.trickGapMs, rand) * COMPANION.silliness[level];

/** Picks one by weight; undefined for an empty list. */
export function weighted<T extends { weight: number }>(
  items: readonly T[],
  rand: () => number,
): T | undefined {
  let pick = rand() * items.reduce((sum, i) => sum + i.weight, 0);
  return items.find((i) => (pick -= i.weight) < 0) ?? items.at(-1);
}

export function pickTrick(
  readyAt: ReadyAt,
  now: number,
  rand: () => number,
  { motion, hasCursor }: { motion: boolean; hasCursor: boolean },
) {
  const open = Object.entries(COMPANION.tricks)
    .map(([name, trick]) => ({ name: name as Trick, ...trick }))
    .filter(
      (t) =>
        (readyAt[t.name] ?? 0) <= now &&
        (motion || "gentle" in t) &&
        (hasCursor || t.name !== "chase"),
    );
  const chosen = weighted(open, rand);
  if (!chosen) return null;
  const ms = between(chosen.ms, rand);
  return {
    name: chosen.name,
    ms,
    readyAt: { ...readyAt, [chosen.name]: now + ms + chosen.cooldownMs },
  };
}

export interface Shake {
  t: number;
  /** Sideways speed, px per ms. */
  speed: number;
}

/** True when recent drag movements swung hard from side to side. */
export function shaken(samples: readonly Shake[], now: number) {
  const { turns, speed, windowMs } = COMPANION.shake;
  let last = 0;
  let count = 0;
  for (const s of samples) {
    if (now - s.t > windowMs || Math.abs(s.speed) < speed) continue;
    const dir = Math.sign(s.speed);
    if (last && dir !== last) count++;
    last = dir;
  }
  return count >= turns;
}
