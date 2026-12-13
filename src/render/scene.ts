import { Color, PerspectiveCamera, Scene } from "three";
import { CAMERA, COLORS, WADDLE } from "../game/config";
import { createFace } from "./face";
import { createPenguin } from "./penguin";
import { createPixelRenderer } from "./pixelate";

export function createScene(canvas: HTMLCanvasElement, reducedMotion: boolean) {
  const renderer = createPixelRenderer(canvas);
  const scene = new Scene();
  scene.background = new Color(COLORS.background);
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 100);
  camera.position.set(0, CAMERA.height, CAMERA.distance);
  camera.lookAt(0, 0, 0);

  const penguin = createPenguin();
  const face = createFace();
  // The face is a billboard: it follows the bob but stays upright and crisp.
  penguin.group.add(face.sprite);
  scene.add(penguin.group);

  return {
    render(timeMs: number) {
      // Reduced motion: Blub stands still.
      if (!reducedMotion) {
        const phase = (timeMs / WADDLE.periodMs) * Math.PI * 2;
        penguin.group.rotation.z = Math.sin(phase) * WADDLE.roll;
        penguin.group.position.y = Math.abs(Math.sin(phase)) * WADDLE.height;
        penguin.flap(
          Math.max(Math.sin(phase * WADDLE.flapRate), 0) * WADDLE.flipper,
        );
      }
      renderer.render(scene, camera);
    },
    dispose() {
      penguin.dispose();
      face.dispose();
      renderer.dispose();
    },
  };
}
