/** A pillow and a scallop-edged blanket for a sleeping Blub. */
import { Group, Mesh, SphereGeometry } from "three";
import { PENGUIN, PROP_OUTLINE, TOY_COLORS, TOYS } from "../game/config";
import { sleepScene } from "../game/toys";
import { outlined, type Bin, type Paint } from "./materials";
import { taper } from "./penguin";

/** Height on the unit body where the blanket ends: under the chin. */
const CHIN = -0.04;
const SCALLOPS = 18;

function blanketShape(bin: Bin) {
  const start = Math.acos(CHIN);
  const geometry = bin.own(
    new SphereGeometry(1, 72, 16, 0, Math.PI * 2, start, Math.PI - start),
  );
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    if (points.getY(i) < CHIN - 1e-3) continue;
    const around = Math.atan2(points.getZ(i), points.getX(i));
    points.setY(i, CHIN + Math.abs(Math.sin((around * SCALLOPS) / 2)) * 0.09);
  }
  return taper(geometry);
}

/**
 * `blanket` goes on the body, so it breathes and lies down with it. `pillow`
 * stays on the floor: put its group where Blub stands.
 */
export function createSleep(bin: Bin, paint: Paint) {
  const blanket = new Mesh(blanketShape(bin), paint.color(TOY_COLORS.blanket));
  blanket.receiveShadow = true;
  const [rx, ry, rz] = PENGUIN.radii;
  const cushion = outlined(
    bin.own(new SphereGeometry(1, 24, 12)),
    paint.color(TOY_COLORS.pillow),
    paint.ink,
    [0.6, 0.2, 0.55],
    PROP_OUTLINE,
  );
  // Where the head rests when lying on a side, from the middle.
  cushion.position.set(-0.85, 0.16, 0);
  const pillow = new Group();
  pillow.add(cushion);

  let asleep: boolean | null = null;
  let since = -Infinity;

  return {
    blanket,
    pillow,
    update(sleeping: boolean, now: number, reduced: boolean) {
      // Asleep from the start: already tucked in.
      if (asleep !== null && sleeping !== asleep) since = now;
      asleep = sleeping;
      const scene = sleepScene(sleeping, since, now, reduced);
      pillow.visible = scene.pillow > 0;
      pillow.scale.setScalar(scene.pillow);
      blanket.visible = scene.blanket > 0;
      const breath = reduced
        ? 0
        : Math.sin((now / TOYS.sleep.breathMs) * Math.PI * 2) *
          TOYS.sleep.breath;
      // Pops on, then slides off towards the feet.
      const size = (0.7 + 0.3 * scene.blanket) * (1 - scene.slide * 0.4);
      const fit = 1.1 * size * (1 + breath);
      blanket.scale.set(rx * fit, ry * size, rz * fit);
      blanket.position.y = -scene.slide * 1.1;
    },
  };
}
