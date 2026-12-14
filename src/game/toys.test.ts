import { describe, expect, it } from "vitest";
import { TOYS } from "./config";
import {
  createToys,
  pickToy,
  sleepScene,
  stepToys,
  type ToyKind,
  type Toys,
} from "./toys";

const kinds = Object.keys(TOYS.kinds) as ToyKind[];
const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;
const free = { blocked: false, reduced: false };
const ready: Toys = { toy: null, last: null, readyAt: {}, nextAt: 1000 };
const none = { last: null, readyAt: {} };

describe("picking a toy", () => {
  it("goes by weight", () => {
    const total = kinds.reduce((s, k) => s + TOYS.kinds[k].weight, 0);
    const first = TOYS.kinds[kinds[0]].weight / total;
    expect(pickToy(none, 0, () => 0, false)).toBe(kinds[0]);
    expect(pickToy(none, 0, () => first - 1e-9, false)).toBe(kinds[0]);
    expect(pickToy(none, 0, () => first + 1e-9, false)).toBe(kinds[1]);
    expect(pickToy(none, 0, () => 1 - 1e-9, false)).toBe(kinds.at(-1));
  });

  it("waits out a cooldown", () => {
    const cooling = { last: null, readyAt: { [kinds[0]]: 500 } };
    expect(pickToy(cooling, 499, () => 0, false)).toBe(kinds[1]);
    expect(pickToy(cooling, 500, () => 0, false)).toBe(kinds[0]);
  });

  it("never repeats the last one", () => {
    for (const last of kinds)
      for (const r of [0, 0.5, 0.999])
        expect(pickToy({ last, readyAt: {} }, 0, () => r, false)).not.toBe(
          last,
        );
  });

  it("offers only still things under reduced motion", () => {
    const rand = seeded(4);
    for (let i = 0; i < 100; i++)
      expect(TOYS.still).toContain(pickToy(none, 0, rand, true));
  });
});

describe("toys coming and going", () => {
  it("appears when due, stays its time, then leaves and cools down", () => {
    expect(stepToys(ready, 999, seeded(), free).toy).toBeNull();
    const out = stepToys(ready, 1000, seeded(), free);
    const { kind, until } = out.toy!;
    const [min, max] = TOYS.kinds[kind].ms;
    expect(until - 1000).toBeGreaterThanOrEqual(min);
    expect(until - 1000).toBeLessThanOrEqual(max);
    expect(stepToys(out, until - 1, seeded(), free)).toBe(out);
    const gone = stepToys(out, until, seeded(), free);
    expect(gone).toMatchObject({ toy: null, last: kind });
    expect(gone.readyAt[kind]).toBe(until + TOYS.kinds[kind].cooldownMs);
    expect(gone.nextAt).toBeGreaterThanOrEqual(until + TOYS.gapMs[0]);
  });

  it("spawns nothing while blocked, nor straight after", () => {
    const blocked = { ...free, blocked: true };
    let state = stepToys(ready, 5000, seeded(), blocked);
    expect(state.toy).toBeNull();
    state = stepToys(state, 5001, seeded(), free);
    expect(state.toy).toBeNull();
    expect(state.nextAt).toBe(5000 + TOYS.graceMs);
    const later = stepToys(
      createToys(0, () => 0),
      1e6,
      seeded(),
      blocked,
    );
    expect(later.toy).toBeNull();
  });

  it("puts the toy away at once when Blub gets busy", () => {
    const out = stepToys(ready, 1000, seeded(), free);
    const busy = stepToys(out, 1001, seeded(), { ...free, blocked: true });
    expect(busy.toy).toBeNull();
  });
});

describe("the sleep scene", () => {
  it("shows while asleep and clears after waking", () => {
    expect(sleepScene(true, 0, 0, false)).toMatchObject({ blanket: 0 });
    expect(sleepScene(true, 0, TOYS.sleep.inMs, false)).toEqual({
      pillow: 1,
      blanket: 1,
      slide: 0,
    });
    const half = sleepScene(false, 0, TOYS.sleep.outMs / 2, false);
    expect(half).toEqual({ pillow: 0.5, blanket: 1, slide: 0.5 });
    expect(sleepScene(false, 0, TOYS.sleep.outMs, false)).toMatchObject({
      pillow: 0,
      blanket: 0,
    });
  });

  it("is there at once on load, and under reduced motion", () => {
    expect(sleepScene(true, -Infinity, 0, false).blanket).toBe(1);
    expect(sleepScene(false, -Infinity, 0, false).blanket).toBe(0);
    expect(sleepScene(true, 0, 0, true).blanket).toBe(1);
    expect(sleepScene(false, 0, 0, true).blanket).toBe(0);
  });
});
