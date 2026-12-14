/** Chooses Blub's tricks. Pure: time and random are passed in. */
import { COMPANION } from "../game/config";

export type Trick = keyof typeof COMPANION.tricks;
export type Silliness = keyof typeof COMPANION.silliness;
/** When each trick may be picked again. */
export type ReadyAt = Partial<Record<Trick, number>>;
/** The tricks with toys, which "Props" turns off. */
export const PROP_TRICKS: readonly string[] = ["hat", "read", "ball", "cocoa"];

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
  {
    motion,
    canChase,
    props = true,
  }: { motion: boolean; canChase: boolean; props?: boolean },
) {
  const open = Object.entries(COMPANION.tricks)
    .map(([name, trick]) => ({ name: name as Trick, ...trick }))
    .filter(
      (t) =>
        (readyAt[t.name] ?? 0) <= now &&
        (motion || "gentle" in t) &&
        (canChase || t.name !== "chase") &&
        (props || !PROP_TRICKS.includes(t.name)),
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

/** The cursor's recent movement: where the current measurement began. */
export interface Track {
  from: readonly [number, number];
  since: number;
  movedAt: number;
  speed: number;
}

/** Feeds one mouse position in. Speed is px per ms. */
export function track(
  last: Track | null,
  at: readonly [number, number],
  now: number,
): Track {
  const { sampleMs, pauseMs } = COMPANION.point;
  if (!last || now - last.movedAt > pauseMs)
    return { from: at, since: now, movedAt: now, speed: 0 };
  const ms = now - last.since;
  if (ms < sampleMs) return { ...last, movedAt: now };
  const distance = Math.hypot(at[0] - last.from[0], at[1] - last.from[1]);
  return { from: at, since: now, movedAt: now, speed: distance / ms };
}
