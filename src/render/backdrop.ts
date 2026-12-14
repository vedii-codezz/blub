/** The paper in front of the sky gradient: grain and faint winter prints. */
import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { CAMERA, COZY } from "../game/config";
import { seeded } from "../game/scenery";
import type { Bin } from "./materials";

type Draw = (g: CanvasRenderingContext2D, size: number) => void;

const flake: Draw = (g, r) => {
  g.lineWidth = r * 0.12;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * Math.PI) / 3);
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    for (const side of [-1, 1]) {
      g.moveTo(0, -r * 0.55);
      g.lineTo(side * r * 0.28, -r * 0.8);
    }
    g.stroke();
    g.beginPath();
    g.restore();
  }
};

/** A soft fir: three rounded tiers on a short trunk. */
const tree: Draw = (g, r) => {
  for (const [top, width] of [
    [-r, 0.45],
    [-r * 0.55, 0.62],
    [-r * 0.1, 0.8],
  ]) {
    g.beginPath();
    g.moveTo(0, top);
    g.quadraticCurveTo(
      width * r * 0.3,
      top + r * 0.4,
      width * r,
      top + r * 0.7,
    );
    g.quadraticCurveTo(0, top + r * 0.55, -width * r, top + r * 0.7);
    g.quadraticCurveTo(-width * r * 0.3, top + r * 0.4, 0, top);
    g.fill();
  }
  g.fillRect(-r * 0.07, r * 0.5, r * 0.14, r * 0.3);
};

/** A stem with paired leaves. */
const sprig: Draw = (g, r) => {
  g.lineWidth = r * 0.07;
  g.beginPath();
  g.moveTo(0, r);
  g.quadraticCurveTo(r * 0.2, 0, 0, -r);
  g.stroke();
  for (const y of [-0.55, -0.1, 0.35])
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(
        side * r * 0.3,
        r * y,
        r * 0.28,
        r * 0.11,
        side * -0.7,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
};

const dot: Draw = (g, r) => {
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
};

/** A square that repeats without seams. */
function paper() {
  const b = COZY.backdrop;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = b.size;
  const g = canvas.getContext("2d")!;
  const rand = seeded(5);

  const stamp = (
    count: number,
    draw: Draw,
    color: string,
    alpha: number,
    [min, max]: [number, number],
    tilt = 0,
  ) => {
    // One cell of a jittered grid each, so prints don't bunch up.
    const cells = Math.ceil(Math.sqrt(count));
    for (let i = 0; i < count; i++) {
      const x = (((i % cells) + rand()) / cells) * b.size;
      const y = ((Math.floor(i / cells) + rand()) / cells) * b.size;
      const size = min + rand() * (max - min);
      const turn = (rand() - 0.5) * tilt;
      // Again across each edge, so the tile wraps.
      for (const dx of [-b.size, 0, b.size])
        for (const dy of [-b.size, 0, b.size]) {
          g.save();
          g.translate(x + dx, y + dy);
          g.rotate(turn);
          g.globalAlpha = alpha;
          g.fillStyle = g.strokeStyle = color;
          draw(g, size);
          g.restore();
        }
    }
  };

  for (const [color, alpha] of [
    [b.light, 0.16],
    [b.dark, 0.09],
  ] as const) {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    for (let i = 0; i < b.grain; i++)
      g.fillRect(rand() * b.size, rand() * b.size, 2, 2);
  }
  stamp(b.trees, tree, b.tree, 0.42, [50, 95]);
  stamp(b.sprigs, sprig, b.sprig, 0.28, [28, 46], 2.4);
  stamp(b.flakes, flake, b.flake, 0.5, [14, 30], 1);
  stamp(b.flakes / 2, flake, b.flakeShade, 0.3, [12, 24], 1);
  stamp(b.specks, dot, b.speck, 0.55, [2, 5]);
  return canvas;
}

/** A sheet that stays square to the camera, far behind everything. */
export function createBackdrop(bin: Bin, motion: boolean) {
  const { tiles, drift, parallax } = COZY.backdrop;
  const map = bin.own(new CanvasTexture(paper()));
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  const sheet = new Mesh(
    bin.own(new PlaneGeometry(1, 1)),
    bin.own(
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    ),
  );
  const away = CAMERA.far * 0.9;
  const ahead = new Vector3();
  return {
    mesh: sheet,
    update(timeMs: number, camera: PerspectiveCamera) {
      const height = 2 * away * Math.tan((camera.fov * Math.PI) / 360);
      sheet.scale.set(height * camera.aspect, height, 1);
      camera.getWorldDirection(ahead);
      sheet.position.copy(camera.position).addScaledVector(ahead, away);
      sheet.quaternion.copy(camera.quaternion);
      map.repeat.set(tiles * camera.aspect, tiles);
      if (!motion) return;
      const { x, z } = camera.position;
      const across = x * Math.cos(CAMERA.yaw) - z * Math.sin(CAMERA.yaw);
      map.offset.set(
        ((timeMs / 1000) * drift[0] + across * parallax) % 1,
        ((timeMs / 1000) * drift[1]) % 1,
      );
    },
  };
}
