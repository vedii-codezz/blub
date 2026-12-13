import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import { lookOf } from "./act";
import {
  pickTrick,
  shaken,
  trickGap,
  type ReadyAt,
  type Trick,
} from "./behaviour";
import {
  createRoam,
  drag,
  drop,
  grab,
  jump,
  step,
  surprise,
  type Roam,
  type World,
} from "./roam";

const world: World = {
  width: 900,
  height: 600,
  size: 96,
  cursor: [300, 200],
  motion: true,
  silliness: "normal",
};
const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;
const all = { motion: true, hasCursor: true };
const names = Object.keys(COMPANION.tricks) as Trick[];

/** Runs `frames` of 33 ms from `state`, returning every step. */
function run(
  state: Roam,
  frames: number,
  w = world,
  rand = seeded(),
  from = 0,
) {
  const seen = [state];
  for (let i = 1; i <= frames; i++)
    seen.push((state = step(state, from + i * 33, 33, rand, w)));
  return seen;
}
const start = (w = world) => createRoam([800, 600], 0, seeded(7), w);
const inside = (s: Roam, w: World) => {
  const side = w.size * (s.out ? COMPANION.peekAt : 0.5);
  expect(s.x).toBeGreaterThanOrEqual(side);
  expect(s.x).toBeLessThanOrEqual(w.width - side);
  expect(s.y).toBeGreaterThanOrEqual(w.size);
  expect(s.y).toBeLessThanOrEqual(w.height);
};

describe("behaviour picker", () => {
  it("picks in proportion to the weights", () => {
    const rand = seeded(3);
    const count: Record<string, number> = {};
    const picks = 20_000;
    for (let i = 0; i < picks; i++) {
      const { name } = pickTrick({}, 0, rand, all)!;
      count[name] = (count[name] ?? 0) + 1;
    }
    const total = names.reduce((n, t) => n + COMPANION.tricks[t].weight, 0);
    for (const name of names)
      expect(count[name] / picks).toBeCloseTo(
        COMPANION.tricks[name].weight / total,
        1,
      );
  });

  it("leaves a trick alone while it cools down", () => {
    const rand = seeded();
    const first = pickTrick({}, 0, rand, all)!;
    const readyAt: ReadyAt = first.readyAt;
    const free = readyAt[first.name]!;
    expect(free).toBe(first.ms + COMPANION.tricks[first.name].cooldownMs);
    const pick = (now: number) =>
      Array.from(
        { length: 400 },
        () => pickTrick(readyAt, now, rand, all)!.name,
      );
    expect(pick(free - 1)).not.toContain(first.name);
    expect(pick(free)).toContain(first.name);
  });

  it("returns nothing when everything is cooling down", () => {
    const busy = Object.fromEntries(names.map((n) => [n, 100]));
    expect(pickTrick(busy, 0, seeded(), all)).toBeNull();
  });

  it("skips the chase without a cursor, and lively tricks without motion", () => {
    const rand = seeded();
    for (let i = 0; i < 500; i++) {
      expect(
        pickTrick({}, 0, rand, { motion: true, hasCursor: false })!.name,
      ).not.toBe("chase");
      expect(["nap", "look"]).toContain(
        pickTrick({}, 0, rand, { motion: false, hasCursor: true })!.name,
      );
    }
  });

  it("waits less the sillier it is", () => {
    const gap = (level: World["silliness"]) => trickGap(level, seeded(5));
    expect(gap("high")).toBeLessThan(gap("normal"));
    expect(gap("normal")).toBeLessThan(gap("low"));
  });

  it("knows a shake from a slow or one-way drag", () => {
    const samples = (speed: (i: number) => number) =>
      Array.from({ length: 12 }, (_, i) => ({ t: i * 50, speed: speed(i) }));
    const flip = (i: number) => (i % 2 ? -1 : 1);
    expect(
      shaken(
        samples((i) => flip(i) * 2),
        600,
      ),
    ).toBe(true);
    expect(
      shaken(
        samples((i) => flip(i) * 0.1),
        600,
      ),
    ).toBe(false);
    expect(
      shaken(
        samples(() => 2),
        600,
      ),
    ).toBe(false);
    expect(
      shaken(
        samples((i) => flip(i) * 2),
        60_000,
      ),
    ).toBe(false);
  });
});

describe("roaming", () => {
  it("roams the whole area, stays in bounds and does every trick", () => {
    const seen = run(start(), 60_000);
    const cells = new Set<string>();
    for (const s of seen) {
      inside(s, world);
      cells.add(`${Math.floor(s.x / 300)},${Math.floor((s.y - 1) / 200)}`);
    }
    expect(cells.size).toBe(9);
    const done = new Set(seen.map((s) => s.activity));
    for (const name of names) expect(done).toContain(name);
  });

  it("is back inside a shrunken window within a second", () => {
    const small = { ...world, width: 400, height: 300 };
    for (const [i, s] of run(start(), 3000).entries()) {
      if (i % 50) continue;
      const after = run(s, 30, small, seeded(i + 1), i * 33).slice(1);
      for (const a of after) {
        inside(a, small);
        if (a.target) expect(a.target[1]).toBeLessThanOrEqual(small.height);
      }
    }
  });

  it("stays in place under reduced motion", () => {
    const still = { ...world, motion: false };
    const seen = run(start(still), 20_000, still);
    expect(new Set(seen.map((s) => `${s.x},${s.y}`)).size).toBe(1);
    expect(new Set(seen.map((s) => s.activity))).toEqual(
      new Set(["idle", "look", "nap"]),
    );
  });

  it("is dragged anywhere, then bounces where it was let go", () => {
    let s = drag(grab(start()), [200, 150], 0, 33, world);
    expect(s).toMatchObject({ x: 200, activity: "held" });
    expect(s.h).toBeGreaterThan(0);
    const seen = run(drop(s, 0), 60);
    const landed = seen.findIndex((f) => f.activity !== "fall");
    const heights = seen.slice(0, landed).map((f) => f.h);
    // Touches down, comes back up, settles.
    const touch = heights.indexOf(0);
    expect(touch).toBeGreaterThan(0);
    expect(Math.max(...heights.slice(touch))).toBeGreaterThan(0);
    s = seen[landed];
    expect(s).toMatchObject({ x: 200, h: 0, activity: "idle" });
  });

  it("is dizzy after a shake", () => {
    let s = grab(start());
    for (let i = 0; i < 16; i++)
      s = drag(s, [i % 2 ? 200 : 500, 300], i * 50, 50, world);
    const seen = run(drop(s, 800), 60);
    expect(seen.map((f) => f.activity)).toContain("dizzy");
  });

  it("jumps once for a click and does a trick on demand", () => {
    const jumping = jump(start());
    const later = step(jumping, 33, 33, seeded(), world);
    expect(jump(later)).toBe(later);
    expect(names).toContain(surprise(jumping, 0, seeded(), world).activity);
  });

  it("faces where it is going", () => {
    const facing = (vx: number, vy: number) =>
      lookOf({ ...start(), activity: "walk", vx, vy }, 96, true, 0).heading;
    const side = Math.atan2(1, COMPANION.faceBias);
    expect(facing(1, 0)).toBeCloseTo(side);
    expect(facing(-1, 0)).toBeCloseTo(-side);
    expect(facing(0, 1)).toBe(0);
    expect(Math.abs(facing(0, -1))).toBeCloseTo(Math.PI);
  });
});
