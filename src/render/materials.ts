import {
  BackSide,
  DataTexture,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  type BufferGeometry,
  type Material,
  type MeshToonMaterialParameters,
} from "three";
import { COLORS, LIGHT } from "../game/config";

/** Remembers everything that needs disposing. */
export function createBin() {
  const items: { dispose(): void }[] = [];
  return {
    own<T extends { dispose(): void }>(item: T): T {
      items.push(item);
      return item;
    },
    dispose() {
      for (const item of items.splice(0)) item.dispose();
    },
  };
}
export type Bin = ReturnType<typeof createBin>;

/** Toon materials sharing one soft three-step ramp. */
export function createPaint(bin: Bin) {
  const ramp = bin.own(
    new DataTexture(
      new Uint8Array(LIGHT.ramp),
      LIGHT.ramp.length,
      1,
      RedFormat,
    ),
  );
  ramp.minFilter = ramp.magFilter = NearestFilter; // Lighting steps, not art.
  ramp.needsUpdate = true;
  const toon = (params: MeshToonMaterialParameters) =>
    bin.own(new MeshToonMaterial({ gradientMap: ramp, ...params }));
  const ink = bin.own(
    new MeshBasicMaterial({ color: COLORS.ink, side: BackSide }),
  );
  return { toon, color: (color: string) => toon({ color }), ink };
}
export type Paint = ReturnType<typeof createPaint>;

type Triple = readonly [number, number, number];

/** A scaled mesh that casts a shadow, with an inside-out hull as its outline. */
export function outlined(
  geometry: BufferGeometry,
  material: Material | Material[],
  ink: Material,
  [x, y, z]: Triple,
  width: number,
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.scale.set(x, y, z);
  mesh.castShadow = true;
  if (!width) return mesh;
  const hull = new Mesh(geometry, ink);
  hull.scale.set((x + width) / x, (y + width) / y, (z + width) / z);
  mesh.add(hull);
  return mesh;
}
