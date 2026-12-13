import { Group, type CanvasTexture, type Sprite } from "three";
import { FACE_TOP, PENGUIN } from "../game/config";
import {
  composeFace,
  EXPRESSIONS,
  FACE_SIZE,
  type ExpressionName,
} from "./expressions";
import { PIXEL, pixelSprite, pixelTexture, place } from "./sprites";

const names = Object.keys(EXPRESSIONS) as ExpressionName[];

/** The face billboard plus the current expression's particles. */
export function createFace() {
  const faces = new Map<ExpressionName, CanvasTexture>(
    names.map((n) => [n, pixelTexture(composeFace(EXPRESSIONS[n]))]),
  );
  const fxArt = new Map<ExpressionName, CanvasTexture>();
  for (const name of names) {
    const { fx } = EXPRESSIONS[name];
    if (fx) fxArt.set(name, pixelTexture(fx.art));
  }

  const group = new Group();
  const face = pixelSprite(faces.get("happy")!);
  group.add(face.sprite);
  let shown: ExpressionName = "happy";
  let particles: { sprite: Sprite; dispose(): void }[] = [];

  const clear = () => {
    for (const p of particles) {
      group.remove(p.sprite);
      p.dispose();
    }
    particles = [];
  };

  return {
    group,
    show(name: ExpressionName) {
      if (name === shown) return;
      shown = name;
      face.material.map = faces.get(name)!;
      clear();
      const map = fxArt.get(name);
      if (!map) return;
      particles = EXPRESSIONS[name].fx!.at.map(() => {
        const { sprite, material } = pixelSprite(map);
        group.add(sprite);
        return { sprite, dispose: () => material.dispose() };
      });
    },
    /** `body` is the penguin's transform; `t = 0` keeps particles still. */
    update(
      body: { x: number; y: number; roll: number; turn: number; sy: number },
      t: number,
    ) {
      // The face keeps its size: only its centre follows the body.
      const up = FACE_TOP * body.sy - (FACE_SIZE / 2) * PIXEL;
      const side = Math.sin(body.turn) * PENGUIN.radii[2];
      // Billboards ignore parent rotation; a quarter turn keeps texels square.
      face.material.rotation = Math.abs(body.roll) > 1 ? Math.PI / 2 : 0;
      place(
        face.sprite,
        body.x + side - Math.sin(body.roll) * up,
        body.y + Math.cos(body.roll) * up,
      );
      const { fx } = EXPRESSIONS[shown];
      particles.forEach(({ sprite }, i) => {
        if (!fx) return;
        const step = t ? (t / fx.ms + i / particles.length) % 1 : 0;
        const [x, y] = fx.at[i];
        place(
          sprite,
          (x + fx.drift[0] * step) * PIXEL,
          (y + fx.drift[1] * step) * PIXEL,
        );
      });
    },
    dispose() {
      clear();
      face.material.dispose();
      for (const map of [...faces.values(), ...fxArt.values()]) map.dispose();
    },
  };
}
