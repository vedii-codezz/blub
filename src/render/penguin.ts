import {
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  SphereGeometry,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
} from "three";
import { COLORS, PENGUIN } from "../game/config";
import { outlined, type Bin, type Paint } from "./materials";

type Triple = readonly [number, number, number];

const inEllipse = (
  x: number,
  y: number,
  [cx, cy, rx, ry]: readonly [number, number, number, number],
) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** Palette colour at a point on the unit sphere (+z is the front). */
export function bodyColor(x: number, y: number, z: number): string {
  if (z > 0) {
    if (inEllipse(x, y, [0, -0.48, 0.48, 0.36])) return COLORS.belly;
    if (
      inEllipse(x, y, [-0.32, 0.16, 0.45, 0.48]) ||
      inEllipse(x, y, [0.32, 0.16, 0.45, 0.48]) ||
      inEllipse(x, y, [0, -0.28, 0.78, 0.66])
    )
      return COLORS.white;
  }
  if (inEllipse(x, y, [-0.45, 0.68, 0.3, 0.2])) return COLORS.backLight;
  return y < -0.35 ? COLORS.backDark : COLORS.back;
}

const rgba = (hex: string) => {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255, 255];
};

/** Equirectangular texture matching SphereGeometry's UVs. */
function bodyTexture(): DataTexture {
  const [width, height] = PENGUIN.textureSize;
  const data = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const theta = (1 - (row + 0.5) / height) * Math.PI;
    for (let col = 0; col < width; col++) {
      const phi = ((col + 0.5) / width) * Math.PI * 2;
      const hex = bodyColor(
        -Math.cos(phi) * Math.sin(theta),
        Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
      );
      data.set(rgba(hex), (row * width + col) * 4);
    }
  }
  const texture = new DataTexture(data, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Narrows the top and widens the bottom of a unit sphere (or part of one). */
export function taper<T extends BufferGeometry>(geometry: T): T {
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const widen = 1 - PENGUIN.taper * points.getY(i);
    points.setX(i, points.getX(i) * widen);
    points.setZ(i, points.getZ(i) * widen);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createPenguin(bin: Bin, paint: Paint) {
  const sphere = () =>
    bin.own(
      new SphereGeometry(1, PENGUIN.widthSegments, PENGUIN.heightSegments),
    );
  const part = (geometry: BufferGeometry, material: Material, radii: Triple) =>
    outlined(geometry, material, paint.ink, radii, PENGUIN.outline);

  const group = new Group();
  const tilt = new Group();
  const body = new Group();
  group.add(tilt);
  tilt.add(body);
  const skin = paint.toon({ map: bin.own(bodyTexture()) });
  const trunk: Mesh = part(taper(sphere()), skin, PENGUIN.radii);
  body.add(trunk);

  const limb = sphere();
  const flipperColor = paint.color(COLORS.backDark);
  const footColor = paint.color(COLORS.yellow);
  const { flipper, foot } = PENGUIN;
  const soles: Mesh[] = [];
  const flippers = [-1, 1].map((side) => {
    const shoulder = new Group();
    const [x, y, z] = flipper.shoulder;
    shoulder.position.set(side * x, y, z);
    const nub = part(limb, flipperColor, flipper.radii);
    nub.position.y = -flipper.radii[1] * 0.7;
    shoulder.add(nub);

    const sole = part(limb, footColor, foot.radii);
    const [fx, fy, fz] = foot.position;
    sole.position.set(side * fx, fy, fz);
    body.add(shoulder, sole);
    soles.push(sole);
    return { side, shoulder };
  });

  /** Raises the flippers, in radians. */
  const flap = (left: number, right: number) => {
    for (const { side, shoulder } of flippers)
      shoulder.rotation.z = side * (flipper.spread + (side < 0 ? left : right));
  };
  flap(0, 0);

  /** Feet: hanging (0 to 1), and each one's lift and reach, [left, right]. */
  const feet = (
    dangle: number,
    lift: readonly [number, number],
    reach: readonly [number, number],
  ) => {
    soles.forEach((sole, i) => {
      const [, y, z] = foot.position;
      sole.position.y = y - dangle * 0.18 + lift[i];
      sole.position.z = z + reach[i];
      // Toes drop as a foot leaves the floor.
      sole.rotation.x = dangle * 0.9 + lift[i] * 2;
    });
  };

  /** Swings the flippers fore and aft, against each other. Radians. */
  const paddle = (angle: number) => {
    for (const { side, shoulder } of flippers) {
      shoulder.rotation.x = side * angle;
      // The shoulder travels too, or the swing hides against the dark back.
      shoulder.position.z =
        flipper.shoulder[2] - Math.sin(side * angle) * flipper.reach;
    }
  };

  /** `trunk` is where the face decal goes: it shares the body's shape. */
  return { group, tilt, body, trunk, flap, feet, paddle };
}
