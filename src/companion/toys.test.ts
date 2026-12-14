import { describe, expect, it } from "vitest";
import { COMPANION } from "../game/config";
import { lookOf } from "./act";
import { pickTrick, PROP_TRICKS } from "./behaviour";
import { createRoam, step, type Roam, type World } from "./roam";

const world: World = {
  width: 900,
  height: 600,
  size: 96,
  cursor: null,
  motion: true,
  silliness: "normal",
};
const blub = (activity: Roam["activity"]): Roam => ({
  ...createRoam(450, 0, () => 0.5, world),
  activity,
  ms: 6000,
  t: 100,
});
const picks = (props: boolean) => {
  const seen = new Set<string>();
  for (let r = 0; r < 1; r += 0.002)
    seen.add(
      pickTrick({}, 0, () => r, { motion: true, canChase: false, props })!.name,
    );
  return PROP_TRICKS.filter((t) => seen.has(t));
};

describe("props", () => {
  it("are picked unless turned off", () => {
    expect(picks(true)).toEqual(PROP_TRICKS);
    expect(picks(false)).toEqual([]);
    for (const trick of PROP_TRICKS)
      expect(COMPANION.tricks).toHaveProperty(trick);
  });

  it("are put away when turned off mid-trick", () => {
    const off = { ...world, props: false };
    expect(step(blub("ball"), 100, 33, () => 0.5, off).activity).toBe("idle");
  });

  it("go in a puff at the end", () => {
    expect(lookOf(blub("hat"), 96, true, 0).toy).toBe("hat");
    const ending = { ...blub("hat"), t: 5900 };
    const look = lookOf(ending, 96, true, 0);
    expect(look.toy).toBeUndefined();
    expect(look.puff).toBeGreaterThan(0);
  });

  it("show only a still hat or glasses under reduced motion", () => {
    expect(lookOf(blub("hat"), 96, false, 0)).toMatchObject({
      toy: "hat",
      still: true,
    });
    expect(lookOf(blub("read"), 96, false, 0).toy).toBe("newspaper");
    expect(lookOf(blub("ball"), 96, false, 0).toy).toBeUndefined();
  });
});
