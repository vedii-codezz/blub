/** Which toy is out, and the sleep scene. Pure: time and random are passed in. */
import { TOYS } from "./config";

export type ToyKind = keyof typeof TOYS.kinds;
export type HatStyle = (typeof TOYS.hats)[number];

export interface Toy {
  kind: ToyKind;
  /** Only used by the hat. */
  hat: HatStyle;
  since: number;
  until: number;
}

export interface Toys {
  toy: Toy | null;
  last: ToyKind | null;
  readyAt: Partial<Record<ToyKind, number>>;
  nextAt: number;
}

const between = ([min, max]: readonly number[], rand: () => number) =>
  min + rand() * (max - min);

export const createToys = (now: number, rand: () => number): Toys => ({
  toy: null,
  last: null,
  readyAt: {},
  nextAt: now + between(TOYS.gapMs, rand),
});

/** Weighted choice among the ready ones, never the last one again. */
export function pickToy(
  { last, readyAt }: Pick<Toys, "last" | "readyAt">,
  now: number,
  rand: () => number,
  reduced: boolean,
): ToyKind | null {
  const all = reduced ? TOYS.still : Object.keys(TOYS.kinds);
  const ready = (all as ToyKind[]).filter(
    (kind) => kind !== last && now >= (readyAt[kind] ?? 0),
  );
  let left =
    rand() * ready.reduce((sum, kind) => sum + TOYS.kinds[kind].weight, 0);
  return (
    ready.find((kind) => (left -= TOYS.kinds[kind].weight) < 0) ??
    ready.at(-1) ??
    null
  );
}

export function stepToys(
  state: Toys,
  now: number,
  rand: () => number,
  { blocked, reduced }: { blocked: boolean; reduced: boolean },
): Toys {
  const { toy, nextAt } = state;
  if (toy) {
    if (!blocked && now < toy.until) return state;
    return {
      toy: null,
      last: toy.kind,
      readyAt: {
        ...state.readyAt,
        [toy.kind]: now + TOYS.kinds[toy.kind].cooldownMs,
      },
      nextAt: now + between(TOYS.gapMs, rand),
    };
  }
  if (blocked) {
    const wait = now + TOYS.graceMs;
    return nextAt >= wait ? state : { ...state, nextAt: wait };
  }
  if (now < nextAt) return state;
  const kind = pickToy(state, now, rand, reduced);
  if (!kind) return { ...state, nextAt: now + TOYS.graceMs };
  const hat = TOYS.hats[Math.floor(rand() * TOYS.hats.length)];
  const until = now + between(TOYS.kinds[kind].ms, rand);
  return { ...state, toy: { kind, hat, since: now, until } };
}

/**
 * How much of the pillow and blanket shows, and how far the blanket has slid
 * off, 0 to 1. `since` is when Blub last fell asleep or woke.
 */
export function sleepScene(
  sleeping: boolean,
  since: number,
  now: number,
  reduced: boolean,
) {
  const ms = sleeping ? TOYS.sleep.inMs : TOYS.sleep.outMs;
  const k = reduced ? 1 : Math.max(0, Math.min((now - since) / ms, 1));
  return sleeping
    ? { pillow: k, blanket: k, slide: 0 }
    : { pillow: 1 - k, blanket: k < 1 ? 1 : 0, slide: k };
}
