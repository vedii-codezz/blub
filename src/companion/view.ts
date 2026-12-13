/** Blub alone on a small transparent canvas. */
import {
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import {
  CAMERA,
  COLORS,
  COMPANION,
  LIGHT,
  MAX_PIXEL_RATIO,
  SKY,
} from "../game/config";
import { posePenguin, type Stance } from "../render/animate";
import { createFace } from "../render/face";
import { createBin, createPaint } from "../render/materials";
import { createPenguin } from "../render/penguin";

export type Look = Pick<
  Stance,
  "name" | "t" | "heading" | "stride" | "lean" | "raise" | "squat"
>;

/** `size` is Blub's standing height in CSS pixels. */
export function createView(canvas: HTMLCanvasElement, size: number) {
  const bin = createBin();
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const paint = createPaint(bin);

  // World units across the square canvas, and below the feet.
  const span = CAMERA.blubHeight * COMPANION.canvas;
  const pad = CAMERA.blubHeight * COMPANION.floorPad;
  const camera = new OrthographicCamera(
    -span / 2,
    span / 2,
    span / 2,
    -span / 2,
    0.1,
    40,
  );
  const middle = span / 2 - pad;
  camera.position.set(
    0,
    middle + Math.sin(COMPANION.pitch) * 10,
    Math.cos(COMPANION.pitch) * 10,
  );
  camera.lookAt(0, middle, 0);

  const scene = new Scene();
  const sun = new DirectionalLight(COLORS.white, LIGHT.sun);
  sun.position.set(...LIGHT.sunPosition);
  scene.add(sun, new HemisphereLight(COLORS.snow, SKY[1], LIGHT.hemisphere));
  const penguin = createPenguin(bin, paint);
  const face = createFace(bin, paint);
  penguin.trunk.add(face.decal);
  scene.add(penguin.group, face.particles);
  face.particles.quaternion.copy(camera.quaternion);

  let shown = "";
  let ratio = 0;

  return {
    render(look: Look) {
      const wanted = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
      if (wanted !== ratio) {
        ratio = wanted;
        renderer.setPixelRatio(ratio);
        renderer.setSize(
          size * COMPANION.canvas,
          size * COMPANION.canvas,
          false,
        );
      }
      if (look.name !== shown) {
        shown = look.name;
        face.show(look.name);
      }
      posePenguin(penguin, { ...look, x: 0, floor: 0, z: 0, hop: 0 });
      face.particles.position.copy(penguin.group.position);
      face.update(look.t);
      renderer.render(scene, camera);
    },
    dispose() {
      bin.dispose();
      renderer.dispose();
      // Frees the context at once: pages are limited in how many they get.
      renderer.forceContextLoss();
    },
  };
}
