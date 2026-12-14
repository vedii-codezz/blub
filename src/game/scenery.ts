/** Where the small scenery goes. Pure: the same seed gives the same places. */
import { around, type Scatter } from "./config";

export interface Spot {
  x: number;
  z: number;
  /** Three repeatable numbers, 0 to 1, for size, turn, height and the like. */
  a: number;
  b: number;
  c: number;
}

/** A repeatable stand-in for Math.random. */
export const seeded = (seed: number) => () =>
  (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Spread evenly round an arc of degrees from the camera, with some jitter. */
export function scatter(
  { count, ring: [near, far], seed }: Scatter,
  [from, to]: readonly [number, number],
): Spot[] {
  const rand = seeded(seed * 7919);
  return Array.from({ length: count }, (_, i) => {
    const degrees = from + ((i + rand()) / count) * (to - from);
    const spot = around(degrees, near + rand() * (far - near));
    return { ...spot, a: rand(), b: rand(), c: rand() };
  });
}
