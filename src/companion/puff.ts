/** The little cloud of snow from a sneeze. */
import {
  CanvasTexture,
  Group,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { COLORS } from "../game/config";
import type { Bin } from "../render/materials";

/** Where each flake ends up, from the beak. */
const FLAKES = [
  [-1.2, -0.3, 0.34],
  [-0.55, -0.75, 0.24],
  [0, -0.6, 0.4],
  [0.6, -0.8, 0.28],
  [1.2, -0.25, 0.32],
] as const;

export function createPuff(bin: Bin) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.snow;
    ctx.strokeStyle = COLORS.ice;
    ctx.lineWidth = 6;
    ctx.fill();
    ctx.stroke();
  }
  const map = bin.own(new CanvasTexture(canvas));
  map.colorSpace = SRGBColorSpace;
  const material = bin.own(new SpriteMaterial({ map, depthTest: false }));
  const group = new Group();
  group.add(...FLAKES.map(() => new Sprite(material)));

  return {
    group,
    /** `progress` 0 to 1, or null to hide it. */
    update(progress: number | null) {
      group.visible = progress !== null;
      if (progress === null) return;
      const spread = 1 - (1 - progress) ** 2;
      material.opacity = 1 - progress;
      FLAKES.forEach(([x, y, size], i) => {
        group.children[i].position.set(x * spread, y * spread, 0);
        group.children[i].scale.setScalar(size * (0.5 + spread / 2));
      });
    },
  };
}
