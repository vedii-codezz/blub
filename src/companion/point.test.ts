import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import { aimAt, easeAim, lookOf, REST, withAim } from "./act";
import { track, type Track } from "./behaviour";
import { chat, createChatter, type Chatty } from "./chatter";
import { PHRASES } from "./phrases";
import { createRoam, step, type Activity, type Roam, type World } from "./roam";

const world: World = {
  width: 900,
  height: 600,
  size: 96,
  cursor: [100, 200],
  cursorSpeed: 3,
  cursorStill: 0,
  motion: true,
  silliness: "normal",
};
const still: World = { ...world, cursorSpeed: 0 };
const yes = () => 0;
const blub = (activity: Activity = "idle"): Roam => ({
  ...createRoam(450, 0, () => 0.5, world),
  activity,
  ms: 60_000,
});
const tick = (s: Roam, w = world, now = 1000, rand = yes) =>
  step(s, now, 33, rand, w);
const [shortest, longest] = COMPANION.point.durationMs;

describe("deciding to point", () => {
  it("points at a fast cursor, by chance", () => {
    const s = tick(blub());
    expect(s.point!.until - 1000).toBeGreaterThanOrEqual(shortest);
    expect(s.point!.until - 1000).toBeLessThanOrEqual(longest);
    expect(tick(blub(), world, 1000, () => COMPANION.point.chance).point).toBe(
      null,
    );
  });

  it("gets one chance each time the cursor speeds up", () => {
    const missed = tick(blub(), world, 1000, () => 0.99);
    expect(tick(missed, world, 1033).point).toBeNull();
    const calmed = tick(missed, still, 1066);
    expect(tick(calmed, world, 1100).point).not.toBeNull();
  });

  it("points at a cursor resting nearby, not one resting far off", () => {
    const rest = { ...still, cursorStill: COMPANION.point.dwellMs };
    expect(tick(blub(), { ...rest, cursor: [300, 500] }).point).not.toBeNull();
    expect(tick(blub(), { ...rest, cursor: [10, 10] }).point).toBeNull();
    expect(tick(blub(), still).point).toBeNull();
  });

  it("leaves a cursor that is right on top of it", () => {
    expect(tick(blub(), { ...world, cursor: [460, 540] }).point).toBeNull();
  });

  it("points when the cursor is flicked off it", () => {
    const resting = {
      ...still,
      cursor: [460, 540],
      cursorStill: 1000,
    } as World;
    const on = tick(blub(), resting);
    expect(tick(on, world, 1033).point).not.toBeNull();
  });

  it("waits out the cooldown", () => {
    const ready = { ...blub(), pointReadyAt: 5000 };
    expect(tick(ready, world, 4999).point).toBeNull();
    expect(tick(ready, world, 5000).point).not.toBeNull();
    const pointed = tick(blub());
    expect(pointed.pointReadyAt).toBe(
      pointed.point!.until + COMPANION.point.cooldownMs,
    );
  });

  it("never interrupts a trick, a drag or a fall", () => {
    const busy: Activity[] = [
      ...(Object.keys(COMPANION.tricks) as Activity[]).filter(
        (t) => t !== "look",
      ),
      "jump",
      "dizzy",
      "held",
      "fall",
    ];
    for (const activity of busy) expect(tick(blub(activity)).point).toBeNull();
    for (const activity of ["idle", "walk", "look"] as const)
      expect(tick(blub(activity)).point).not.toBeNull();
  });

  it("does not point under reduced motion or without a cursor", () => {
    expect(tick(blub(), { ...world, motion: false }).point).toBeNull();
    expect(tick(blub(), { ...world, cursor: null }).point).toBeNull();
  });

  it("stops walking to point, then carries on", () => {
    const walking: Roam = { ...blub("walk"), target: 800, dir: "right" };
    let s = tick(walking);
    expect(s).toMatchObject({ x: 450, activity: "walk", target: 800 });
    const { until } = s.point!;
    for (let now = 1033; now < until; now += 33) s = tick(s, still, now);
    expect(s.x).toBe(450);
    expect(s.t).toBe(walking.t);
    s = tick(tick(s, still, until), still, until + 33);
    expect(s.point).toBeNull();
    expect(s.x).toBeGreaterThan(450);
  });
});

describe("cursor speed", () => {
  /** A steady 2 px/ms sweep, one event every `ms`. */
  const sweep = (ms: number, from: Track | null = null, start = 0) => {
    let moves = from;
    for (let t = start; t <= start + 200; t += ms)
      moves = track(moves, [t * 2, 0], t);
    return moves!;
  };

  it("reads the same at any event rate", () => {
    for (const ms of [4, 8, 16, 33]) expect(sweep(ms).speed).toBeCloseTo(2);
  });

  it("starts again after a pause, not averaging the wait in", () => {
    const paused = track(sweep(8), [900, 0], 5000);
    expect(paused.speed).toBe(0);
    expect(sweep(8, paused, 5008).speed).toBeGreaterThan(
      COMPANION.point.fastPxPerMs,
    );
  });
});

describe("the pointing pose", () => {
  const full = (cursor: [number, number]) =>
    aimAt({ ...blub(), point: { until: 9 } }, { ...world, cursor });

  it("raises the flipper on the cursor's side and turns that way", () => {
    const left = full([100, 500]);
    expect(left).toMatchObject({ left: COMPANION.point.raise, right: 0 });
    expect(left.turn).toBeLessThan(0);
    const right = full([800, 500]);
    expect(right).toMatchObject({ left: 0, right: COMPANION.point.raise });
    expect(right.turn).toBeGreaterThan(0);
    expect(full([460, 50])).toMatchObject({
      turn: 0,
      left: COMPANION.point.raiseUp,
      right: COMPANION.point.raiseUp,
    });
  });

  it("only moves the face when not pointing", () => {
    const aim = aimAt(blub(), world);
    expect(aim).toMatchObject({ amount: 0, turn: 0, left: 0, right: 0 });
    expect(aim.gazeX).toBeLessThan(0);
    expect(aim.gazeY).toBeGreaterThan(0);
    expect(aimAt(blub(), { ...world, cursor: null })).toBe(REST);
  });

  it("eases there and back, nearly done in the ease time", () => {
    const goal = full([100, 500]);
    const first = easeAim(REST, goal, 33);
    expect(first.left).toBeGreaterThan(0);
    expect(first.left).toBeLessThan(goal.left / 2);
    const done = easeAim(REST, goal, COMPANION.point.easeMs);
    expect(done.left).toBeGreaterThan(goal.left * 0.9);
  });

  it("puts only the one flipper up, over any pose", () => {
    const look = withAim(lookOf(blub(), 96, true, 0), full([100, 500]));
    // The idle pose waves its right flipper: that is cancelled.
    expect(look.pointLift![1]).toBeLessThan(0);
    expect(look.pointLift![0]).toBeGreaterThan(0);
  });
});

describe("remarks when pointing", () => {
  const on = { level: "rarely" as Chatty, motion: true };
  const pointed: Roam = { ...blub(), point: { until: 9e9 } };

  it("speaks only once a line is due", () => {
    const chatter = { ...createChatter(0, yes, "rarely"), nextAt: 1000 };
    expect(chat(chatter, pointed, 999, yes, on).said).toBeNull();
    const said = chat(chatter, pointed, 1000, yes, on).said!;
    expect(PHRASES.point).toContain(said.text);
    const off = { level: "off" as Chatty, motion: true };
    expect(chat(chatter, pointed, 1000, yes, off).said).toBeNull();
  });
});
