/** The cozy look: snow that fades into a paper sky, firs and little things. */
import {
  BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  Vector2,
  type PerspectiveCamera,
} from "three";
import { CAMERA, COZY, ISLAND, PROPS } from "../game/config";
import { scatter } from "../game/scenery";
import { createBackdrop } from "./backdrop";
import { daisy, place, star, stillLife, type Glint } from "./cozyShapes";
import type { Bin, Paint } from "./materials";
import { groundHeight } from "./wander";

/** A dome that turns see-through towards its edge, so no horizon shows. */
function ground(bin: Bin, paint: Paint) {
  const { from, to } = COZY.fade;
  const shape = bin.own(
    new LatheGeometry(
      Array.from({ length: 33 }, (_, i) => {
        const r = to * (1 - i / 32);
        return new Vector2(r, groundHeight(r, 0));
      }),
      ISLAND.segments,
    ),
  );
  const at = shape.attributes.position;
  const colors = new Float32Array(at.count * 4).fill(1);
  for (let i = 0; i < at.count; i++) {
    const r = Math.hypot(at.getX(i), at.getZ(i));
    const gone = Math.min(Math.max((r - from) / (to - from), 0), 1);
    colors[i * 4 + 3] = 1 - gone * gone * (3 - 2 * gone);
  }
  shape.setAttribute("color", new BufferAttribute(colors, 4));
  const floor = new Mesh(
    shape,
    paint.toon({ color: COZY.ground, vertexColors: true, transparent: true }),
  );
  floor.receiveShadow = true;
  return floor;
}

export function createCozy(bin: Bin, paint: Paint, motion: boolean) {
  const group = new Group();
  const floor = ground(bin, paint);
  const backdrop = createBackdrop(bin, motion);
  group.add(backdrop.mesh, floor);

  const still = stillLife(PROPS, scatter(COZY.gifts, COZY.band), CAMERA.yaw);
  const solid = new Mesh(
    bin.own(still.solid),
    paint.toon({ vertexColors: true }),
  );
  solid.castShadow = solid.receiveShadow = true;
  const hull = new Mesh(bin.own(still.hull), paint.ink.clone());
  // The hand-drawn line is blue, not the usual ink.
  bin.own(hull.material);
  hull.material.color.set(COZY.fir.line);
  group.add(solid, hull);

  const flowers = scatter(COZY.daisies, COZY.band);
  const daisies = bin.own(
    new InstancedMesh(
      bin.own(daisy()),
      paint.toon({ vertexColors: true }),
      flowers.length,
    ),
  );
  group.add(daisies);
  const sway = (timeMs: number) => {
    flowers.forEach(({ x, z, a, b, c }, i) => {
      const lean = Math.sin(timeMs / COZY.swayMs + c * 7) * COZY.sway;
      const size = 0.9 + a * 0.5;
      daisies.setMatrixAt(
        i,
        place(
          [x, groundHeight(x, z) - 0.03, z],
          [size, size, size],
          [0, CAMERA.yaw + (b - 0.5), lean],
        ),
      );
    });
    daisies.instanceMatrix.needsUpdate = true;
  };

  /** Gold that hangs in the air, besides what the trees wear. */
  const floating = (kind: typeof COZY.stars, size: number): Glint[] => {
    const [low, high] = kind.height;
    return scatter(kind, COZY.band).map(({ x, z, a, b }) => ({
      x,
      y: low + a * (high - low),
      z,
      size: size * (0.7 + b * 0.6),
    }));
  };
  /** Twinkles; the first `steady` ones only gently. */
  const gold = (
    shape: ReturnType<typeof star> | OctahedronGeometry,
    color: string,
    spots: Glint[],
    steady: number,
  ) => {
    const mesh = bin.own(
      new InstancedMesh(
        bin.own(shape),
        bin.own(new MeshBasicMaterial({ color })),
        spots.length,
      ),
    );
    mesh.frustumCulled = false;
    group.add(mesh);
    return (timeMs: number) => {
      spots.forEach(({ x, y, z, size }, i) => {
        const wave = Math.sin(
          (timeMs / COZY.twinkleMs) * Math.PI * 2 + i * 2.4,
        );
        const s = size * (1 + wave * (i < steady ? 0.1 : 0.45));
        mesh.setMatrixAt(i, place([x, y, z], [s, s, s], [0, CAMERA.yaw, 0]));
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
  };
  const dots = gold(
    new OctahedronGeometry(1),
    COZY.fir.ornament,
    [...still.dots, ...floating(COZY.dots, 0.04)],
    still.dots.length,
  );
  const stars = gold(
    star(),
    COZY.fir.star,
    [...still.stars, ...floating(COZY.stars, 0.09)],
    still.stars.length,
  );

  const move = (timeMs: number) => {
    sway(timeMs);
    dots(timeMs);
    stars(timeMs);
  };
  move(0);
  return {
    group,
    floor,
    update(timeMs: number, camera: PerspectiveCamera) {
      backdrop.update(timeMs, camera);
      if (motion) move(timeMs);
    },
  };
}
