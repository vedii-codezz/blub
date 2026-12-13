/** Where the camera sits. Pure: no DOM, no renderer. */
import { Vector3 } from "three";
import { CAMERA, WANDER } from "../game/config";
import { groundHeight, type Point } from "./wander";

export interface View {
  position: Vector3;
  target: Vector3;
  fov: number;
}

export const lens = (aspect: number) =>
  aspect < 1 ? CAMERA.portrait : CAMERA.landscape;

const tanHalf = (fov: number) => Math.tan((fov * Math.PI) / 360);

/** Far enough that Blub fills the lens's share of the screen height. */
const followDistance = (aspect: number) => {
  const { fov, share } = lens(aspect);
  return CAMERA.blubHeight / (2 * share * tanHalf(fov));
};

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

const sin = Math.sin(CAMERA.yaw);
const cos = Math.cos(CAMERA.yaw);

/**
 * The spot the camera follows. It trails Blub softly and only so far, but
 * never lets Blub leave the sides or come too close. No `previous` snaps.
 */
export function followFocus(
  previous: Point | null,
  blub: Point,
  aspect: number,
  frameMs: number,
): Point {
  const { amount, side, depth, easeMs, blubHalfWidth } = CAMERA.follow;
  const { fov, closer } = lens(aspect);
  // Sideways and towards-the-camera parts of a ground position.
  const sideways = (p: Point) => p.x * cos - p.z * sin;
  const toward = (p: Point) => p.x * sin + p.z * cos;
  const a = sideways(blub);
  const b = toward(blub);

  let across = clamp(a * amount, -side, side);
  let near = clamp(b * amount, -depth, depth);
  if (previous) {
    const k = 1 - Math.exp(-frameMs / easeMs);
    across = sideways(previous) + (across - sideways(previous)) * k;
    near = toward(previous) + (near - toward(previous)) * k;
  }
  near = Math.max(near, b - closer);
  const away = followDistance(aspect) * Math.cos(CAMERA.pitch) - (b - near);
  const room = Math.max(0, away * tanHalf(fov) * aspect - blubHalfWidth);
  across = clamp(across, a - room, a + room);
  return { x: across * cos + near * sin, z: near * cos - across * sin };
}

/**
 * Looks at `spot` from `distance` away. The look-at height is chosen so feet
 * standing `ahead` of the spot sit just above the action bar, which covers the
 * bottom `bar` share of the screen.
 */
function viewOf(
  spot: Point,
  yaw: number,
  distance: number,
  ahead: number,
  fov: number,
  bar: number,
): View {
  const { pitch, barGap, footReach, maxFeet } = CAMERA;
  const toes = ahead + footReach;
  const feet = Math.min(bar + barGap, maxFeet);
  const below = pitch + Math.atan((1 - 2 * feet) * tanHalf(fov));
  const height =
    (distance * Math.cos(pitch) - toes) * Math.tan(below) -
    distance * Math.sin(pitch);
  // The snow falls away towards the rim, so measure from where the feet are.
  const floor = groundHeight(
    spot.x + Math.sin(yaw) * toes,
    spot.z + Math.cos(yaw) * toes,
  );
  const target = new Vector3(spot.x, floor + height, spot.z);
  const position = new Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  )
    .multiplyScalar(distance)
    .add(target);
  return { position, target, fov };
}

export const followView = (focus: Point, aspect: number, bar: number) => {
  const { fov, closer } = lens(aspect);
  return viewOf(focus, CAMERA.yaw, followDistance(aspect), closer, fov, bar);
};

/** Head-on, so snacks and the slide read straight across. */
export function snackView(aspect: number, bar: number): View {
  const { fov } = lens(aspect);
  const { height, halfWidth } = CAMERA.snack;
  const tan = tanHalf(fov);
  const distance = Math.max(
    height / (2 * (1 - bar - 2 * CAMERA.barGap) * tan),
    halfWidth / (tan * aspect),
  );
  return viewOf({ x: 0, z: WANDER.snackZ }, 0, distance, 0, fov, bar);
}
