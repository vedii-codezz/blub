import { describe, expect, it } from "vitest";
import { MOTION, PENGUIN, WANDER } from "../game/config";
import { lidded } from "./expressions";
import {
  blinkLid,
  createMotion,
  spring,
  stepMotion,
  type MotionInput,
} from "./motion";
import { strideOn } from "./wander";

const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;
const FRAME = 33;
const idle: MotionInput = { name: "content", t: 0, stride: null, hop: 0 };

/** Runs `ms` of frames, returning what `read` sees after each. */
function run<T>(
  input: (now: number) => MotionInput,
  ms: number,
  read: (m: ReturnType<typeof createMotion>, now: number) => T,
  moving = true,
) {
  const m = createMotion();
  const rand = seeded(5);
  const seen: T[] = [];
  for (let now = 0; now < ms; now += FRAME) {
    stepMotion(m, input(now), now, now ? FRAME : 0, rand, moving);
    seen.push(read(m, now));
  }
  return seen;
}

describe("blinking", () => {
  /** When each blink starts, and how many frames it is fully shut. */
  const blinks = (rand: () => number) => {
    const b = { at: NaN, second: false };
    const found: { at: number; shut: number }[] = [];
    let open = true;
    for (let now = 0; now < 600_000; now += FRAME) {
      const lid = blinkLid(b, now, rand);
      if (lid && open) found.push({ at: now, shut: 0 });
      if (lid === 2) found.at(-1)!.shut++;
      open = lid === 0;
    }
    return found;
  };

  it("blinks every 2-6 s, sometimes twice, and is seen to shut", () => {
    const found = blinks(seeded(3));
    const gaps = found.slice(1).map((b, i) => b.at - found[i].at);
    const { gapMs, ms, doubleGapMs } = MOTION.blink;
    const doubles = gaps.filter((g) => g < gapMs[0]);
    for (const gap of doubles) expect(gap).toBeLessThan(ms + doubleGapMs + 80);
    for (const gap of gaps.filter((g) => g >= gapMs[0]))
      expect(gap).toBeLessThan(gapMs[1] + ms + 2 * FRAME);
    expect(doubles.length).toBeGreaterThan(5);
    expect(doubles.length).toBeLessThan(gaps.length / 3);
    for (const b of found) expect(b.shut).toBeGreaterThanOrEqual(1);
  });

  it("never pairs when the dice say no", () => {
    const found = blinks(() => 0.5);
    for (let i = 1; i < found.length; i++)
      expect(found[i].at - found[i - 1].at).toBeGreaterThan(
        MOTION.blink.gapMs[0],
      );
  });

  it("leaves shut eyes alone", () => {
    expect(lidded("closed", 1)).toBe("closed");
    expect(lidded("joyful", 2)).toBe("joyful");
    expect(lidded("sparkly", 1)).toBe("half");
    expect(lidded("heavy", 1)).toBe("heavy");
    expect(lidded("heavy", 2)).toBe("closed");
    expect(lidded("dot", 0)).toBe("dot");
  });
});

describe("springs", () => {
  it("land in the same place at any frame rate", () => {
    const shape = MOTION.squash.spring;
    const at = (frame: number) => {
      const s = { x: 0, v: 0 };
      for (let t = 0; t < 330; t += frame) spring(s, 1, frame, shape);
      return s.x;
    };
    expect(at(33)).toBeCloseTo(at(16.5), 2);
  });
});

describe("squash and stretch", () => {
  /** Hops, pets, pick-ups and crouches in quick, odd order. */
  const busy = (now: number): MotionInput => ({
    ...idle,
    face: now % 700 < 200 ? "petted" : "content",
    hop: now % 900 < 400 ? 0.3 : 0,
    squat: now % 1100 < 150 ? 0.5 : 1,
    dangle: now % 1300 < 300 ? 1 : 0,
  });

  it("keeps the volume and stays within its limits", () => {
    const rise = 1 + MOTION.breath.idle.amount;
    for (const [x, y, z] of run(busy, 20_000, (m) => [...m.scale])) {
      // Breathing aside, which is meant to swell.
      expect(x * y * z).toBeGreaterThan(1 / rise ** 3);
      expect(x * y * z).toBeLessThan(rise ** 3);
      expect(y).toBeGreaterThan(MOTION.squash.min / rise);
      expect(y).toBeLessThan(MOTION.squash.max * rise);
    }
  });

  it("crouches, stretches at take-off and squashes on landing", () => {
    const hop = (now: number): MotionInput => ({
      ...idle,
      hop: now >= 1000 && now < 1500 ? 0.3 : 0,
      squat: now >= 850 && now < 1000 ? MOTION.squash.crouch : 1,
    });
    const tall = run(hop, 2600, (m) => m.scale[1]);
    const between = (from: number, to: number) =>
      tall.slice(Math.ceil(from / FRAME), Math.floor(to / FRAME));
    expect(Math.min(...between(850, 1033))).toBeLessThan(0.95);
    expect(Math.max(...between(1000, 1350))).toBeGreaterThan(1.02);
    expect(Math.min(...between(1500, 1700))).toBeLessThan(0.95);
    expect(tall.at(-1)).toBeCloseTo(1, 1);
  });

  it("stretches no higher than the headroom", () => {
    const headroom = 0.4;
    const top = PENGUIN.standHeight + PENGUIN.radii[1];
    const hop = (now: number): MotionInput => ({
      ...idle,
      hop: now % 800 < 400 ? 0.36 : 0,
      headroom,
    });
    for (const rose of run(
      hop,
      8000,
      (m, now) => hop(now).hop + m.y + (m.scale[1] - 1) * top,
    ))
      expect(rose).toBeLessThanOrEqual(headroom + 1e-9);
  });
});

describe("waddle", () => {
  it("takes one step per fixed distance", () => {
    let stride = 0;
    let at = { x: 0, z: 0 };
    for (let i = 1; i <= 40; i++) {
      const next = { x: (i * WANDER.stride) / 20, z: 0 };
      stride = strideOn(stride, at, next);
      at = next;
    }
    // Two full strides walked: four steps of half a cycle each.
    expect(stride).toBeCloseTo(4 * Math.PI);
  });

  it("eases in, lifts feet in turn and wobbles to rest", () => {
    const walk = (now: number): MotionInput => ({
      ...idle,
      stride: now < 2000 ? now / 100 : null,
    });
    const seen = run(walk, 5000, (m) => ({
      gait: m.gait,
      feet: [...m.step],
      roll: m.roll,
    }));
    expect(seen[1].gait).toBeLessThan(0.5);
    expect(seen[30].gait).toBeGreaterThan(0.95);
    for (const { feet } of seen) expect(Math.min(...feet)).toBe(0);
    const stopped = seen.slice(Math.ceil(2000 / FRAME));
    expect(stopped.some((s) => Math.abs(s.roll) > 0.02)).toBe(true);
    expect(Math.abs(stopped.at(-1)!.roll)).toBeLessThan(0.005);
  });
});

describe("reduced motion", () => {
  const lively = (now: number): MotionInput => ({
    name: "happy",
    face: now % 3000 < 1500 ? "happy" : "content",
    t: now,
    stride: now / 100,
    hop: now % 900 < 400 ? 0.3 : 0,
    squat: now % 1100 < 150 ? 0.8 : 1,
    arms: 1,
  });
  const seen = run(
    lively,
    30_000,
    (m) => ({
      big: [m.roll, m.y, m.turn, m.lean, m.arms, ...m.step, ...m.lift],
      tall: m.scale[1],
      lid: m.lid,
    }),
    false,
  );

  it("holds still apart from breathing and blinking", () => {
    for (const frame of seen.slice(1))
      expect(frame.big.slice(0, 7)).toEqual(seen[0].big.slice(0, 7));
    const tall = seen.map((f) => f.tall);
    expect(Math.max(...tall) - Math.min(...tall)).toBeLessThan(0.03);
    expect(Math.max(...tall)).toBeGreaterThan(Math.min(...tall));
    expect(seen.some((f) => f.lid === 2)).toBe(true);
  });
});
