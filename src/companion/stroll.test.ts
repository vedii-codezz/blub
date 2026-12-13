import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import {
  createStroll,
  drag,
  drop,
  grab,
  step,
  type Stroll,
  type Surroundings,
} from "./stroll";

const around: Surroundings = {
  width: 800,
  size: 96,
  speed: 1,
  free: true,
  motion: true,
};
const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = (s: Stroll, frames: number, w = around, rand = seeded()) => {
  const seen = [s];
  for (let i = 0; i < frames; i++) seen.push((s = step(s, 33, rand, w)));
  return seen;
};
const walking = (dir: -1 | 1, x = 400): Stroll => ({
  ...createStroll("bottom-left", around),
  x,
  dir,
  activity: "walk",
  msLeft: 60_000,
});

describe("companion walking", () => {
  it("starts on the chosen side", () => {
    expect(createStroll("bottom-left", around).x).toBeLessThan(400);
    expect(createStroll("bottom-right", around).x).toBeGreaterThan(400);
  });

  it("stays on the floor and between the sides, doing every activity", () => {
    const seen = run(createStroll("bottom-right", around), 30_000);
    for (const s of seen) {
      expect(s.x).toBeGreaterThanOrEqual(48);
      expect(s.x).toBeLessThanOrEqual(752);
      expect(s.y).toBeGreaterThanOrEqual(0);
    }
    const done = new Set(seen.map((s) => s.activity));
    for (const activity of Object.keys(COMPANION.activities))
      expect(done).toContain(activity);
  });

  it("turns round at the side", () => {
    const at = run(walking(1, 750), 5).at(-1)!;
    expect(at.dir).toBe(-1);
    expect(at.x).toBeLessThan(752);
  });

  it("walks slower in a slow mood, and caps a long frame", () => {
    const go = (speed: number, ms = 33) =>
      step(walking(1), ms, seeded(), { ...around, speed }).x - 400;
    expect(go(0.4)).toBeCloseTo(go(1) * 0.4);
    expect(go(1, 60_000)).toBeCloseTo(go(1, COMPANION.maxFrameMs));
  });

  it("stays put when asleep, busy or under reduced motion", () => {
    for (const w of [
      { ...around, free: false },
      { ...around, motion: false },
    ])
      for (const s of run(walking(1), 300, w)) expect(s.x).toBe(400);
  });

  it("is picked up, swings, then drops back to the bottom", () => {
    let s = drag(grab(walking(1)), 500, 300, 33, around);
    expect(s).toMatchObject({ x: 500, y: 300, activity: "held" });
    expect(s.swing).toBeGreaterThan(0);
    s = run(drop(s), 100, around).find((f) => f.activity !== "fall")!;
    expect(s.y).toBe(0);
    expect(Math.abs(run(s, 100).at(-1)!.swing)).toBeLessThan(0.01);
  });

  it("drops at once under reduced motion", () => {
    const held = drag(grab(walking(1)), 500, 300, 33, around);
    expect(step(drop(held), 33, seeded(), { ...around, motion: false }).y).toBe(
      0,
    );
  });

  it("is pulled inside a narrower window", () => {
    const s = step(walking(1, 700), 33, seeded(), { ...around, width: 300 });
    expect(s.x).toBeLessThanOrEqual(252);
  });
});
