/** The island in the sky: ground, water ring, props, clouds and snow. */
import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from "three";
import {
  CLOUDS,
  COLORS,
  ISLAND,
  PROP_OUTLINE,
  PROPS,
  SKY,
  SNOW,
  WATER,
  type PropKind,
} from "../game/config";
import { outlined, type Bin, type Paint } from "./materials";

/** A smooth vertical gradient, stretched over the viewport. */
export function createSky(bin: Bin) {
  const data = new Uint8Array(
    [...SKY].reverse().flatMap((hex) => {
      const value = parseInt(hex.slice(1), 16);
      return [value >> 16, (value >> 8) & 255, value & 255, 255];
    }),
  );
  const texture = bin.own(new DataTexture(data, 1, SKY.length));
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createWorld(bin: Bin, paint: Paint) {
  const world = new Group();
  const { radius, depth, segments } = ISLAND;

  const ice = paint.color(COLORS.ice);
  const snow = paint.color(COLORS.snow);
  const slab = bin.own(new CylinderGeometry(1, 0.86, 1, segments));
  // CylinderGeometry groups: side, top, bottom.
  const island = outlined(
    slab,
    [ice, snow, ice],
    paint.ink,
    [radius, depth, radius],
    PROP_OUTLINE,
  );
  island.position.y = -depth / 2;
  island.castShadow = false;
  island.receiveShadow = true;
  const lip = new Mesh(
    bin.own(new TorusGeometry(radius, 0.16, 10, segments * 2)),
    snow,
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -0.08;
  lip.receiveShadow = true;
  world.add(island, lip);

  for (const { inner, outer, opacity } of WATER) {
    const water = new Mesh(
      bin.own(new RingGeometry(radius * 0.93 + inner, radius + outer, 72)),
      bin.own(
        new MeshBasicMaterial({
          color: COLORS.water,
          transparent: true,
          opacity,
          side: DoubleSide,
        }),
      ),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -depth * 0.8;
    world.add(water);
  }

  const ball = bin.own(new SphereGeometry(1, 24, 16));
  const cone = bin.own(new ConeGeometry(1, 1, 14));
  const stick = bin.own(new CylinderGeometry(1, 1, 1, 10));
  const dome = bin.own(
    new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  );
  const block = bin.own(new DodecahedronGeometry(1));
  const door = bin.own(new CircleGeometry(1, 20, 0, Math.PI));
  const pine = paint.color(COLORS.pine);
  const pineDark = paint.color(COLORS.pineDark);
  const trunk = paint.color(COLORS.smudge);
  const shade = paint.color(COLORS.snowShade);
  const coal = paint.color(COLORS.ink);
  const carrot = paint.color(COLORS.crumb);
  const scarf = paint.color(COLORS.cheek);
  const frost = paint.toon({
    color: COLORS.ice,
    transparent: true,
    opacity: 0.9,
  });

  type Piece = [
    geometry: Parameters<typeof outlined>[0],
    material: Parameters<typeof outlined>[1],
    scale: [number, number, number],
    position: [number, number, number],
  ];
  const build: Record<PropKind, (r: number) => Piece[]> = {
    pine: (r) => [
      [stick, trunk, [r * 0.2, 0.5, r * 0.2], [0, 0.25, 0]],
      [cone, pineDark, [r * 1.15, 1.1, r * 1.15], [0, 0.95, 0]],
      [cone, pine, [r * 0.9, 1, r * 0.9], [0, 1.45, 0]],
      [cone, pineDark, [r * 0.65, 0.85, r * 0.65], [0, 1.95, 0]],
      [ball, snow, [r * 0.14, r * 0.14, r * 0.14], [0, 2.38, 0]],
    ],
    snowman: (r) => [
      [ball, snow, [r, r * 0.9, r], [0, r * 0.75, 0]],
      [ball, snow, [r * 0.68, r * 0.65, r * 0.68], [0, r * 2.05, 0]],
      [stick, scarf, [r * 0.55, 0.1, r * 0.55], [0, r * 1.55, 0]],
      [ball, coal, [0.035, 0.045, 0.03], [-r * 0.24, r * 2.22, r * 0.62]],
      [ball, coal, [0.035, 0.045, 0.03], [r * 0.24, r * 2.22, r * 0.62]],
      [cone, carrot, [0.07, 0.3, 0.07], [0, r * 2.02, r * 0.8]],
    ],
    igloo: (r) => [
      [dome, shade, [r, r, r], [0, 0, 0]],
      [dome, snow, [r * 0.42, r * 0.55, r * 0.42], [0, 0, r * 0.88]],
      [door, coal, [r * 0.27, r * 0.37, 1], [0, 0.02, r * 1.31]],
    ],
    ice: (r) => [
      [block, frost, [r, r * 0.75, r], [0, r * 0.55, 0]],
      [
        block,
        frost,
        [r * 0.55, r * 0.5, r * 0.55],
        [r * 0.6, r * 0.35, r * 0.5],
      ],
    ],
  };
  for (const { kind, x, z, radius: r } of PROPS) {
    const prop = new Group();
    prop.position.set(x, 0, z);
    for (const [geometry, material, scale, position] of build[kind](r)) {
      // Flat doors and tiny features would look blobby with an outline.
      const mesh = outlined(
        geometry,
        material,
        paint.ink,
        scale,
        geometry === door || scale[0] < 0.1 ? 0 : PROP_OUTLINE,
      );
      mesh.position.set(...position);
      mesh.receiveShadow = true;
      prop.add(mesh);
    }
    if (kind === "igloo") {
      prop.rotation.y = -0.35;
      // Seams between the rows of snow blocks.
      for (const angle of [0.3, 0.65, 1]) {
        const seam = new Mesh(
          bin.own(new TorusGeometry(Math.cos(angle) * r, 0.018, 6, 48)),
          ice,
        );
        seam.rotation.x = Math.PI / 2;
        seam.position.y = Math.sin(angle) * r;
        prop.add(seam);
      }
    }
    world.add(prop);
  }
  return world;
}

/** Soft puffs drifting behind the island. */
export function createClouds(bin: Bin) {
  const ball = bin.own(new SphereGeometry(1, 20, 14));
  const white = bin.own(
    new MeshBasicMaterial({
      color: COLORS.snow,
      transparent: true,
      opacity: CLOUDS.opacity,
      depthWrite: false,
    }),
  );
  const clouds = [
    [-6.5, 1.5, -6, 1],
    [6, 2.5, -8, 1.3],
    [0.5, 3.5, -13, 1.6],
    [-9, -1, -1, 0.8],
    [8.5, -0.5, 1, 0.9],
    [-3, 6, -14, 1.2],
  ].map(([x, y, z, size]) => {
    const cloud = new Group();
    for (const [dx, dy, r] of [
      [-0.9, 0, 0.6],
      [0, 0.25, 0.9],
      [0.9, 0, 0.65],
    ]) {
      const puff = new Mesh(ball, white);
      puff.position.set(dx, dy, 0);
      puff.scale.set(r, r * 0.7, r * 0.6);
      cloud.add(puff);
    }
    cloud.position.set(x, y, z);
    cloud.scale.setScalar(size);
    return { cloud, x };
  });
  const group = new Group();
  group.add(...clouds.map((c) => c.cloud));
  return {
    group,
    update(timeMs: number) {
      clouds.forEach(({ cloud, x }, i) => {
        cloud.position.x =
          x + Math.sin(timeMs / CLOUDS.driftMs + i) * CLOUDS.drift;
      });
    },
  };
}

export function createSnow(bin: Bin) {
  const flake = bin.own(new IcosahedronGeometry(SNOW.size, 0));
  const material = bin.own(new MeshBasicMaterial({ color: COLORS.snow }));
  const mesh = bin.own(new InstancedMesh(flake, material, SNOW.count));
  mesh.frustumCulled = false;
  const matrix = new Matrix4();
  return {
    mesh,
    update(timeMs: number) {
      const { count, width, height, depth, fallMs } = SNOW;
      for (let i = 0; i < count; i++) {
        // Irrational steps scatter the flakes without random state.
        const x = (((i * 0.618) % 1) - 0.5) * width;
        const z = (((i * 0.755) % 1) - 0.5) * depth;
        const fallen = (timeMs / fallMs + i * 0.414) % 1;
        matrix.makeTranslation(x, (1 - fallen) * height - 0.5, z);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
