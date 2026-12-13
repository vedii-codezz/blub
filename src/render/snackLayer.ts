import { Group, type Sprite, type SpriteMaterial } from "three";
import type { Snack } from "../game/snack";
import type { Art } from "./expressions";
import { PIXEL, pixelSprite, pixelTexture, place } from "./sprites";

/** Fish and shrimp. Both 10×6, so one sprite can show either. */
const ART: readonly Art[] = [
  [
    "..KKKK..KK",
    ".KGGGGKKGK",
    "KGKGGGGGK.",
    "KGGGGGGGK.",
    ".KGGGGKKGK",
    "..KKKK..KK",
  ],
  [
    "...KKKK...",
    "..KPPPPK..",
    ".KPKKPPPK.",
    ".KPK.KPPK.",
    "..K..KPK..",
    "......K...",
  ],
];

export function createSnackLayer() {
  const textures = ART.map(pixelTexture);
  const group = new Group();
  const pool: { sprite: Sprite; material: SpriteMaterial }[] = [];

  return {
    group,
    update(snacks: readonly Snack[]) {
      while (pool.length < snacks.length) {
        const made = pixelSprite(textures[0]);
        // Snacks pass in front of Blub's face.
        made.material.depthTest = false;
        made.sprite.renderOrder = 1;
        group.add(made.sprite);
        pool.push(made);
      }
      pool.forEach(({ sprite, material }, i) => {
        const snack = snacks[i];
        sprite.visible = Boolean(snack);
        if (!snack) return;
        material.map = textures[snack.kind];
        place(sprite, snack.x * PIXEL, snack.y * PIXEL);
      });
    },
    dispose() {
      for (const { material } of pool) material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
