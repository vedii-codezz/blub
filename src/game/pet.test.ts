import { describe, expect, it } from "vitest";
import {
  AUTO_WAKE_AT,
  CLEAN_TO,
  DECAY_PER_MIN,
  FEED_HUNGER,
  LOW_BELOW,
  OFFLINE_CAP_MS,
  PET_COOLDOWN_MS,
  PET_FUN_GAIN,
  PLAY,
  SAD_BELOW,
  SLEEP_DECAY_FACTOR,
  SLEEP_ENERGY_RESTORE_MULT,
  SNACK,
  TICK_MS,
} from "./config";
import { getMood } from "./mood";
import {
  clean,
  createPet,
  feed,
  pat,
  play,
  setNeed,
  snackReward,
  tick,
  toggleSleep,
  type Needs,
  type PetState,
} from "./pet";

const MIN = 60_000;
const pet = (needs: Partial<Needs> = {}, sleeping = false): PetState => {
  const fresh = createPet(0);
  return { ...fresh, sleeping, needs: { ...fresh.needs, ...needs } };
};

describe("tick", () => {
  it("drains each need at its rate", () => {
    const { needs } = tick(pet(), 10 * MIN);
    for (const key of Object.keys(needs) as (keyof Needs)[])
      expect(needs[key]).toBeCloseTo(100 - 10 * DECAY_PER_MIN[key]);
  });

  it("applies whole steps only and keeps the remainder", () => {
    const start = pet();
    expect(tick(start, TICK_MS - 1)).toBe(start);
    expect(tick(start, TICK_MS * 2.5).lastUpdated).toBe(TICK_MS * 2);
  });

  it("clamps at 0 and at 100", () => {
    const empty = tick(pet({ hunger: 0.001 }), 10 * MIN);
    expect(empty.needs.hunger).toBe(0);
    expect(tick(pet({}, true), 10 * MIN).needs.energy).toBe(100);
    expect(setNeed(pet(), "fun", 500).needs.fun).toBe(100);
    expect(setNeed(pet(), "fun", -5).needs.fun).toBe(0);
  });

  it("does not freeze or drain when the clock goes backwards", () => {
    const later = { ...pet(), lastUpdated: 10 * MIN };
    expect(tick(later, MIN)).toEqual({ ...later, lastUpdated: MIN });
  });

  it("caps time away", () => {
    const sleeper = pet({ energy: 0 }, true);
    for (const start of [pet(), sleeper]) {
      const long = tick(start, OFFLINE_CAP_MS * 3);
      expect(long.needs).toEqual(tick(start, OFFLINE_CAP_MS).needs);
      expect(long.lastUpdated).toBe(OFFLINE_CAP_MS * 3);
    }
  });
});

describe("sleeping", () => {
  it("restores energy and slows the other needs", () => {
    const { needs } = tick(pet({ energy: 10 }, true), 10 * MIN);
    expect(needs.energy).toBeCloseTo(
      10 + 10 * DECAY_PER_MIN.energy * SLEEP_ENERGY_RESTORE_MULT,
    );
    expect(needs.hunger).toBeCloseTo(
      100 - 10 * DECAY_PER_MIN.hunger * SLEEP_DECAY_FACTOR,
    );
  });

  it("wakes on reaching full energy, and stays asleep if already full", () => {
    const woken = tick(pet({ energy: AUTO_WAKE_AT - 1 }, true), 5 * MIN);
    expect(woken.sleeping).toBe(false);
    expect(woken.needs.energy).toBeLessThan(AUTO_WAKE_AT); // draining again
    expect(tick(pet({}, true), 5 * MIN).sleeping).toBe(true);
  });
});

describe("actions", () => {
  const low = { hunger: 10, fun: 10, cleanliness: 10, energy: 50 };

  it("feed, play and clean change the right needs", () => {
    expect(feed(pet(low)).needs).toEqual({
      ...low,
      hunger: 10 + FEED_HUNGER,
    });
    expect(play(pet(low)).needs).toEqual({
      ...low,
      fun: 10 + PLAY.fun,
      energy: 50 + PLAY.energy,
      cleanliness: 10 + PLAY.cleanliness,
    });
    expect(clean(pet(low)).needs).toEqual({ ...low, cleanliness: CLEAN_TO });
  });

  it("stay within 0–100", () => {
    expect(feed(pet()).needs.hunger).toBe(100);
    expect(play(pet({ energy: 1 })).needs.energy).toBe(0);
  });

  it("toggle sleep, which blocks the other actions", () => {
    const asleep = toggleSleep(pet(low));
    expect(asleep.sleeping).toBe(true);
    for (const act of [feed, play, clean]) expect(act(asleep)).toBe(asleep);
    expect(toggleSleep(asleep).sleeping).toBe(false);
  });
});

describe("snackReward", () => {
  const needs = (caught: number) =>
    snackReward(pet({ fun: 10, energy: 50 }), caught).needs;

  it("pays per catch up to the cap, and always costs energy", () => {
    expect(needs(3).fun).toBe(10 + 3 * SNACK.funPerCatch);
    expect(needs(100).fun).toBe(10 + SNACK.maxFun);
    expect(needs(0)).toMatchObject({ fun: 10, energy: 50 - SNACK.energyCost });
  });

  it("stays within 0–100", () => {
    const after = snackReward(pet({ energy: 1 }), 100).needs;
    expect(after).toMatchObject({ fun: 100, energy: 0 });
  });
});

describe("pat", () => {
  it("adds a little fun, then waits out the cooldown", () => {
    const once = pat(pet({ fun: 10 }), 1000, -Infinity);
    expect(once.needs.fun).toBe(10 + PET_FUN_GAIN);
    expect(pat(once, 1000 + PET_COOLDOWN_MS - 1, 1000)).toBe(once);
    expect(pat(once, 1000 + PET_COOLDOWN_MS, 1000).needs.fun).toBe(
      10 + 2 * PET_FUN_GAIN,
    );
  });

  it("is ignored while asleep and stays within 100", () => {
    const asleep = pet({ fun: 10 }, true);
    expect(pat(asleep, 0, -Infinity)).toBe(asleep);
    expect(pat(pet(), 0, -Infinity).needs.fun).toBe(100);
  });
});

describe("mood over time", () => {
  it("follows the live needs", () => {
    // Hunger drains fastest, so it is the first need to run low, then sad.
    const after = (need: number) =>
      getMood(tick(pet(), ((100 - need) / DECAY_PER_MIN.hunger) * MIN));
    expect(after(100)).toBe("happy");
    expect(after(50)).toBe("content");
    expect(after(LOW_BELOW - 2)).toBe("hungry");
    expect(after(SAD_BELOW - 2)).toBe("sad");
    expect(getMood(toggleSleep(pet({ hunger: 0 })))).toBe("sleeping");
  });
});
