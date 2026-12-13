import {
  BackSide,
  DataTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  SphereGeometry,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
} from "three";
import { COLORS, PENGUIN } from "../game/config";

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
  if (x < -0.25 && y > 0.6) return COLORS.backLight;
  return y < -0.35 ? COLORS.backDark : COLORS.back;
}

export const rgb = (hex: string) => {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255, 255];
};

/** A scaled mesh with a slightly bigger inside-out hull as its outline. */
export function outlined(
  geometry: BufferGeometry,
  material: Material | Material[],
  outline: Material,
  [x, y, z]: Triple,
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.scale.set(x, y, z);
  const hull = new Mesh(geometry, outline);
  const o = PENGUIN.outline;
  hull.scale.set((x + o) / x, (y + o) / y, (z + o) / z);
  mesh.add(hull);
  return mesh;
}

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
      data.set(rgb(hex), (row * width + col) * 4);
    }
  }
  const texture = new DataTexture(data, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createPenguin() {
  const owned: (BufferGeometry | Material | DataTexture)[] = [];
  const own = <T extends BufferGeometry | Material | DataTexture>(item: T) => {
    owned.push(item);
    return item;
  };
  const flat = (color: string) => own(new MeshBasicMaterial({ color }));

  const sphere = () =>
    own(new SphereGeometry(1, PENGUIN.widthSegments, PENGUIN.heightSegments));
  const bodyGeometry = sphere();
  const points = bodyGeometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const widen = 1 - PENGUIN.taper * points.getY(i);
    points.setX(i, points.getX(i) * widen);
    points.setZ(i, points.getZ(i) * widen);
  }
  const limbGeometry = sphere();

  const outline = own(
    new MeshBasicMaterial({ color: COLORS.outline, side: BackSide }),
  );
  const part = (geometry: BufferGeometry, material: Material, radii: Triple) =>
    outlined(geometry, material, outline, radii);

  const group = new Group();
  const body = new Group();
  group.add(body);
  const skin = own(new MeshBasicMaterial({ map: own(bodyTexture()) }));
  body.add(part(bodyGeometry, skin, PENGUIN.radii));

  const flipperColor = flat(COLORS.backDark);
  const footColor = flat(COLORS.yellow);
  const { flipper, foot } = PENGUIN;
  const flippers = [-1, 1].map((side) => {
    const shoulder = new Group();
    const [x, y, z] = flipper.shoulder;
    shoulder.position.set(side * x, y, z);
    const nub = part(limbGeometry, flipperColor, flipper.radii);
    nub.position.y = -flipper.radii[1] * 0.7;
    shoulder.add(nub);

    const feet = part(limbGeometry, footColor, foot.radii);
    const [fx, fy, fz] = foot.position;
    feet.position.set(side * fx, fy, fz);
    body.add(shoulder, feet);
    return { side, shoulder };
  });

  /** Raises the flippers, in radians. */
  const flap = (left: number, right: number) => {
    for (const { side, shoulder } of flippers)
      shoulder.rotation.z = side * (flipper.spread + (side < 0 ? left : right));
  };
  flap(0, 0);

  return {
    group,
    body,
    flap,
    dispose() {
      for (const item of owned) item.dispose();
    },
  };
}
