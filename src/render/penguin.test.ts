import { describe, expect, it } from "vitest";
import { COLORS } from "../game/config";
import { bodyColor } from "./penguin";

describe("bodyColor", () => {
  it("paints a white front, grey belly and dark back", () => {
    expect(bodyColor(0.3, 0.2, 0.9)).toBe(COLORS.white); // behind the eyes
    expect(bodyColor(0, -0.5, 0.85)).toBe(COLORS.belly);
    expect(bodyColor(0, 0.2, -1)).toBe(COLORS.back);
    expect(bodyColor(-0.5, 0.7, -0.5)).toBe(COLORS.backLight);
    expect(bodyColor(0, -0.8, -0.6)).toBe(COLORS.backDark);
  });
});
