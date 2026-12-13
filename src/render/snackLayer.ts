import {
  ConeGeometry,
  Group,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Camera,
} from "three";
import {
  COLORS,
  PENGUIN,
  SNACK_LIFT,
  SNACK_OUTLINE,
  SNACK_UNIT,
  WANDER,
} from "../game/config";
import type { Snack } from "../game/snack";
import { outlined, type Bin, type Paint } from "./materials";
import { groundHeight } from "./wander";

/** Fish and shrimp, each about 10 × 6 snack units. */
export function createSnackLayer(bin: Bin, paint: Paint) {
  const ball = bin.own(new SphereGeometry(1, 16, 12));
  const cone = bin.own(new ConeGeometry(1, 1, 12));
  const arc = bin.own(new TorusGeometry(0.15, 0.075, 10, 20, 4.2));
  const grey = paint.color(COLORS.belly);
  const pink = paint.color(COLORS.cheek);
  const dark = paint.color(COLORS.outline);

  const fish = () => {
    const group = new Group();
    const body = outlined(
      ball,
      grey,
      paint.ink,
      [0.22, 0.15, 0.1],
      SNACK_OUTLINE,
    );
    body.position.x = -0.06;
    const tail = outlined(
      cone,
      grey,
      paint.ink,
      [0.13, 0.2, 0.06],
      SNACK_OUTLINE,
    );
    tail.position.x = 0.23;
    tail.rotation.z = Math.PI / 2;
    const eye = outlined(ball, dark, paint.ink, [0.03, 0.03, 0.03], 0);
    eye.position.set(-0.16, 0.03, 0.1);
    group.add(body, tail, eye);
    return group;
  };
  const shrimp = () => {
    const group = new Group();
    const body = outlined(arc, pink, paint.ink, [1, 1, 1], SNACK_OUTLINE);
    body.rotation.z = -0.5;
    const tail = outlined(
      cone,
      pink,
      paint.ink,
      [0.09, 0.14, 0.05],
      SNACK_OUTLINE,
    );
    tail.position.set(-0.08, -0.17, 0);
    tail.rotation.z = -1.9;
    const eye = outlined(ball, dark, paint.ink, [0.025, 0.025, 0.025], 0);
    eye.position.set(0.12, -0.04, 0.08);
    group.add(body, tail, eye);
    return group;
  };

  const group = new Group();
  const pool: Group[][] = [];
  const point = new Vector3();

  return {
    group,
    update(snacks: readonly Snack[], camera: Camera) {
      while (pool.length < snacks.length) {
        const pair = [fish(), shrimp()];
        group.add(...pair);
        pool.push(pair);
      }
      pool.forEach((pair, i) => {
        const snack = snacks[i];
        pair.forEach((mesh, kind) => (mesh.visible = snack?.kind === kind));
        if (!snack) return;
        point.set(snack.x * SNACK_UNIT, 0, WANDER.snackZ);
        point.y = snackHeight(snack.y);
        // Pulled toward the camera along its line of sight: it passes in front
        // of Blub but stays where the rules say it is on screen.
        const near = 1 - SNACK_LIFT / camera.position.distanceTo(point);
        const mesh = pair[snack.kind];
        mesh.position.lerpVectors(camera.position, point, near);
        mesh.scale.setScalar(near);
      });
    },
  };
}

/** World height of a snack-rules y. */
export const snackHeight = (y: number) =>
  groundHeight(0, WANDER.snackZ) + PENGUIN.standHeight + y * SNACK_UNIT;
