/** The sky, the snow, and the classic look: an island with props and clouds. */
import {
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from "three";
import {
  CAMERA,
  CLOUDS,
  COLORS,
  ISLAND,
  PROP_OUTLINE,
  PROPS,
  SCENERY,
  SKY,
  SNOW,
  THEME,
  WATER,
  type PropKind,
  type Theme,
} from "../game/config";
import { createCozy } from "./cozy";
import { outlined, type Bin, type Paint } from "./materials";
import { groundHeight } from "./wander";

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

function createIsland(bin: Bin, paint: Paint) {
  const world = new Group();
  const { radius, drop, depth, segments } = ISLAND;

  const ice = paint.color(COLORS.ice);
  const snow = paint.color(COLORS.snow);
  // Lathe profiles run from the bottom up, so their normals face outwards.
  const lathe = (points: [number, number][]) =>
    bin.own(
      new LatheGeometry(
        points.map(([r, y]) => new Vector2(r, y)),
        segments,
      ),
    );
  const floor = outlined(
    lathe(
      Array.from({ length: 25 }, (_, i) => {
        const r = radius * (1 - i / 24);
        return [r, groundHeight(r, 0)];
      }),
    ),
    snow,
    paint.ink,
    [1, 1, 1],
    PROP_OUTLINE,
  );
  floor.castShadow = false;
  floor.receiveShadow = true;
  const side = new Mesh(
    lathe([
      [0, -drop - depth],
      [radius * 0.82, -drop - depth],
      [radius, -drop],
    ]),
    ice,
  );
  const lip = new Mesh(
    bin.own(new TorusGeometry(radius, 0.14, 10, segments * 2)),
    snow,
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -drop - 0.06;
  lip.receiveShadow = true;
  world.add(floor, side, lip);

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
    water.position.y = -drop - depth * 0.8;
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
  const build: Partial<Record<PropKind, (r: number) => Piece[]>> = {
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
    // Sunk a little, so nothing floats on the slope.
    prop.position.set(x, groundHeight(x, z) - 0.08, z);
    for (const [geometry, material, scale, position] of build[kind]?.(r) ??
      []) {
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
  return { group: world, floor };
}

/** Soft puffs drifting behind the island. */
function createClouds(bin: Bin) {
  const ball = bin.own(new SphereGeometry(1, 20, 14));
  const white = bin.own(
    new MeshBasicMaterial({
      color: COLORS.snow,
      transparent: true,
      opacity: CLOUDS.opacity,
      depthWrite: false,
    }),
  );
  // Degrees round from the camera (180 is straight behind Blub), distance,
  // height and size.
  const clouds = [
    [150, 16, 1.5, 1.3],
    [197, 20, 4.5, 1.6],
    [232, 17, 1, 1.2],
    [120, 14, 3.5, 1],
    [175, 26, 8, 2],
    [265, 15, 2.5, 0.9],
  ].map(([degrees, distance, y, size]) => {
    const angle = CAMERA.yaw + (degrees * Math.PI) / 180;
    const x = Math.sin(angle) * distance;
    const z = Math.cos(angle) * distance;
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

/** Everything behind Blub. `floor` is the snow that taps land on. */
export function createScenery(bin: Bin, paint: Paint, motion: boolean) {
  if (THEME === ("cozy" as Theme)) return createCozy(bin, paint, motion);
  const island = createIsland(bin, paint);
  const clouds = createClouds(bin);
  return {
    group: new Group().add(island.group, clouds.group),
    floor: island.floor,
    update(timeMs: number) {
      if (motion) clouds.update(timeMs);
    },
  };
}

/** A repeatable 0–1 value per flake, without the rows a fixed step leaves. */
const scatter = (i: number, salt: number) => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export function createSnow(bin: Bin) {
  const flake = bin.own(new IcosahedronGeometry(SNOW.size, 1));
  const material = bin.own(new MeshBasicMaterial({ color: COLORS.white }));
  const mesh = bin.own(new InstancedMesh(flake, material, SNOW.count));
  mesh.frustumCulled = false;
  const { flake: pale, sparkle, sparkleEvery } = SCENERY.snow;
  const tint = new Color();
  for (let i = 0; i < SNOW.count; i++) {
    const gold = sparkleEvery > 0 && i % sparkleEvery === 0;
    mesh.setColorAt(i, tint.set(gold ? sparkle : pale));
  }
  const matrix = new Matrix4();
  return {
    mesh,
    update(timeMs: number) {
      const { count, width, height, depth, back, fallMs } = SNOW;
      const awayX = -Math.sin(CAMERA.yaw) * back;
      const awayZ = -Math.cos(CAMERA.yaw) * back;
      for (let i = 0; i < count; i++) {
        const fallen = (timeMs / fallMs + scatter(i, 3)) % 1;
        matrix.makeTranslation(
          awayX + (scatter(i, 1) - 0.5) * width,
          (1 - fallen) * height - 0.5,
          awayZ + (scatter(i, 2) - 0.5) * depth,
        );
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
