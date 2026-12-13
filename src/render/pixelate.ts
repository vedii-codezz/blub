import { WebGLRenderer } from "three";
import { RENDER_SIZE } from "../game/config";

/** The drawing buffer is the low-res target; CSS scales it up nearest-neighbor. */
export function createPixelRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1);
  renderer.setSize(RENDER_SIZE, RENDER_SIZE, false);
  return renderer;
}
