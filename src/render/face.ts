import {
  CanvasTexture,
  NearestFilter,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { CAMERA, COLORS, FACE, PENGUIN, RENDER_SIZE } from "../game/config";

/** Placeholder face drawn in code; real per-mood sprites come in M3. */
function drawFace(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = FACE.width;
  canvas.height = FACE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = COLORS.outline;
  ctx.fillRect(3, 0, 4, 4); // eyes
  ctx.fillRect(13, 0, 4, 4);
  ctx.fillStyle = COLORS.cheek;
  ctx.fillRect(1, 5, 3, 2);
  ctx.fillRect(16, 5, 3, 2);
  ctx.fillStyle = COLORS.yellow;
  ctx.fillRect(8, 4, 4, 1); // beak
  ctx.fillStyle = COLORS.yellowDark;
  ctx.fillRect(8, 5, 4, 1);
  return canvas;
}

export function createFace() {
  const texture = new CanvasTexture(drawFace());
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  const material = new SpriteMaterial({ map: texture });
  const sprite = new Sprite(material);
  const z = PENGUIN.radii[2] * (1 + PENGUIN.taper) + PENGUIN.outline;
  // World size of one render pixel at the sprite's depth: one texel, one pixel.
  const pixel =
    (2 * (CAMERA.distance - z) * Math.tan((CAMERA.fov * Math.PI) / 360)) /
    RENDER_SIZE;
  sprite.scale.set(FACE.width * pixel, FACE.height * pixel, 1);
  sprite.position.set(0, FACE.y, z);
  return {
    sprite,
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}
