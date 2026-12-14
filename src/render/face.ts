/** Smooth vector-style faces drawn on a canvas, as a decal and particles. */
import {
  CanvasTexture,
  Group,
  Mesh,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { COLORS, SNACK_UNIT } from "../game/config";
import {
  EXPRESSIONS,
  lidded,
  type Expression,
  type ExpressionName,
  type Extra,
  type Eyes,
  type Fx,
  type Mouth,
} from "./expressions";
import type { Bin, Paint } from "./materials";
import { taper } from "./penguin";

/** The part of the body sphere the face is painted on. Radians. */
const PHI = 2.1;
const PHI_START = Math.PI / 2 - PHI / 2;
const THETA_START = Math.PI * 0.2;
const THETA = Math.PI * 0.6;
const WIDTH = 512;
const HEIGHT = Math.round((WIDTH * THETA) / PHI);
/** Canvas pixels per body radius, near the middle. */
const R = WIDTH / PHI;

/** Canvas position of a front point given as x, y on the unit sphere. */
function at(x: number, y: number): [number, number] {
  const theta = Math.acos(y);
  const phi = Math.acos(-x / Math.sin(theta));
  return [
    ((phi - PHI_START) / PHI) * WIDTH,
    ((theta - THETA_START) / THETA) * HEIGHT,
  ];
}

type Ctx = CanvasRenderingContext2D;

function ellipse(
  ctx: Ctx,
  [x, y]: [number, number],
  rx: number,
  ry: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx * R, ry * R, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A round-capped stroke; offsets are in body radii from `[x, y]`. */
function curve(
  ctx: Ctx,
  [x, y]: [number, number],
  [x0, y0, cx, cy, x1, y1]: readonly number[],
  color = COLORS.outline,
  width = 0.035,
) {
  ctx.beginPath();
  ctx.moveTo(x + x0 * R, y + y0 * R);
  ctx.quadraticCurveTo(x + cx * R, y + cy * R, x + x1 * R, y + y1 * R);
  ctx.strokeStyle = color;
  ctx.lineWidth = width * R;
  ctx.lineCap = "round";
  ctx.stroke();
}

function eye(ctx: Ctx, kind: Eyes, side: -1 | 1) {
  const p = at(side * 0.3, 0.22);
  const [x, y] = p;
  const shine = (dx: number, dy: number, r: number) =>
    ellipse(ctx, [x + dx * R, y + dy * R], r, r, COLORS.white);
  const ball = (rx: number, ry: number) =>
    ellipse(ctx, p, rx, ry, COLORS.outline);
  switch (kind) {
    case "sparkly":
      ball(0.11, 0.135);
      shine(-0.035, -0.055, 0.042);
      shine(0.04, 0.05, 0.022);
      break;
    case "open":
      ball(0.11, 0.135);
      shine(-0.03, -0.05, 0.03);
      break;
    case "dot":
      ball(0.065, 0.075);
      shine(-0.018, -0.025, 0.018);
      break;
    case "teary":
      ball(0.11, 0.12);
      shine(-0.035, -0.04, 0.045);
      shine(0.035, 0.045, 0.03);
      curve(ctx, p, [-0.1 * side, -0.2, 0, -0.17, 0.1 * side, -0.13]);
      break;
    case "half":
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - R, y - 0.01 * R, 2 * R, R);
      ctx.clip();
      ball(0.1, 0.11);
      ctx.restore();
      curve(ctx, p, [-0.12, 0, 0, 0, 0.12, 0]);
      break;
    case "heavy":
      // Half-lidded and drooping: a sliver of eye under a sagging lid, with
      // the fold above it, unlike the flat, level lid of "half".
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - R, y + 0.06 * R, 2 * R, R);
      ctx.clip();
      ball(0.095, 0.125);
      ctx.restore();
      curve(ctx, p, [-0.13, 0.01, 0, 0.11, 0.13, 0.01], COLORS.outline, 0.05);
      curve(ctx, p, [-0.1, -0.09, 0, -0.05, 0.1, -0.09], COLORS.outline, 0.022);
      break;
    case "closed":
      curve(ctx, p, [-0.11, 0, 0, 0.11, 0.11, 0]);
      break;
    case "joyful":
      curve(ctx, p, [-0.11, 0.04, 0, -0.12, 0.11, 0.04], COLORS.outline, 0.045);
      break;
  }
}

function mouth(ctx: Ctx, kind: Mouth) {
  const p = at(0, 0.02);
  const [x, y] = p;
  if (kind === "gape") {
    ellipse(ctx, [x, y + 0.07 * R], 0.11, 0.11, COLORS.outline);
    ellipse(ctx, [x, y + 0.14 * R], 0.085, 0.035, COLORS.yellowDark);
  } else {
    ellipse(ctx, [x, y + 0.045 * R], 0.11, 0.055, COLORS.yellowDark);
  }
  ellipse(ctx, [x, y - 0.01 * R], 0.14, 0.065, COLORS.yellow);
  if (kind === "smile")
    curve(ctx, p, [-0.09, 0.14, 0, 0.21, 0.09, 0.14], COLORS.outline, 0.025);
}

const EXTRAS: Record<Extra, (ctx: Ctx) => void> = {
  tear(ctx) {
    const [x, y] = at(-0.34, 0.02);
    ellipse(ctx, [x, y + 0.03 * R], 0.05, 0.06, COLORS.tear);
    curve(ctx, [x, y], [0, -0.07, 0, -0.02, 0, 0.01], COLORS.tear, 0.045);
  },
  rumble(ctx) {
    for (const [x, y] of [
      [-0.22, -0.42],
      [0.04, -0.52],
      [-0.1, -0.62],
    ])
      for (let i = 0; i < 2; i++)
        curve(
          ctx,
          at(x + i * 0.2, y),
          [-0.08, 0, -0.04, -0.07, 0, 0],
          COLORS.backLight,
          0.028,
        );
  },
  smudge(ctx) {
    ctx.globalAlpha = 0.8;
    for (const [x, y, r] of [
      [-0.5, 0.36, 0.09],
      [0.42, -0.34, 0.12],
      [-0.2, -0.56, 0.08],
    ]) {
      ellipse(ctx, at(x, y), r, r * 0.7, COLORS.smudge);
      ellipse(ctx, at(x + 0.08, y - 0.04), r * 0.5, r * 0.45, COLORS.smudge);
    }
    ctx.globalAlpha = 1;
  },
};

function canvasTexture(
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const faceTexture = (
  { mouth: m, bigBlush, extras = [] }: Expression,
  eyes: Eyes,
) =>
  canvasTexture(WIDTH, HEIGHT, (ctx) => {
    const blush = bigBlush ? 0.14 : 0.11;
    for (const side of [-1, 1] as const) {
      ellipse(
        ctx,
        at(side * 0.5, 0.03),
        blush,
        blush * (bigBlush ? 0.75 : 0.6),
        COLORS.cheek,
      );
      eye(ctx, eyes, side);
    }
    mouth(ctx, m);
    for (const extra of extras) EXTRAS[extra](ctx);
  });

/** A particle on a 64×64 canvas, and its width in snack units. */
const PARTICLES: Record<Fx["kind"], [number, (ctx: Ctx) => void]> = {
  zed: [
    7,
    (ctx) => {
      ctx.font = "bold 56px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COLORS.ink;
      ctx.fillText("z", 32, 30);
    },
  ],
  crumb: [
    2.5,
    (ctx) => {
      ctx.beginPath();
      ctx.arc(32, 32, 30, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.crumb;
      ctx.fill();
    },
  ],
  sparkle: [
    5,
    (ctx) => {
      ctx.beginPath();
      ctx.moveTo(32, 2);
      for (const [x, y] of [
        [62, 32],
        [32, 62],
        [2, 32],
        [32, 2],
      ])
        ctx.quadraticCurveTo(32, 32, x, y);
      ctx.fillStyle = COLORS.yellow;
      ctx.strokeStyle = COLORS.yellowDark;
      ctx.lineWidth = 3;
      ctx.fill();
      ctx.stroke();
    },
  ],
  bubble: [
    6,
    (ctx) => {
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.fillStyle = `${COLORS.white}99`;
      ctx.fill();
      ctx.strokeStyle = COLORS.bubble;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(22, 22, 7, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.white;
      ctx.fill();
    },
  ],
};

/**
 * `decal` is a child of the body mesh, so the face turns and lies down with
 * Blub. `particles` stay facing the camera.
 */
export function createFace(bin: Bin, paint: Paint) {
  const faces = new Map(
    (Object.keys(EXPRESSIONS) as ExpressionName[]).map((name) => [
      name,
      bin.own(faceTexture(EXPRESSIONS[name], EXPRESSIONS[name].eyes)),
    ]),
  );
  const geometry = bin.own(
    taper(new SphereGeometry(1, 48, 32, PHI_START, PHI, THETA_START, THETA)),
  );
  const material = paint.toon({
    map: faces.get("happy")!,
    transparent: true,
    depthWrite: false,
  });
  const decal = new Mesh(geometry, material);
  decal.scale.setScalar(1.008);

  const particles = new Group();
  const art = new Map(
    Object.entries(PARTICLES).map(([kind, [size, draw]]) => [
      kind,
      {
        size: size * SNACK_UNIT,
        material: bin.own(
          new SpriteMaterial({ map: bin.own(canvasTexture(64, 64, draw)) }),
        ),
      },
    ]),
  );
  const pool = Array.from({ length: 4 }, () => new Sprite());
  particles.add(...pool);
  let fx: Fx | undefined;
  let current: ExpressionName = "happy";
  let shut: 0 | 1 | 2 = 0;
  /** Blink frames, painted the first time each is needed. */
  const blinks = new Map<string, CanvasTexture>();
  const paintFace = () => {
    const open = EXPRESSIONS[current];
    const eyes = lidded(open.eyes, shut);
    if (eyes === open.eyes) return void (material.map = faces.get(current)!);
    const key = `${current}:${eyes}`;
    let map = blinks.get(key);
    if (!map) blinks.set(key, (map = bin.own(faceTexture(open, eyes))));
    material.map = map;
  };

  const show = (name: ExpressionName) => {
    current = name;
    paintFace();
    fx = EXPRESSIONS[name].fx;
    pool.forEach((sprite, i) => {
      sprite.visible = Boolean(fx && i < fx.at.length);
      if (!fx) return;
      const look = art.get(fx.kind)!;
      sprite.material = look.material;
      sprite.scale.set(look.size, look.size, 1);
    });
  };
  show("happy");

  return {
    decal,
    particles,
    show,
    /** A blink over whatever face is on. */
    lid(next: 0 | 1 | 2) {
      if (next === shut) return;
      shut = next;
      paintFace();
    },
    /** `t = 0` keeps particles still. */
    update(t: number) {
      if (!fx) return;
      const { at: spots, drift, ms } = fx;
      spots.forEach(([x, y], i) => {
        const step = t ? (t / ms + i / spots.length) % 1 : 0;
        pool[i].position.set(
          (x + drift[0] * step) * SNACK_UNIT,
          (y + drift[1] * step) * SNACK_UNIT,
          1.2, // In front of the body.
        );
      });
    },
  };
}
