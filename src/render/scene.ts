import {
  DirectionalLight,
  HemisphereLight,
  type Object3D,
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
  PIXELATE,
  PIXELATE_RATIO,
  SKY,
  SNACK_UNIT,
  TOYS,
  WANDER,
} from "../game/config";
import type { Mood } from "../game/mood";
import type { Snack } from "../game/snack";
import type { Toy } from "../game/toys";
import { bat, createBall, stepBall, type Ball } from "./ball";
import { followFocus, followView, snackView } from "./camera";
import type { ExpressionName } from "./expressions";
import { createFace } from "./face";
import { createBin, createPaint } from "./materials";
import { createPenguin } from "./penguin";
import { posePenguin } from "./animate";
import { createPuff } from "./puff";
import { createSleep } from "./sleep";
import { createToys } from "./toys";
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
  /** What Blub is playing with. */
  toy?: Toy | null;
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
  const toys = createToys(bin, paint);
  penguin.body.add(toys.worn);
  const sleep = createSleep(bin, paint);
  penguin.body.add(sleep.blanket);
  const puff = createPuff(bin);
  scene.add(toys.loose, sleep.pillow, puff.group);

  let walker: Walker = createWalker();
  let shown: ExpressionName = "happy";
  let faceShown: ExpressionName = "happy";
  let since = 0;
  let toy: Toy | null = null;
  let ball: Ball | null = null;
  let puffAt = -Infinity;
  let pokedUntil = 0;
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

  /** A toy came or went. */
  const swap = (next: Toy | null, timeMs: number) => {
    // Its time ran out: gone in a puff. Cut short, it just goes.
    if (toy && !next && timeMs >= toy.until && !reducedMotion) {
      puffAt = timeMs;
      puff.group.position.copy(
        ball ? toys.loose.position : penguin.group.position,
      );
      puff.group.position.y += ball ? 0 : 1;
    }
    toy = next;
    ball = toy?.kind === "ball" ? createBall(walker) : null;
    pokedUntil = 0;
    // Stops where it is to play.
    if (toy) walker = { ...walker, target: null };
  };

  /** A ray also hits hidden meshes, such as a toy that was put away. */
  const seen = (object: Object3D | null): boolean =>
    !object || (object.visible && seen(object.parent));
  const touches = (ray: Raycaster, object: Object3D) =>
    ray.intersectObject(object).some((hit) => seen(hit.object));

  return {
    /** A tap on a toy: it gets a reaction. */
    poke() {
      pokedUntil = (previous ?? 0) + TOYS.pokeMs;
      if (ball) ball = bat(ball, walker, Math.random);
    },
    /** What a tap landed on: a toy, Blub, a spot on the island, or nothing. */
    pick(clientX: number, clientY: number): "toy" | "blub" | Point | null {
      const ray = cast(clientX, clientY);
      const out = toys.active();
      if (out && touches(ray, out)) return "toy";
      if (touches(ray, penguin.group)) return "blub";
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
    render({ timeMs, expression, mood, round, toy: next = null }: Frame) {
      const frameMs = previous === null ? 0 : Math.max(timeMs - previous, 0);
      previous = timeMs;
      if (next?.since !== toy?.since || next?.kind !== toy?.kind)
        swap(next, timeMs);
      const kind = toy && TOYS.kinds[toy.kind];
      const pose: ExpressionName = kind?.pose ?? expression;
      if (pose !== shown) {
        shown = pose;
        since = timeMs;
      }
      const look: ExpressionName =
        timeMs < pokedUntil ? "petted" : (kind?.face ?? expression);
      if (look !== faceShown) {
        faceShown = look;
        face.show(look);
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
      } else if (ball && !reducedMotion) {
        ball = stepBall(ball, walker, frameMs, Math.random);
        // Runs after it, and stops within batting distance.
        if (Math.hypot(ball.x - walker.x, ball.z - walker.z) > TOYS.ball.reach)
          walker = stepWalker(
            sendTo(walker, ball),
            frameMs,
            Math.random,
            TOYS.ball.chaseSpeed,
          );
        else
          walker = {
            ...walker,
            target: null,
            heading: turnToward(
              walker.heading,
              Math.atan2(ball.x - walker.x, ball.z - walker.z),
              (WANDER.turnSpeed * frameMs) / 1000,
            ),
          };
      } else if (free && !reducedMotion && (!toy || walker.target)) {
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
      const walking =
        !reducedMotion && (free || ball !== null) && walker.target !== null;

      // Reduced motion: every expression holds its base pose.
      const t = reducedMotion ? 0 : timeMs - since;
      if (walking) {
        // Phase follows the distance covered, so slow moods waddle slowly.
        const moved = Math.hypot(walker.x - before.x, walker.z - before.z);
        stride += (moved / WANDER.stride) * Math.PI * 2;
      }
      const nod = toys.update(
        toy?.kind ?? null,
        toy ? timeMs - toy.since : 0,
        reducedMotion,
        toy?.hat,
      );
      posePenguin(penguin, {
        name: pose,
        t,
        x: walker.x,
        floor: groundHeight(walker.x, walker.z),
        z: walker.z,
        heading: walker.heading,
        stride: walking ? stride : null,
        pitch: nod,
        hop:
          free && !toy && !reducedMotion && mood === "happy"
            ? hopHeight(timeMs)
            : 0,
      });
      if (ball) {
        const floor = groundHeight(ball.x, ball.z) + TOYS.ball.radius;
        toys.loose.position.set(ball.x, floor + ball.y, ball.z);
      }
      sleep.pillow.position.set(
        walker.x,
        groundHeight(walker.x, walker.z),
        walker.z,
      );
      sleep.update(mood === "sleeping", timeMs, reducedMotion);
      const puffed = (timeMs - puffAt) / TOYS.puffMs;
      puff.update(puffed < 1 ? puffed : null);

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
