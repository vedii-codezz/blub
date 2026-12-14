import { describe, expect, it } from "vitest";
import { CAMERA, COMPANION, MOTION, POSES } from "../game/config";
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
  stripFloor,
  surprise,
  type Roam,
  type World,
} from "./roam";

const world: World = {
  width: 900,
  height: 600,
  size: 96,
  cursor: [300, 560],
  motion: true,
  silliness: "normal",
};
const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;
const all = { motion: true, canChase: true };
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
const start = (w = world) => createRoam(800, 0, seeded(7), w);
const inside = (s: Roam, w: World) => {
  const side = w.size * (s.out ? COMPANION.peekAt : 0.5);
  expect(s.x).toBeGreaterThanOrEqual(side);
  expect(s.x).toBeLessThanOrEqual(w.width - side);
  expect(s.y).toBe(stripFloor(w));
};
const airborne = (s: Roam) => s.activity === "held" || s.activity === "fall";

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

  it("skips the chase when it cannot, and lively tricks without motion", () => {
    const rand = seeded();
    for (let i = 0; i < 500; i++) {
      expect(
        pickTrick({}, 0, rand, { motion: true, canChase: false })!.name,
      ).not.toBe("chase");
      expect(["nap", "look", "hat", "read"]).toContain(
        pickTrick({}, 0, rand, { motion: false, canChase: true })!.name,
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

describe("roaming the strip", () => {
  it("covers the width, never leaves the floor, and does every trick", () => {
    const seen = run(start(), 60_000);
    const thirds = new Set<number>();
    for (const s of seen) {
      inside(s, world);
      expect(s.h).toBe(0);
      thirds.add(Math.floor(s.x / 300));
    }
    expect([...thirds].sort()).toEqual([0, 1, 2]);
    const done = new Set(seen.map((s) => s.activity));
    for (const name of names) expect(done).toContain(name);
  });

  it("never hops out of the strip", () => {
    const room = (COMPANION.roam.bottomStrip - 1) * world.size;
    const silly: World = { ...world, silliness: "high" };
    for (const s of run(start(silly), 30_000, silly, seeded(4))) {
      if (airborne(s)) continue;
      // The click jump is highest 30% of the way through.
      for (const state of [s, { ...jump(s), t: COMPANION.jumpMs * 0.3 }]) {
        const look = lookOf(state, world.size, true);
        // The pose bounces too.
        expect(look.hop).toBeGreaterThanOrEqual(0);
        const lift = POSES[look.name].bob + look.hop;
        expect((lift * world.size) / CAMERA.blubHeight).toBeLessThanOrEqual(
          room + 1e-9,
        );
      }
    }
  });

  it("follows the floor and the sides when the window changes", () => {
    const small = { ...world, width: 400, height: 300 };
    for (const [i, s] of run(start(), 3000).entries()) {
      if (i % 50) continue;
      for (const a of run(s, 30, small, seeded(i + 1), i * 33).slice(1)) {
        inside(a, small);
        if (a.target !== null) expect(a.target).toBeLessThanOrEqual(400);
      }
    }
  });

  it("stays in place under reduced motion", () => {
    const still = { ...world, motion: false };
    const seen = run(start(still), 20_000, still);
    expect(new Set(seen.map((s) => `${s.x},${s.y}`)).size).toBe(1);
    expect(new Set(seen.map((s) => s.activity))).toEqual(
      // The hat and glasses are still things, so they are allowed.
      new Set(["idle", "look", "nap", "hat", "read"]),
    );
  });

  it("falls straight back to the floor and bounces inside the strip", () => {
    let s = drag(grab(start()), [200, 100], 0, 33, world);
    expect(s).toMatchObject({ x: 200, y: stripFloor(world) });
    expect(s.h).toBeGreaterThan(300);
    const seen = run(drop(s, 0), 120);
    const landed = seen.findIndex((f) => f.activity !== "fall");
    for (const f of seen.slice(0, landed)) expect(f.x).toBe(200);
    // As drawn: the canvas offset plus the lift inside it.
    const heights = seen.slice(0, landed).map((f) => {
      const { hop } = lookOf(f, world.size, true);
      return f.h + (hop * world.size) / CAMERA.blubHeight;
    });
    const after = heights.slice(heights.indexOf(0));
    expect(Math.max(...after)).toBeGreaterThan(0);
    expect(Math.max(...after)).toBeLessThanOrEqual(
      (COMPANION.roam.bottomStrip - 1) * world.size,
    );
    s = seen[landed];
    expect(s).toMatchObject({ x: 200, h: 0, activity: "idle" });
  });

  it("is dizzy after a shake", () => {
    let s = grab(start());
    for (let i = 0; i < 16; i++)
      s = drag(s, [i % 2 ? 200 : 500, 300], i * 50, 50, world);
    const seen = run(drop(s, 800), 90);
    expect(seen.map((f) => f.activity)).toContain("dizzy");
  });

  it("jumps once for a click and does a trick on demand", () => {
    const jumping = jump(start());
    const later = step(jumping, 33, 33, seeded(), world);
    expect(jump(later)).toBe(later);
    expect(names).toContain(surprise(jumping, 0, seeded(), world).activity);
  });

  it("chases sideways, and only a low cursor", () => {
    const chasing: Roam = { ...start(), activity: "chase", ms: 60_000 };
    const moved = run(chasing, 60).at(-1)!;
    expect(moved.x).toBeLessThan(chasing.x);
    expect(moved.y).toBe(chasing.y);
    const high: World = { ...world, cursor: [300, 50] };
    expect(run(moved, 1, high).at(-1)!.activity).toBe("idle");
    for (const s of run(start(high), 30_000, high, seeded(9)))
      expect(s.activity).not.toBe("chase");
  });

  it("faces its way when walking, and the front otherwise", () => {
    const facing = (state: Partial<Roam>) =>
      lookOf({ ...start(), ...state }, 96, true).heading;
    expect(facing({ activity: "walk", dir: "right" })).toBe(COMPANION.profile);
    expect(facing({ activity: "walk", dir: "left" })).toBe(-COMPANION.profile);
    for (const activity of ["idle", "hop", "nap"] as const)
      expect(facing({ activity })).toBe(0);
  });

  it("takes one waddle step per fixed distance", () => {
    for (const k of [1, 2, 7]) {
      const walked = k * 96 * COMPANION.stepLength;
      const state: Roam = { ...start(), moving: true, walked };
      expect(lookOf(state, 96, true).stride).toBeCloseTo(k * Math.PI);
    }
  });

  it("turns on the spot, then speeds up and brakes by degrees", () => {
    const seen = run(start(), 20_000);
    const frames = COMPANION.turnMs / 33;
    const full = (COMPANION.speed * world.size * 33) / 1000;
    const perFrame = 33 / MOTION.pace.startMs;
    let still = 0;
    let speed = 0;
    let fastest = 0;
    for (let i = 1; i < seen.length; i++) {
      const [a, b] = [seen[i - 1], seen[i]];
      const moved = Math.abs(b.x - a.x);
      if (b.activity !== "walk") still = speed = 0;
      else if (!moved) {
        still++;
        speed = 0;
      } else {
        if (still) expect(still).toBeGreaterThan(frames - 2);
        // Never gains more than a frame's worth of the ramp, or the slowest
        // step when setting off.
        const gain = speed ? perFrame : MOTION.pace.min;
        expect(moved - speed).toBeLessThanOrEqual(full * gain + 1e-9);
        fastest = Math.max(fastest, moved);
        speed = moved;
        still = 0;
        if (b.target === null) expect(b.x).toBe(a.target);
      }
    }
    expect(fastest).toBeCloseTo(full);
  });
});
