import {
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import {
  CAMERA,
  COLORS,
  ISLAND,
  LIGHT,
  MAX_PIXEL_RATIO,
  PENGUIN,
  PIXELATE,
  PIXELATE_RATIO,
  POSES,
  SKY,
  SNACK_UNIT,
  WANDER,
} from "../game/config";
import type { Mood } from "../game/mood";
import type { Snack } from "../game/snack";
import { followFocus, followView, snackView } from "./camera";
import type { ExpressionName } from "./expressions";
import { createFace } from "./face";
import { createBin, createPaint } from "./materials";
import { createPenguin } from "./penguin";
import { poseAt } from "./pose";
import { createSnackLayer } from "./snackLayer";
import {
  createWalker,
  groundHeight,
  hopHeight,
  sendTo,
  stepWalker,
  turnToward,
  type Point,
  type Walker,
} from "./wander";
import { createClouds, createSky, createSnow, createWorld } from "./world";

export interface Frame {
  timeMs: number;
  /** The face and pose: an action, or else the mood. */
  expression: ExpressionName;
  mood: Mood;
  /** A running snack round. */
  round: { x: number; snacks: readonly Snack[] } | null;
}

export function createScene(
  canvas: HTMLCanvasElement,
  /** The bottom controls, which the camera keeps Blub above. */
  bar: HTMLElement,
  reducedMotion: boolean,
) {
  const bin = createBin();
  const paint = createPaint(bin);
  const renderer = bin.own(new WebGLRenderer({ canvas, antialias: !PIXELATE }));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  if (PIXELATE) canvas.style.imageRendering = "pixelated";

  const scene = new Scene();
  scene.background = createSky(bin);
  const camera = new PerspectiveCamera(
    CAMERA.landscape.fov,
    1,
    CAMERA.near,
    CAMERA.far,
  );

  const sun = bin.own(new DirectionalLight(COLORS.white, LIGHT.sun));
  sun.position.set(...LIGHT.sunPosition);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(LIGHT.shadowMapSize);
  sun.shadow.radius = LIGHT.shadowRadius;
  const reach = ISLAND.radius + 0.5;
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    // A short depth range, so the small bias stays small in world units.
    near: 1,
    far: 25,
  });
  sun.shadow.bias = -0.001;
  scene.add(sun, new HemisphereLight(COLORS.snow, SKY[1], LIGHT.hemisphere));

  const world = createWorld(bin, paint);
  const clouds = createClouds(bin);
  const penguin = createPenguin(bin, paint);
  const face = createFace(bin, paint);
  penguin.trunk.add(face.decal);
  const snacks = createSnackLayer(bin, paint);
  const snow = reducedMotion ? null : createSnow(bin);
  scene.add(
    world.group,
    clouds.group,
    penguin.group,
    face.particles,
    snacks.group,
  );
  if (snow) scene.add(snow.mesh);

  let walker: Walker = createWalker();
  let shown: ExpressionName = "happy";
  let since = 0;
  let previous: number | null = null;
  /** 0 is the island view, 1 the snack-catch view. */
  let zoom = 0;
  /** Waddle phase while walking. */
  let stride = 0;

  /** Share of the height the action bar covers. */
  let covered = 0;
  let focus: Point | null = null;
  const aim = () => {
    const view = followView(focus ?? walker, camera.aspect, covered);
    if (zoom > 0) {
      const snack = snackView(camera.aspect, covered);
      view.position.lerp(snack.position, zoom);
      view.target.lerp(snack.target, zoom);
    }
    camera.position.copy(view.position);
    camera.lookAt(view.target);
    if (camera.fov !== view.fov) {
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  };

  const measureBar = () => {
    const { clientHeight } = canvas;
    if (clientHeight) covered = (clientHeight - bar.offsetTop) / clientHeight;
  };
  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(
      PIXELATE ? PIXELATE_RATIO : Math.min(devicePixelRatio, MAX_PIXEL_RATIO),
    );
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    measureBar();
    focus = null;
    aim();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  // The bar grows when the snack count and timer appear.
  const barObserver = new ResizeObserver(measureBar);
  barObserver.observe(bar);
  resize();
  // Moving to a screen with another pixel density doesn't resize the canvas.
  addEventListener("resize", resize);

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const cast = (clientX: number, clientY: number) => {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((clientX - box.left) / box.width) * 2 - 1,
      1 - ((clientY - box.top) / box.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
    return raycaster;
  };
  const snackPlane = new Plane(new Vector3(0, 0, 1), -WANDER.snackZ);
  const hit = new Vector3();

  return {
    /** What a tap landed on: Blub, a spot on the island, or nothing. */
    pick(clientX: number, clientY: number): "blub" | Point | null {
      const ray = cast(clientX, clientY);
      if (ray.intersectObject(penguin.group).length) return "blub";
      const [floor] = ray.intersectObject(world.floor, false);
      return floor ? { x: floor.point.x, z: floor.point.z } : null;
    },
    walkTo(point: Point) {
      walker = sendTo(walker, point);
      // Reduced motion: no walking animation, Blub is simply there.
      if (reducedMotion) walker = { ...walker, ...walker.target, target: null };
    },
    /** A pointer position as a snack-rules x. */
    snackX(clientX: number, clientY: number) {
      return cast(clientX, clientY).ray.intersectPlane(snackPlane, hit)
        ? hit.x / SNACK_UNIT
        : 0;
    },
    render({ timeMs, expression, mood, round }: Frame) {
      const frameMs = previous === null ? 0 : Math.max(timeMs - previous, 0);
      previous = timeMs;
      if (expression !== shown) {
        shown = expression;
        since = timeMs;
        face.show(expression);
      }

      const goal = round ? 1 : 0;
      const eased = reducedMotion
        ? goal
        : zoom + (goal - zoom) * (1 - Math.exp(-frameMs / CAMERA.easeMs));
      zoom = Math.abs(goal - eased) < 0.001 ? goal : eased;

      // Blub only wanders when nothing else is going on.
      const free = !round && expression === mood && mood !== "sleeping";
      const before = walker;
      if (round) {
        walker = createWalker([round.x * SNACK_UNIT, WANDER.snackZ]);
      } else if (free && !reducedMotion) {
        walker = stepWalker(
          walker,
          frameMs,
          Math.random,
          WANDER.moodSpeed[mood],
        );
      } else {
        // Turns to the player, so the face shows.
        const turn = (WANDER.turnSpeed * frameMs) / 1000;
        walker = {
          ...walker,
          heading: reducedMotion ? 0 : turnToward(walker.heading, 0, turn),
        };
      }
      const walking = free && !reducedMotion && walker.target !== null;

      // Reduced motion: every expression holds its base pose.
      const t = reducedMotion ? 0 : timeMs - since;
      const pose = poseAt(POSES[expression], t);
      const shake = pose.x;
      let { y: lift, roll, turn } = pose;
      const [sx, sy] = pose.scale;
      let [left, right] = pose.lift;
      if (walking) {
        // Phase follows the distance covered, so slow moods waddle slowly.
        const moved = Math.hypot(walker.x - before.x, walker.z - before.z);
        stride += (moved / WANDER.stride) * Math.PI * 2;
        const wave = Math.sin(stride);
        roll = POSES[expression].roll + wave * WANDER.sway;
        lift = Math.abs(wave) * WANDER.bob;
        turn = 0;
        left += Math.max(wave, 0) * WANDER.flipperSwing;
        right += Math.max(-wave, 0) * WANDER.flipperSwing;
      }
      if (free && !reducedMotion && mood === "happy") lift += hopHeight(timeMs);

      const lying = Math.abs(roll) > 1;
      // Upright, squash pivots on the feet; lying, the side rests on the snow.
      const height = lying
        ? PENGUIN.radii[0] * sx + PENGUIN.outline
        : PENGUIN.standHeight + lift;
      penguin.group.position.set(
        walker.x + shake,
        groundHeight(walker.x, walker.z) + height,
        walker.z,
      );
      penguin.group.rotation.y = walker.heading;
      penguin.tilt.rotation.z = roll;
      penguin.body.position.y = lying ? 0 : (sy - 1) * PENGUIN.standHeight;
      penguin.body.scale.set(sx, sy, 1);
      penguin.body.rotation.y = turn;
      penguin.flap(left, right);

      // Reduced motion cuts to Blub instead of gliding after it.
      focus = followFocus(
        reducedMotion ? null : focus,
        walker,
        camera.aspect,
        frameMs,
      );
      aim();
      face.particles.position.copy(penguin.group.position);
      face.particles.quaternion.copy(camera.quaternion);
      face.update(t);
      snacks.update(round?.snacks ?? [], camera);
      if (!reducedMotion) clouds.update(timeMs);
      snow?.update(timeMs);
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      barObserver.disconnect();
      removeEventListener("resize", resize);
      bin.dispose();
    },
  };
}
