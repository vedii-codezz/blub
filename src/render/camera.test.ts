import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CAMERA, SNACK, SNACK_UNIT, WANDER } from "../game/config";
import { followFocus, followView, snackView, type View } from "./camera";
import { groundHeight, isFree, walkRadius, type Point } from "./wander";

const phone = { aspect: 390 / 844, bar: 110 / 844, width: 390 };
const desktop = { aspect: 1280 / 800, bar: 110 / 800, width: 1280 };
const sideways = { aspect: 844 / 390, bar: 90 / 390, width: 844 };

const project = (view: View, aspect: number, point: Vector3) => {
  const camera = new PerspectiveCamera(view.fov, aspect, 0.1, 200);
  camera.position.copy(view.position);
  camera.lookAt(view.target);
  camera.updateMatrixWorld();
  const p = point.clone().project(camera);
  // Shares of the screen, from the bottom left.
  return { x: (p.x + 1) / 2, y: (p.y + 1) / 2 };
};

/** Blub's feet, head and height on screen, standing at `at`. */
function blub(at: Point, { aspect, bar } = phone) {
  const view = followView(followFocus(null, at, aspect, 0), aspect, bar);
  const y = groundHeight(at.x, at.z);
  // The toes: the lowest thing on screen.
  const toes = {
    x: at.x + Math.sin(CAMERA.yaw) * CAMERA.footReach,
    z: at.z + Math.cos(CAMERA.yaw) * CAMERA.footReach,
  };
  const feet = project(
    view,
    aspect,
    new Vector3(toes.x, groundHeight(toes.x, toes.z), toes.z),
  );
  const head = project(
    view,
    aspect,
    new Vector3(at.x, y + CAMERA.blubHeight, at.z),
  );
  return { feet, head, size: head.y - feet.y };
}

const everywhere: Point[] = [];
for (let x = -walkRadius; x <= walkRadius; x += 0.25)
  for (let z = -walkRadius; z <= walkRadius; z += 0.25)
    if (isFree({ x, z })) everywhere.push({ x, z });

describe("follow camera", () => {
  it("shows Blub large at the island centre", () => {
    expect(blub({ x: 0, z: 0 }, phone).size).toBeGreaterThan(0.35);
    expect(blub({ x: 0, z: 0 }, phone).size).toBeLessThan(0.45);
    expect(blub({ x: 0, z: 0 }, desktop).size).toBeCloseTo(0.3, 1);
  });

  it("looks only slightly down", () => {
    expect((CAMERA.pitch * 180) / Math.PI).toBeGreaterThanOrEqual(10);
    expect((CAMERA.pitch * 180) / Math.PI).toBeLessThanOrEqual(15);
  });

  it("brings Blub closer and bigger walking towards it", () => {
    const k = 2.5;
    const near = { x: Math.sin(CAMERA.yaw) * k, z: Math.cos(CAMERA.yaw) * k };
    for (const screen of [phone, desktop])
      expect(blub(near, screen).size).toBeGreaterThan(
        blub({ x: 0, z: 0 }, screen).size * 1.08,
      );
  });

  it("keeps Blub on screen and above the bar everywhere it can walk", () => {
    for (const screen of [phone, desktop, sideways])
      for (const at of everywhere) {
        const { feet, head } = blub(at, screen);
        expect(feet.y).toBeGreaterThan(screen.bar);
        expect(head.y).toBeLessThan(1);
        expect(feet.x).toBeGreaterThan(0.1);
        expect(feet.x).toBeLessThan(0.9);
      }
  });

  it("trails softly and only so far on a wide screen", () => {
    const far = { x: walkRadius, z: 0 };
    const start = { x: 0, z: 0 };
    const step = followFocus(start, far, desktop.aspect, 16);
    const settled = followFocus(start, far, desktop.aspect, 60_000);
    expect(step.x).toBeGreaterThan(0);
    expect(step.x).toBeLessThan(settled.x / 4);
    expect(Math.hypot(settled.x, settled.z)).toBeLessThanOrEqual(
      Math.hypot(CAMERA.follow.side, CAMERA.follow.depth),
    );
  });
});

describe("snack view", () => {
  it("shows every snack from spawn to Blub's feet, above the bar", () => {
    for (const { aspect, bar } of [phone, desktop, sideways]) {
      const view = snackView(aspect, bar);
      const ground = groundHeight(0, WANDER.snackZ);
      for (const x of [-SNACK.spawnRange, SNACK.spawnRange]) {
        const top = project(
          view,
          aspect,
          new Vector3(
            x * SNACK_UNIT,
            ground + 1.1 + SNACK.spawnY * SNACK_UNIT,
            WANDER.snackZ,
          ),
        );
        expect(top.y).toBeLessThan(1);
        expect(top.x).toBeGreaterThan(0);
        expect(top.x).toBeLessThan(1);
      }
      const feet = project(
        view,
        aspect,
        new Vector3(0, ground, WANDER.snackZ + CAMERA.footReach),
      );
      expect(feet.y).toBeGreaterThan(bar);
    }
  });
});
