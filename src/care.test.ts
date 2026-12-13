import { describe, expect, it } from "vitest";
import { createCare } from "./care";
import {
  ACTION_MS,
  FEED_COOLDOWN_MS,
  MIN_SLEEP_MS,
  PET_COOLDOWN_MS,
} from "./game/config";
import { createPet, setNeed } from "./game/pet";
import { SAVE_VERSION } from "./storage/store";

const care = () =>
  createCare({
    version: SAVE_VERSION,
    pet: setNeed(setNeed(createPet(0), "hunger", 40), "fun", 40),
    settings: { gist: null },
  });

describe("care", () => {
  it("feeds, poses and locks the button for the cooldown", () => {
    const c = care();
    c.press("feed", 0, 0);
    expect(c.save.pet.needs.hunger).toBeGreaterThan(40);
    expect(c.action(1)).toBe("eating");
    expect(c.action(ACTION_MS)).toBeNull();
    expect(c.disabled("feed", FEED_COOLDOWN_MS - 1)).toBe(true);
    expect(c.disabled("feed", FEED_COOLDOWN_MS)).toBe(false);
  });

  it("pets once per cooldown, and not during an action", () => {
    const c = care();
    expect(c.stroke(0, 0)).toBe(true);
    expect(c.stroke(0, 1)).toBe(false);
    expect(c.stroke(0, PET_COOLDOWN_MS)).toBe(true);
    c.press("play", 0, PET_COOLDOWN_MS * 3);
    expect(c.stroke(0, PET_COOLDOWN_MS * 3 + 1)).toBe(false);
  });

  it("disables everything but Sleep while asleep, and keeps the minimum", () => {
    const c = care();
    c.press("sleep", 0, 0);
    expect(c.disabled("feed", 0)).toBe(true);
    expect(c.disabled("sleep", 0)).toBe(false);
    c.advance(MIN_SLEEP_MS - 1000);
    expect(c.save.pet.sleeping).toBe(true);
  });
});
