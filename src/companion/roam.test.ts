import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import { lookOf } from "./act";
import { chaseLeg, legs, planTrip, type Point } from "./path";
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
      // Both axes may need pulling in: one frame each.
      const after = run(s, 30, small, seeded(i + 1), i * 33).slice(2);
      for (const a of after) {
        inside(a, small);
        for (const p of a.route) expect(p[1]).toBeLessThanOrEqual(small.height);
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

  it("faces the way of the leg: side, back or front", () => {
    const facing = (dir: Roam["dir"]) =>
      lookOf({ ...start(), activity: "walk", dir }, 96, true, 0).heading;
    expect(facing("right")).toBe(COMPANION.profile);
    expect(facing("left")).toBe(-COMPANION.profile);
    expect(facing("down")).toBe(0);
    expect(facing("up")).toBe(Math.PI);
  });
});

describe("straight legs", () => {
  const axisAligned = (from: Point, route: readonly Point[]) => {
    for (const to of route) {
      expect(to[0] === from[0] || to[1] === from[1]).toBe(true);
      from = to;
    }
  };

  it("makes one leg along a row or column, else an L", () => {
    expect(legs([1, 2], [9, 2], false)).toEqual([[9, 2]]);
    expect(legs([1, 2], [1, 8], true)).toEqual([[1, 8]]);
    expect(legs([1, 2], [9, 8], true)).toEqual([
      [9, 2],
      [9, 8],
    ]);
    expect(legs([1, 2], [9, 8], false)).toEqual([
      [1, 8],
      [9, 8],
    ]);
  });

  it("plans mostly level trips, with short, in-bounds climbs", () => {
    const rand = seeded(11);
    let level = 0;
    for (let i = 0; i < 5000; i++) {
      const from: Point = [48 + rand() * 804, 96 + rand() * 504];
      const route = planTrip(from, world, rand);
      axisAligned(from, route);
      for (const [x, y] of route) {
        expect(x).toBeGreaterThanOrEqual(48);
        expect(x).toBeLessThanOrEqual(852);
        expect(y).toBeGreaterThanOrEqual(96);
        expect(y).toBeLessThanOrEqual(600);
        expect(Math.abs(y - from[1])).toBeLessThanOrEqual(
          COMPANION.trips.rise[1] * world.height,
        );
      }
      if (route.every((p) => p[1] === from[1])) level++;
    }
    expect(level / 5000).toBeCloseTo(COMPANION.trips.horizontal, 1);
  });

  it("chases across first, then up or down", () => {
    expect(chaseLeg([100, 100], [300, 400], 20)).toEqual([300, 100]);
    expect(chaseLeg([290, 100], [300, 400], 20)).toEqual([290, 400]);
    expect(chaseLeg([290, 390], [300, 400], 20)).toBeNull();
  });

  it("never moves on both axes at once, whatever it is doing", () => {
    const rand = seeded(2);
    const done = new Set<string>();
    let s = start();
    let w: World = { ...world, silliness: "high" };
    for (let i = 1; i < 60_000; i++) {
      // A wandering cursor and a window that keeps changing size.
      if (i % 40 === 0)
        w = { ...w, cursor: [rand() * w.width, rand() * w.height] };
      if (i % 700 === 0)
        w = { ...w, width: 300 + rand() * 600, height: 250 + rand() * 350 };
      const before = s;
      s = step(s, i * 33, 33, rand, w);
      expect(s.x === before.x || s.y === before.y).toBe(true);
      axisAligned([s.x, s.y], s.route.slice(0, 1));
      axisAligned(s.route[0] ?? [s.x, s.y], s.route.slice(1));
      if (s.moving) done.add(s.activity);
    }
    for (const name of ["walk", "wobble", "slide", "peek", "chase"])
      expect(done).toContain(name);
  });

  it("takes one waddle step per fixed distance", () => {
    for (const k of [1, 2, 7]) {
      const walked = k * 96 * COMPANION.stepLength;
      const state: Roam = { ...start(), moving: true, walked };
      expect(lookOf(state, 96, true, 0).stride).toBeCloseTo(k * Math.PI);
    }
  });

  it("turns on the spot before each leg, then keeps one speed", () => {
    const seen = run(start(), 20_000);
    const frames = COMPANION.turnMs / 33;
    let still = 0;
    let speed = 0;
    for (let i = 1; i < seen.length; i++) {
      const [a, b] = [seen[i - 1], seen[i]];
      const moved = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (b.activity !== "walk") {
        still = speed = 0;
      } else if (!moved) {
        still++;
        speed = 0;
      } else {
        if (still && b.dir !== a.from)
          expect(still).toBeGreaterThan(frames - 2);
        // The last step of a leg may be short.
        if (speed && b.dir === a.dir && b.route.length === a.route.length)
          expect(moved).toBeCloseTo(speed);
        speed = b.route.length === a.route.length ? moved : 0;
        still = 0;
      }
    }
  });
});
