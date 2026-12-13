import {
  AmbientLight,
  Color,
  DirectionalLight,
  PerspectiveCamera,
  Scene,
} from "three";
import { BOB, CAMERA, COLORS, LIGHT } from "../game/config";
import { createBlob } from "./blob";
import { createFace } from "./face";
import { createPixelRenderer } from "./pixelate";

export function createScene(canvas: HTMLCanvasElement, reducedMotion: boolean) {
  const renderer = createPixelRenderer(canvas);
  const scene = new Scene();
  scene.background = new Color(COLORS.background);
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 100);
  camera.position.set(0, CAMERA.height, CAMERA.distance);
  camera.lookAt(0, 0, 0);

  const sun = new DirectionalLight(COLORS.light, LIGHT.directional);
  sun.position.set(...LIGHT.position);
  const blob = createBlob();
  const face = createFace();
  scene.add(
    new AmbientLight(COLORS.light, LIGHT.ambient),
    sun,
    blob.mesh,
    face.sprite,
  );

  const height = reducedMotion ? BOB.reducedHeight : BOB.height;

  return {
    render(timeMs: number) {
      const y = Math.sin((timeMs / BOB.periodMs) * Math.PI * 2) * height;
      blob.mesh.position.y = face.sprite.position.y = y;
      renderer.render(scene, camera);
    },
    dispose() {
      blob.dispose();
      face.dispose();
      renderer.dispose();
    },
  };
}
