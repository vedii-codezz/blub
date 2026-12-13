import { describe, expect, it } from "vitest";
import { HAPPY_AT, LOW_BELOW, SAD_BELOW } from "./config";
import { getMood, isLow } from "./mood";
import { createPet, type Needs } from "./pet";

const mood = (needs: Partial<Needs>, sleeping = false) => {
  const pet = createPet(0);
  return getMood({ ...pet, sleeping, needs: { ...pet.needs, ...needs } });
};

describe("getMood", () => {
  it("takes the first match in priority order", () => {
    const low = LOW_BELOW - 1;
    expect(mood({ hunger: 0 }, true)).toBe("sleeping");
    expect(mood({ hunger: low, fun: SAD_BELOW - 1 })).toBe("sad");
    expect(mood({ hunger: low, cleanliness: low })).toBe("hungry");
    expect(mood({ cleanliness: low, fun: low })).toBe("dirty");
    expect(mood({ fun: low, energy: low })).toBe("bored");
    expect(mood({ energy: low })).toBe("sleepy");
  });

  it("counts a need as low only below the threshold", () => {
    expect(isLow(LOW_BELOW - 0.01)).toBe(true);
    expect(isLow(LOW_BELOW)).toBe(false);
  });

  it("splits content from happy, and treats thresholds as not below", () => {
    expect(mood({ hunger: HAPPY_AT })).toBe("happy");
    expect(mood({ hunger: HAPPY_AT - 1 })).toBe("content");
    expect(mood({ hunger: LOW_BELOW })).toBe("content");
    expect(mood({ hunger: SAD_BELOW })).toBe("hungry");
  });
});
