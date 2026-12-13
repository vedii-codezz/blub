import {
  CanvasTexture,
  NearestFilter,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { BLOB, COLORS, FACE } from "../game/config";

/** Placeholder face drawn in code; real per-mood sprites come in M3. */
function drawFace(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = FACE.textureSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(9, 11, 3, 4); // eyes
  ctx.fillRect(20, 11, 3, 4);
  ctx.fillRect(13, 19, 1, 1); // mouth
  ctx.fillRect(14, 20, 4, 1);
  ctx.fillRect(18, 19, 1, 1);
  ctx.fillStyle = COLORS.blush;
  ctx.fillRect(5, 17, 4, 2);
  ctx.fillRect(23, 17, 4, 2);
  return canvas;
}

export function createFace() {
  const texture = new CanvasTexture(drawFace());
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  const material = new SpriteMaterial({ map: texture });
  const sprite = new Sprite(material);
  sprite.scale.setScalar(FACE.scale);
  sprite.position.z = BLOB.radius + 0.05; // just in front of the blob
  return {
    sprite,
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}
