/** Merged, vertex-coloured pieces for the cozy scenery. */
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COZY, PROP_OUTLINE, type Prop } from "../game/config";
import { seeded, type Spot } from "../game/scenery";
import { groundHeight } from "./wander";

type Triple = readonly [number, number, number];

export const place = (
  position: Triple,
  scale: Triple = [1, 1, 1],
  turn: Triple = [0, 0, 0],
) =>
  new Matrix4().compose(
    new Vector3(...position),
    new Quaternion().setFromEuler(new Euler(...turn)),
    new Vector3(...scale),
  );

/** A copy moved into place, one colour per triangle. */
function piece(
  shape: BufferGeometry,
  color: string | (() => string),
  at: Matrix4,
) {
  const made = shape.index ? shape.toNonIndexed() : shape.clone();
  made.applyMatrix4(at);
  const colors = new Float32Array(made.attributes.position.count * 3);
  const paint = new Color();
  for (let i = 0; i < colors.length; i += 9) {
    paint.set(typeof color === "string" ? color : color());
    for (let v = 0; v < 9; v += 3) paint.toArray(colors, i + v);
  }
  made.setAttribute("color", new BufferAttribute(colors, 3));
  return made;
}

function merge(parts: BufferGeometry[]) {
  const made = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  return made;
}

/** A cone whose lower edge dips in and out, like drawn branches. */
/** `rows` cuts it into small facets, for glitter. */
function skirt(rows = 1) {
  const steps = COZY.fir.points * 2;
  const cone = new ConeGeometry(1, 1, steps, rows);
  const at = cone.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    if (at.getY(i) > -0.49 || Math.hypot(x, z) < 0.5) continue;
    const step = Math.round((Math.atan2(x, z) / (Math.PI * 2)) * steps);
    if (Math.abs(step) % 2) at.setXYZ(i, x * 0.8, -0.38, z * 0.8);
  }
  return cone;
}

export interface Glint {
  x: number;
  y: number;
  z: number;
  size: number;
}

/**
 * Every tree and gift as one solid and one outline geometry, plus where their
 * gold dots and stars go. `front` is the angle the camera looks from.
 */
export function stillLife(
  trees: readonly Prop[],
  gifts: readonly Spot[],
  front: number,
) {
  const { fir } = COZY;
  const solid: BufferGeometry[] = [];
  const hull: BufferGeometry[] = [];
  const dots: Glint[] = [];
  const stars: Glint[] = [];
  const cone = skirt();
  const sparkly = skirt(COZY.fir.glitterRows);
  const trunk = new CylinderGeometry(1, 1.2, 1, 8);
  const box = new BoxGeometry(1, 1, 1);
  const loop = new TorusGeometry(1, 0.35, 6, 12);
  const rand = seeded(23);

  const add = (
    shape: BufferGeometry,
    color: string | (() => string),
    position: Triple,
    scale: Triple,
    turn: Triple = [0, 0, 0],
    lined = true,
  ) => {
    solid.push(piece(shape, color, place(position, scale, turn)));
    if (!lined) return;
    const [x, y, z] = scale;
    const grown: Triple = [
      x + PROP_OUTLINE,
      y + PROP_OUTLINE,
      z + PROP_OUTLINE,
    ];
    hull.push(piece(shape, fir.line, place(position, grown, turn)));
  };

  for (const { kind, x, z, radius: r } of trees) {
    const gold = kind === "goldfir";
    const tall = gold ? 1.55 : 0.55 + r;
    const floor = groundHeight(x, z) - 0.08;
    const glitter = () => {
      const roll = rand();
      return roll < 0.18 ? fir.glint : roll < 0.45 ? fir.shade : fir.gold;
    };
    add(
      trunk,
      fir.trunk,
      [x, floor + 0.2 * tall, z],
      [r * 0.2, 0.45 * tall, r * 0.2],
    );
    // Width, height and the middle of each tier.
    const tiers = [
      [1.2, 0.95, 0.82, fir.dark],
      [0.95, 0.9, 1.35, fir.blue],
      [0.68, 0.85, 1.86, fir.light],
    ] as const;
    for (const [width, height, middle, color] of tiers) {
      const y = floor + middle * tall;
      add(
        gold ? sparkly : cone,
        gold ? glitter : color,
        [x, y, z],
        [width * r, height * tall, width * r],
      );
      for (let i = 0; i < fir.ornaments / 3; i++) {
        const angle = front + ((i + rand()) / (fir.ornaments / 3) - 0.5) * 2.6;
        const up = 0.12 + rand() * 0.4;
        const out = width * r * (1 - up) * 1.04;
        dots.push({
          x: x + Math.sin(angle) * out,
          y: y + (up - 0.5) * height * tall,
          z: z + Math.cos(angle) * out,
          size: 0.045,
        });
      }
    }
    stars.push({ x, y: floor + 2.38 * tall, z, size: gold ? 0.3 : 0.17 });
  }

  gifts.forEach(({ x, z, a, b }, i) => {
    const size = 0.2 + a * 0.12;
    const floor = groundHeight(x, z) - 0.02;
    const turn: Triple = [0, front + (b - 0.5), 0];
    const at = place([x, floor + size / 2, z], [1, 1, 1], turn);
    add(
      box,
      i % 2 ? COZY.gift : COZY.giftCream,
      [x, floor + size / 2, z],
      [size, size, size],
      turn,
    );
    for (const scale of [
      [size * 0.18, size * 1.04, size * 1.04],
      [size * 1.04, size * 1.04, size * 0.18],
    ] as const)
      solid.push(
        piece(box, COZY.ribbon, at.clone().multiply(place([0, 0, 0], scale))),
      );
    for (const side of [-1, 1])
      solid.push(
        piece(
          loop,
          COZY.ribbon,
          at
            .clone()
            .multiply(
              place(
                [side * size * 0.16, size * 0.62, 0],
                [size * 0.16, size * 0.11, size * 0.16],
                [0, 0, side * 0.4],
              ),
            ),
        ),
      );
  });

  const made = { solid: merge(solid), hull: merge(hull), dots, stars };
  for (const shape of [cone, sparkly, trunk, box, loop]) shape.dispose();
  return made;
}

/** Stem, two leaves, a ring of petals and a yellow heart; its foot at 0. */
export function daisy() {
  const ball = new SphereGeometry(1, 8, 6);
  const stem = new CylinderGeometry(1, 1, 1, 5);
  const parts = [
    piece(stem, COZY.leaf, place([0, 0.17, 0], [0.018, 0.34, 0.018])),
    piece(
      ball,
      COZY.leaf,
      place([-0.07, 0.11, 0], [0.09, 0.028, 0.035], [0, 0, -0.6]),
    ),
    piece(
      ball,
      COZY.leaf,
      place([0.07, 0.17, 0], [0.09, 0.028, 0.035], [0, 0, 0.6]),
    ),
    piece(ball, COZY.heart, place([0, 0.38, 0.035], [0.05, 0.05, 0.035])),
  ];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    parts.push(
      piece(
        ball,
        COZY.petal,
        place(
          [Math.cos(angle) * 0.085, 0.38 + Math.sin(angle) * 0.085, 0],
          [0.07, 0.033, 0.025],
          [0, 0, angle],
        ),
      ),
    );
  }
  ball.dispose();
  stem.dispose();
  return merge(parts);
}

/** A flat five-pointed star, one unit across each way from its middle. */
export function star() {
  const outline = new Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const reach = i % 2 ? 0.45 : 1;
    outline[i ? "lineTo" : "moveTo"](
      Math.cos(angle) * reach,
      Math.sin(angle) * reach,
    );
  }
  return new ExtrudeGeometry(outline, {
    depth: 0.25,
    bevelEnabled: false,
  }).translate(0, 0, -0.125);
}
