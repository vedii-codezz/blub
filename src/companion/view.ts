/** Blub alone on a small transparent canvas. */
import {
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import {
  CAMERA,
  COLORS,
  COMPANION,
  LIGHT,
  MAX_PIXEL_RATIO,
  TOYS,
} from "../game/config";
import { createAnimator } from "../render/animate";
import { createFace } from "../render/face";
import { createBin, createPaint } from "../render/materials";
import { createPenguin } from "../render/penguin";
import { HEADROOM, type Look } from "./act";
import { createPuff } from "../render/puff";
import { createSleep } from "../render/sleep";
import { createToys } from "../render/toys";

/** `size` is Blub's standing height in CSS pixels. */
export function createView(canvas: HTMLCanvasElement, size: number) {
  const bin = createBin();
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const paint = createPaint(bin);

  // World units across the square canvas, and below the feet.
  const span = CAMERA.blubHeight * COMPANION.canvas;
  const pad = CAMERA.blubHeight * COMPANION.floorPad;
  const camera = new OrthographicCamera(
    -span / 2,
    span / 2,
    span / 2,
    -span / 2,
    0.1,
    40,
  );
  const middle = span / 2 - pad;
  camera.position.set(
    0,
    middle + Math.sin(COMPANION.pitch) * 10,
    Math.cos(COMPANION.pitch) * 10,
  );
  camera.lookAt(0, middle, 0);

  const scene = new Scene();
  const sun = new DirectionalLight(COLORS.white, LIGHT.sun);
  sun.position.set(...LIGHT.sunPosition);
  scene.add(
    sun,
    new HemisphereLight(COLORS.snow, COMPANION.bounceLight, LIGHT.hemisphere),
  );
  const penguin = createPenguin(bin, paint);
  const face = createFace(bin, paint);
  const puff = createPuff(bin);
  penguin.trunk.add(face.decal);
  const toys = createToys(bin, paint);
  const sleep = createSleep(bin, paint);
  penguin.body.add(toys.worn, sleep.blanket);
  scene.add(penguin.group, face.particles, puff.group);
  scene.add(toys.loose, sleep.pillow);
  face.particles.quaternion.copy(camera.quaternion);

  const animate = createAnimator(penguin, face);
  let shown: Look["name"] | null = null;
  let ratio = 0;

  return {
    /** `now` drives blinks, breath and springs. */
    render(look: Look, now: number) {
      const wanted = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
      if (wanted !== ratio) {
        ratio = wanted;
        renderer.setPixelRatio(ratio);
        renderer.setSize(
          size * COMPANION.canvas,
          size * COMPANION.canvas,
          false,
        );
      }
      const { hop, puff: sneeze, dangle, arms, face: over, ...rest } = look;
      const {
        gaze = [0, 0],
        toy = null,
        toyT = 0,
        hat: style,
        still,
        covered = false,
        puffUp = 0,
        ...stance
      } = rest;
      // The painted face slides round the body a little, toward the cursor;
      // not under glasses, which stay put.
      const eyes = toy === "newspaper" ? 0 : 1;
      face.decal.rotation.set(-gaze[1] * eyes, gaze[0] * eyes, 0);
      if ((over ?? look.name) !== shown) {
        shown = over ?? look.name;
        face.show(shown);
      }
      const nod = toys.update(toy, toyT, still, style);
      animate(
        {
          ...stance,
          face: over,
          pitch: stance.pitch + nod,
          x: 0,
          floor: 0,
          z: 0,
          hop,
          arms,
          dangle,
          headroom: HEADROOM,
        },
        now,
        !still,
      );
      // Batted from side to side over the head.
      const k = toyT / TOYS.motion.ballJuggleMs;
      toys.loose.position.copy(penguin.group.position).add({
        x: Math.sin(k) * 1.3,
        y: Math.abs(Math.cos(k)) * 1.1,
        z: 0.6,
      });
      sleep.update(covered, now, Boolean(still));
      face.particles.position.copy(penguin.group.position);
      face.update(look.t);
      // In front of the beak, whichever way Blub faces.
      puff.group.position.copy(penguin.group.position).add({
        x: Math.sin(look.heading),
        y: puffUp,
        z: Math.cos(look.heading),
      });
      puff.update(sneeze);
      renderer.render(scene, camera);
    },
    dispose() {
      bin.dispose();
      renderer.dispose();
      // Frees the context at once: pages are limited in how many they get.
      renderer.forceContextLoss();
    },
  };
}
