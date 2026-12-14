import { describe, expect, it } from "vitest";
import { CAMERA, COZY, THEME, THEMES, WANDER } from "./config";
import { scatter } from "./scenery";

const themes = Object.values(THEMES);
const decor = [COZY.daisies, COZY.gifts, COZY.dots, COZY.stars];
/** Degrees round from the camera, 0 to 360. */
const bearing = ({ x, z }: { x: number; z: number }) =>
  (((Math.atan2(x, z) - CAMERA.yaw) * 180) / Math.PI + 720) % 360;
const walkable = 5.2 - WANDER.margin;
/** Behind the line Blub slides along in snack catch, or clear of its ends. */
const offSnackLine = ({ x, z }: { x: number; z: number }) =>
  z < WANDER.snackZ || Math.abs(x) > CAMERA.snack.halfWidth;

describe("themes", () => {
  it("defaults to cozy and keeps classic", () => {
    expect(THEME).toBe("cozy");
    expect(Object.keys(THEMES).sort()).toEqual(["classic", "cozy"]);
  });

  it("give every theme the same settings, with real colours", () => {
    const [a, b] = themes;
    expect(Object.keys(a)).toEqual(Object.keys(b));
    expect(Object.keys(a.ui).sort()).toEqual(Object.keys(b.ui).sort());
    for (const t of themes) {
      const colors = [...t.sky, ...Object.values(t.toys), t.snow.flake];
      for (const c of colors) expect(c).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
});

describe("placement", () => {
  it("keeps the middle and the front clear of props", () => {
    for (const { props } of themes)
      for (const prop of props) {
        expect(Math.hypot(prop.x, prop.z)).toBeGreaterThan(walkable);
        expect(bearing(prop)).toBeGreaterThan(80);
        expect(bearing(prop)).toBeLessThan(290);
        expect(offSnackLine(prop)).toBe(true);
      }
  });

  it("scatters the small things beyond Blub's reach, round the back", () => {
    for (const kind of decor) {
      const spots = scatter(kind, COZY.band);
      expect(spots).toHaveLength(kind.count);
      expect(spots).toEqual(scatter(kind, COZY.band));
      for (const spot of spots) {
        expect(Math.hypot(spot.x, spot.z)).toBeGreaterThan(walkable + 0.5);
        expect(bearing(spot)).toBeGreaterThanOrEqual(COZY.band[0]);
        expect(bearing(spot)).toBeLessThanOrEqual(COZY.band[1]);
        expect(offSnackLine(spot)).toBe(true);
      }
    }
  });
});
