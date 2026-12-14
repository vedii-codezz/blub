/**
 * The toys, built from a few shared shapes and only when first shown. Positions
 * are world units from Blub's body centre.
 */
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  Group,
  OctahedronGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { COLORS, PROP_OUTLINE, TOY_COLORS, TOYS } from "../game/config";
import type { HatStyle, ToyKind } from "../game/toys";
import { outlined, type Bin, type Paint } from "./materials";

type Triple = [number, number, number];

/** Grey rows of "print" on white. */
function print(bin: Bin) {
  const { white: w, belly: b, backLight: d } = COLORS;
  const rows = [w, w, b, w, w, b, w, w, b, w, d, w];
  const data = new Uint8Array(
    rows.flatMap((hex) => {
      const value = parseInt(hex.slice(1), 16);
      return [value >> 16, (value >> 8) & 255, value & 255, 255];
    }),
  );
  const texture = bin.own(new DataTexture(data, 1, rows.length));
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createToys(bin: Bin, paint: Paint) {
  const ball = bin.own(new SphereGeometry(1, 16, 12));
  const dome = bin.own(
    new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  );
  const tube = bin.own(new CylinderGeometry(1, 1, 1, 16));
  const cone = bin.own(new ConeGeometry(1, 1, 16));
  const ring = bin.own(new TorusGeometry(1, 0.14, 8, 24));
  const box = bin.own(new BoxGeometry(1, 1, 1));
  const gem = bin.own(new OctahedronGeometry(1));
  const colors = new Map<string, Material>();
  const color = (hex: string) =>
    colors.get(hex) ?? colors.set(hex, paint.color(hex)).get(hex)!;
  let paper: Material | null = null;

  /** One mesh. Only the bigger parts get an outline and a shadow. */
  const part = (
    into: Group,
    geometry: BufferGeometry,
    material: string | Material,
    scale: Triple,
    position: Triple,
    lined = false,
  ) => {
    const mesh = outlined(
      geometry,
      typeof material === "string" ? color(material) : material,
      paint.ink,
      scale,
      lined ? PROP_OUTLINE : 0,
    );
    mesh.castShadow = lined;
    mesh.position.set(...position);
    into.add(mesh);
    return mesh;
  };
  /** A thin stick between two points. */
  const rod = (into: Group, from: Triple, to: Triple, hex: string) => {
    const a = new Vector3(...from);
    const along = new Vector3(...to).sub(a);
    const mesh = part(into, tube, hex, [0.02, along.length(), 0.02], [0, 0, 0]);
    mesh.position.copy(a).addScaledVector(along, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along.normalize());
  };
  const group = (into: Group, position: Triple = [0, 0, 0]) => {
    const made = new Group();
    made.position.set(...position);
    into.add(made);
    return made;
  };
  const eyes = (into: Group, hex: string, size: number, thick: number) => {
    for (const x of [-0.28, 0.28]) {
      const lens = part(
        into,
        thick ? tube : ring,
        hex,
        [size, thick || size, size],
        [x, 0.21, 0.8],
      );
      if (thick) lens.rotation.x = Math.PI / 2;
    }
    part(into, box, hex, [0.22, 0.03, 0.03], [0, 0.23, 0.82]);
  };

  type Animate = (t: number, still: boolean, hat: HatStyle) => number | void;

  /** Each builder fills `g` and may return how to move it. */
  const build: Record<ToyKind, (g: Group) => Animate | void> = {
    hat(g) {
      const party = group(g);
      part(
        party,
        cone,
        TOY_COLORS.cool,
        [0.28, 0.55, 0.28],
        [0, 1.17, 0],
        true,
      );
      part(party, ball, COLORS.yellow, [0.09, 0.09, 0.09], [0, 1.47, 0], true);
      const beanie = group(g);
      part(
        beanie,
        dome,
        TOY_COLORS.warm,
        [0.58, 0.4, 0.52],
        [0, 0.72, 0],
        true,
      );
      const rim = part(
        beanie,
        ring,
        COLORS.snow,
        [0.57, 0.51, 0.55],
        [0, 0.74, 0],
      );
      rim.rotation.x = Math.PI / 2;
      part(beanie, ball, COLORS.snow, [0.12, 0.12, 0.12], [0, 1.15, 0], true);
      const top = group(g);
      part(top, tube, COLORS.ink, [0.46, 0.06, 0.43], [0, 0.94, 0]);
      part(top, tube, COLORS.ink, [0.29, 0.45, 0.28], [0, 1.18, 0]);
      part(top, tube, COLORS.cheek, [0.3, 0.09, 0.29], [0, 1.02, 0]);
      const styles = { party, beanie, top };
      return (_t, _still, hat) => {
        for (const [name, made] of Object.entries(styles))
          made.visible = name === hat;
      };
    },
    sunglasses(g) {
      eyes(g, COLORS.ink, 0.17, 0.04);
    },
    newspaper(g) {
      eyes(g, COLORS.ink, 0.16, 0);
      const sheets = group(g, [0, -0.5, 1]);
      paper ??= paint.toon({ map: print(bin) });
      for (const side of [-1, 1]) {
        const page = part(
          sheets,
          box,
          paper,
          [0.55, 0.66, 0.02],
          [side * 0.27, 0, 0],
          true,
        );
        page.rotation.y = -side * 0.25;
      }
      const hinge = group(sheets, [0, 0, 0.09]);
      part(hinge, box, paper, [0.52, 0.64, 0.01], [0.27, 0, 0]);
      return (t, still) => {
        sheets.visible = !still;
        // A page turns every few seconds.
        const { pageEveryMs: every, pageFlipMs: flipMs, nodMs } = TOYS.motion;
        const flip = Math.max(((t % every) - (every - flipMs)) / flipMs, 0);
        hinge.visible = flip > 0;
        hinge.rotation.y = -flip * Math.PI;
        // A little head nod.
        return still ? 0 : Math.max(Math.sin(t / nodMs), 0) * 0.05;
      };
    },
    duck(g) {
      const duck = group(g, [0.85, -0.93, 0.75]);
      part(duck, ball, COLORS.yellow, [0.22, 0.16, 0.26], [0, 0, 0], true);
      part(duck, ball, COLORS.yellow, [0.12, 0.12, 0.12], [0, 0.2, 0.12], true);
      part(duck, ball, COLORS.crumb, [0.07, 0.035, 0.09], [0, 0.18, 0.26]);
      for (const x of [-0.06, 0.06])
        part(duck, ball, COLORS.ink, [0.022, 0.026, 0.02], [x, 0.24, 0.22]);
      return (t) => {
        // Squeezed now and then.
        const squeeze =
          Math.max(Math.sin(t / TOYS.motion.squeezeMs), 0) ** 4 * 0.3;
        duck.scale.set(1 + squeeze / 2, 1 - squeeze, 1 + squeeze / 2);
      };
    },
    fish(g) {
      const fish = group(g);
      part(fish, ball, COLORS.ice, [0.24, 0.12, 0.08], [0, 0, 0], true);
      const tail = part(
        fish,
        cone,
        COLORS.ice,
        [0.11, 0.16, 0.05],
        [-0.29, 0, 0],
        true,
      );
      tail.rotation.z = -Math.PI / 2;
      part(fish, ball, COLORS.ink, [0.025, 0.025, 0.02], [0.13, 0.03, 0.08]);
      return (t) => {
        const k = t / TOYS.motion.juggleMs;
        fish.position.set(
          Math.sin(k) * 0.9,
          1.15 + Math.abs(Math.cos(k)) * 0.7,
          0.3,
        );
        fish.rotation.z = k;
      };
    },
    umbrella(g) {
      part(g, dome, TOY_COLORS.warm, [1, 0.45, 1], [0.15, 1.3, 0], true);
      part(g, ball, COLORS.ink, [0.05, 0.08, 0.05], [0.15, 1.78, 0]);
      rod(g, [1.05, -0.2, 0.35], [0.15, 1.5, 0], COLORS.ink);
    },
    scarf(g) {
      // Just round the body at neck height.
      const wrap = part(
        g,
        ring,
        TOY_COLORS.warm,
        [0.92, 0.77, 0.8],
        [0, -0.36, 0],
      );
      wrap.rotation.x = Math.PI / 2;
      const end = part(
        g,
        box,
        TOY_COLORS.warm,
        [0.2, 0.46, 0.07],
        [0.38, -0.66, 0.82],
        true,
      );
      return (t) => {
        end.rotation.z = 0.12 + Math.sin(t / TOYS.motion.scarfMs) * 0.08;
      };
    },
    kite(g) {
      const kite = group(g);
      part(kite, gem, TOY_COLORS.kite, [0.34, 0.46, 0.05], [0, 0, 0], true);
      for (const y of [-0.65, -0.85])
        part(kite, gem, COLORS.yellow, [0.1, 0.06, 0.03], [y / 6, y, 0]);
      const line = group(g);
      rod(line, [1.05, -0.15, 0.2], [1.55, 1.5, 0], COLORS.ink);
      return (t) => {
        const sway = Math.sin(t / TOYS.motion.kiteMs) * 0.1;
        kite.position.set(1.55 + sway, 1.7 + sway / 2, 0);
        kite.rotation.z = -0.25 + sway;
      };
    },
    cocoa(g) {
      const mug = group(g, [0.55, -0.42, 0.95]);
      part(mug, tube, TOY_COLORS.mug, [0.18, 0.3, 0.18], [0, 0, 0], true);
      part(mug, ring, TOY_COLORS.mug, [0.09, 0.09, 0.09], [0.21, 0, 0]);
      part(mug, tube, COLORS.smudge, [0.15, 0.02, 0.15], [0, 0.16, 0]);
      const steam = [0, 1, 2].map(() =>
        part(mug, ball, COLORS.snow, [0.05, 0.05, 0.05], [0, 0, 0]),
      );
      return (t) => {
        steam.forEach((puff, i) => {
          const rise = (t / TOYS.motion.steamMs + i / 3) % 1;
          puff.position.set(Math.sin(rise * 6) * 0.05, 0.22 + rise * 0.4, 0);
          puff.scale.setScalar(0.06 * (1 - rise));
        });
      };
    },
    snowflake(g) {
      const flake = group(g);
      for (let i = 0; i < 3; i++) {
        const arm = part(
          flake,
          box,
          TOY_COLORS.cool,
          [0.3, 0.04, 0.03],
          [0, 0, 0],
        );
        arm.rotation.z = (i * Math.PI) / 3;
      }
      return (t) => {
        // Drifts down and lands on the beak.
        const down = Math.min(t / TOYS.motion.flakeFallMs, 1);
        flake.position.set(
          Math.sin(t / TOYS.motion.flakeSwayMs) * 0.35 * (1 - down),
          1.8 - 1.7 * down,
          0.95,
        );
        flake.rotation.z = (1 - down) * 4;
      };
    },
    ball(g) {
      const toy = group(g);
      const r = TOYS.ball.radius;
      part(toy, ball, TOY_COLORS.warm, [r, r, r], [0, 0, 0], true);
      part(toy, ring, COLORS.snow, [r, r, r], [0, 0, 0]);
      // Whoever plays with it moves `loose`; here it only spins.
      return (t) => {
        toy.rotation.z = t / TOYS.motion.ballSpinMs;
      };
    },
  };

  /** Worn and held things; put it on the body. */
  const worn = new Group();
  /** The ball, which stays upright whatever Blub does. */
  const loose = new Group();
  const made = new Map<ToyKind, { group: Group; animate: Animate | void }>();
  let shown: ToyKind | null = null;

  return {
    worn,
    loose,
    /** The shown toy, for taps: hidden meshes can still be hit by a ray. */
    active: () => (shown ? made.get(shown)!.group : null),
    /** Shows one toy, or none. Returns how far the head should nod. */
    update(
      kind: ToyKind | null,
      t: number,
      still = false,
      hat: HatStyle = "party",
    ) {
      if (kind && !made.has(kind)) {
        const g = group(kind === "ball" ? loose : worn);
        made.set(kind, { group: g, animate: build[kind](g) });
      }
      for (const [name, item] of made) item.group.visible = name === kind;
      shown = kind;
      return (
        (kind && made.get(kind)!.animate?.(still ? 0 : t, still, hat)) || 0
      );
    },
  };
}
