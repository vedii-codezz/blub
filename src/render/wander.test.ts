import { describe, expect, it } from "vitest";
import { CAMERA, PROPS, WANDER } from "../game/config";
import {
  createWalker,
  isFree,
  nearestFree,
  pickTarget,
  sendTo,
  stepWalker,
  turnToward,
  walkRadius,
  type Walker,
} from "./wander";

/** Repeatable stand-in for Math.random. */
const seeded =
  (seed = 1) =>
  () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;

const run = (walker: Walker, frames: number, rand = seeded(), speed = 1) => {
  const seen = [walker];
  for (let i = 0; i < frames; i++)
    seen.push((walker = stepWalker(walker, 50, rand, speed)));
  return seen;
};

describe("target picking", () => {
  it("only picks spots on the island and off props", () => {
    const rand = seeded(7);
    const from = createWalker();
    for (let i = 0; i < 500; i++) {
      const target = pickTarget(from, rand);
      if (target) expect(isFree(target)).toBe(true);
    }
    expect(pickTarget(from, seeded(3))).not.toBeNull();
  });

  it("uses the injected random", () => {
    expect(pickTarget(createWalker(), () => 0)).toEqual({ x: 0, z: 0 });
  });
});

describe("walking", () => {
  it("never leaves the island or enters a prop", () => {
    for (const p of run(createWalker(), 4000)) expect(isFree(p)).toBe(true);
  });

  it("clamps a tap beyond the edge, or inside a prop", () => {
    const edge = nearestFree({ x: 0, z: 100 });
    expect(edge.z).toBeCloseTo(walkRadius);
    for (const prop of PROPS) expect(isFree(nearestFree(prop))).toBe(true);
  });

  it("reaches a tapped spot, going round props on the way", () => {
    // Straight through the snowman, from one side of it to the other.
    const snowman = PROPS.reduce((a, b) => (b.radius > a.radius ? b : a));
    const around = (by: number) => {
      const angle = Math.atan2(snowman.z, snowman.x) + by;
      return nearestFree({
        x: 2.4 * Math.cos(angle),
        z: 2.4 * Math.sin(angle),
      });
    };
    const from = around(-0.6);
    let walker = sendTo(createWalker([from.x, from.z]), around(0.6));
    const goal = walker.target!;
    expect(isFree(walker)).toBe(true);
    for (let i = 0; i < 300 && walker.target; i++) {
      walker = stepWalker(walker, 50, seeded(), 1);
      expect(isFree(walker)).toBe(true);
    }
    expect(Math.hypot(walker.x - goal.x, walker.z - goal.z)).toBeLessThan(0.1);
  });

  it("keeps every prop behind or beside Blub", () => {
    for (const prop of PROPS) {
      const toward =
        prop.x * Math.sin(CAMERA.yaw) + prop.z * Math.cos(CAMERA.yaw);
      expect(toward).toBeLessThan(0.7);
    }
  });

  it("faces where it is going", () => {
    const walker = sendTo(createWalker([0, 1]), { x: 2, z: 1 });
    const [last] = run(walker, 10).slice(-1);
    expect(last.heading).toBeCloseTo(Math.PI / 2);
    expect(last.x).toBeGreaterThan(0);
  });

  it("turns the short way round", () => {
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(turnToward(-3, 3, 0.1)).toBeCloseTo(-3.1);
  });

  it("walks slower when sad, and never jumps after a long frame", () => {
    const start = sendTo(createWalker([0, 1]), { x: 2, z: 1 });
    const moved = (speed: number) => stepWalker(start, 50, seeded(), speed).x;
    expect(moved(WANDER.moodSpeed.sad)).toBeLessThan(moved(1));
    const long = stepWalker(start, 60_000, seeded(), 1);
    expect(long.x).toBeLessThanOrEqual(
      (WANDER.speed * WANDER.maxFrameMs) / 1000 + 1e-9,
    );
  });

  it("pauses on arrival, then sets off again", () => {
    const seen = run(sendTo(createWalker(), { x: 1, z: 1 }), 400);
    const arrived = seen.findIndex((w) => !w.target);
    expect(seen[arrived].pauseMs).toBeGreaterThanOrEqual(WANDER.pauseMs[0]);
    expect(seen.slice(arrived).some((w) => w.target)).toBe(true);
  });
});
