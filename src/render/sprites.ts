import {
  CanvasTexture,
  NearestFilter,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { CAMERA, COLORS, PENGUIN, RENDER_SIZE } from "../game/config";
import type { Art } from "./expressions";

const INK: Record<string, string> = {
  K: COLORS.outline,
  W: COLORS.white,
  P: COLORS.cheek,
  Y: COLORS.yellow,
  y: COLORS.yellowDark,
  T: COLORS.tear,
  D: COLORS.smudge,
  g: COLORS.backLight,
  G: COLORS.belly,
  Z: COLORS.ink,
  b: COLORS.bubble,
  C: COLORS.crumb,
};

/** Depth of the sprite layer: just in front of the body. */
export const SPRITE_Z =
  PENGUIN.radii[2] * (1 + PENGUIN.taper) + PENGUIN.outline;
/** World size of one render pixel at that depth. */
export const PIXEL =
  (2 * (CAMERA.distance - SPRITE_Z) * Math.tan((CAMERA.fov * Math.PI) / 360)) /
  RENDER_SIZE;
/** World height that lands on the middle of the screen at that depth. */
const CENTER_Y = (CAMERA.height * SPRITE_Z) / CAMERA.distance;

export function pixelTexture(art: Art): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = art[0].length;
  canvas.height = art.length;
  const ctx = canvas.getContext("2d");
  art.forEach((line, y) => {
    [...line].forEach((char, x) => {
      if (!ctx || !(char in INK)) return;
      ctx.fillStyle = INK[char];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** A sprite with one texel per render pixel. */
export function pixelSprite(map: CanvasTexture) {
  const material = new SpriteMaterial({ map });
  const sprite = new Sprite(material);
  const { width, height } = map.image as HTMLCanvasElement;
  sprite.scale.set(width * PIXEL, height * PIXEL, 1);
  return { sprite, material };
}

/** Places a sprite on whole render pixels, so its texels never shimmer. */
export function place(sprite: Sprite, x: number, y: number) {
  const snap = (v: number) => Math.round(v / PIXEL) * PIXEL;
  sprite.position.set(snap(x), CENTER_Y + snap(y - CENTER_Y), SPRITE_Z);
}
