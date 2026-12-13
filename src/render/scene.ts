import { PerspectiveCamera, Scene } from "three";
import { CAMERA, FLOE, PENGUIN, POSES, WORLD_PER_PIXEL } from "../game/config";
import type { Snack } from "../game/snack";
import { createFloe, createSky, createSnow } from "./backdrop";
import type { ExpressionName } from "./expressions";
import { createFace } from "./face";
import { createPenguin } from "./penguin";
import { createPixelRenderer } from "./pixelate";
import { poseAt } from "./pose";
import { createSnackLayer } from "./snackLayer";
import { PIXEL } from "./sprites";

export function createScene(canvas: HTMLCanvasElement, reducedMotion: boolean) {
  const renderer = createPixelRenderer(canvas);
  const scene = new Scene();
  const sky = createSky();
  scene.background = sky;
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 100);
  camera.position.set(0, CAMERA.height, CAMERA.distance);
  camera.lookAt(0, 0, 0);

  const penguin = createPenguin();
  const face = createFace();
  const floe = createFloe();
  const snow = reducedMotion ? null : createSnow();
  const snacks = createSnackLayer();
  scene.add(floe.mesh, penguin.group, face.group, snacks.group);
  if (snow) scene.add(snow.points);

  let current: ExpressionName | null = null;
  let since = 0;

  return {
    /** `game` slides Blub and draws the falling snacks. */
    render(
      timeMs: number,
      name: ExpressionName,
      game?: { x: number; snacks: readonly Snack[] } | null,
    ) {
      if (name !== current) {
        current = name;
        since = timeMs;
        face.show(name);
      }
      // Reduced motion: every expression holds its base pose.
      const t = reducedMotion ? 0 : timeMs - since;
      const pose = poseAt(POSES[name], t);
      const [sx, sy] = pose.scale;
      const lying = Math.abs(pose.roll) > 1;
      // Upright, squash pivots on the feet; lying, the side rests on the floe.
      const y = lying
        ? FLOE.top + PENGUIN.radii[0] * sx + PENGUIN.outline
        : pose.y;
      const sink = lying ? 0 : (1 - sy) * FLOE.top;

      // The body and the sprite layer sit at different depths, so the same
      // slide in pixels is a different world distance for each.
      const slide = game?.x ?? 0;
      penguin.group.position.set(pose.x + slide * WORLD_PER_PIXEL, y, 0);
      snacks.update(game?.snacks ?? []);
      penguin.group.rotation.z = pose.roll;
      penguin.body.position.y = sink;
      penguin.body.scale.set(sx, sy, 1);
      penguin.body.rotation.y = pose.turn;
      penguin.flap(pose.lift[0], pose.lift[1]);
      face.update(
        {
          x: pose.x + slide * PIXEL,
          y: y + sink,
          roll: pose.roll,
          turn: pose.turn,
          sy,
        },
        t,
      );
      snow?.update(timeMs);
      renderer.render(scene, camera);
    },
    dispose() {
      sky.dispose();
      floe.dispose();
      snow?.dispose();
      penguin.dispose();
      face.dispose();
      snacks.dispose();
      renderer.dispose();
    },
  };
}
