/** All tunables. Pure data: no DOM, no Three.js. */

export const TICK_MS = 1000;
export const SAVE_INTERVAL_MS = 10_000;

/** Points lost per minute while awake. */
export const DECAY_PER_MIN = {
  hunger: 0.5,
  fun: 0.4,
  cleanliness: 0.3,
  energy: 0.25,
};
/** Asleep: energy refills at this multiple of its drain... */
export const SLEEP_ENERGY_RESTORE_MULT = 3;
/** ...and the other needs drain at this fraction of theirs. */
export const SLEEP_DECAY_FACTOR = 0.5;
export const AUTO_WAKE_AT = 100;
/** Blub never wakes by itself sooner than this (game time). */
export const MIN_SLEEP_MS = 30_000;

export const FEED_HUNGER = 30;
export const PLAY = { fun: 25, energy: -8, cleanliness: -5 };
export const CLEAN_TO = 100;
/** Tap-to-pet. */
export const PET_FUN_GAIN = 5;
export const PET_COOLDOWN_MS = 10_000;
export const PET_REACTION_MS = 1000;
export const FEED_COOLDOWN_MS = 5000;
/** How long an action pose plays. */
export const ACTION_MS = 2000;

/** The most time away that counts. */
export const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;
export const WELCOME_AFTER_MS = 60_000;
export const WELCOME_SHOW_MS = 8000;
export const DEBUG_SPEEDS = [1, 10, 60, 600];

export const START_NEED = 100;
export const DEFAULT_NAME = "Blub";
export const NAME_MAX_LENGTH = 20;

/** World units. `taper` narrows the top and widens the bottom. */
export const PENGUIN = {
  radii: [0.95, 0.95, 0.8] as const,
  taper: 0.12,
  widthSegments: 48,
  heightSegments: 32,
  textureSize: [512, 256] as const,
  outline: 0.035,
  /** Body centre above the ground, standing. */
  standHeight: 1.1,
  flipper: {
    radii: [0.17, 0.38, 0.22] as const,
    shoulder: [0.86, 0, 0] as const,
    spread: 0.55,
  },
  foot: {
    radii: [0.27, 0.14, 0.32] as const,
    position: [0.42, -0.95, 0.5] as const,
  },
};
/** Mood thresholds (docs/SPEC.md). Drafts until playtest. */
export const SAD_BELOW = 20;
export const LOW_BELOW = 30;
export const HAPPY_AT = 70;

export interface Pose {
  periodMs: number;
  /** Body width and height. */
  scale: readonly [number, number];
  /** Base lean, and how far it swings either side. Radians. */
  roll: number;
  sway: number;
  /** Radians away from the camera. */
  turn: number;
  /** World units. */
  bob: number;
  shake: number;
  /** Shakes per cycle. */
  shakeRate: number;
  /** Squash-and-stretch fraction. */
  squash: number;
  /** Left and right flipper lift, and extra lift while waving. Radians. */
  flippers: readonly [number, number];
  wave: readonly [number, number];
  flapRate: number;
}

const STAND: Pose = {
  periodMs: 2400,
  scale: [1, 1],
  roll: 0,
  sway: 0.06,
  turn: 0,
  bob: 0.09,
  shake: 0,
  shakeRate: 16,
  squash: 0,
  flippers: [0, 0],
  wave: [0.14, 0.14],
  flapRate: 4,
};
const STILL: Pose = { ...STAND, sway: 0, bob: 0, wave: [0, 0] };

/** One pose per mood and action. */
export const POSES = {
  happy: { ...STAND, flippers: [0, 1.3], wave: [0.14, 0.6] },
  content: STAND,
  hungry: { ...STILL, shake: 0.06 },
  dirty: { ...STAND, sway: 0.03, bob: 0, flippers: [-0.4, -0.4], wave: [0, 0] },
  bored: { ...STILL, turn: 0.3 },
  sleepy: { ...STILL, periodMs: 4800, bob: 0.06, scale: [1.02, 0.96] },
  sad: { ...STILL, scale: [1.08, 0.8], flippers: [-0.5, -0.5] },
  sleeping: {
    ...STILL,
    periodMs: 4000,
    scale: [0.75, 1.15],
    roll: Math.PI / 2,
    squash: 0.02,
  },
  petted: {
    ...STILL,
    periodMs: 400,
    sway: 0.12,
    squash: 0.05,
    flippers: [0.5, 0.5],
  },
  eating: { ...STILL, periodMs: 700, squash: 0.07 },
  playing: {
    ...STILL,
    periodMs: 900,
    bob: 0.35,
    squash: 0.1,
    flippers: [0.9, 0.9],
  },
  cleaning: { ...STILL, periodMs: 800, sway: 0.1, wave: [0.3, 0.3] },
} satisfies Record<string, Pose>;

/**
 * Snack-catch mini-game. Distances are snack units from Blub's body centre, y up
 * (SNACK_UNIT world units each).
 */
export const SNACK = {
  durationMs: 30_000,
  stepMs: 20,
  /** The most one frame may advance the round. */
  maxFrameMs: 100,
  spawnMs: 1500,
  doubleChance: 0.25,
  /** Never more than range + catchHalf, so every snack can be reached. */
  spawnRange: 17,
  spawnY: 34,
  /** Units per second, rising evenly from the start of the round to its end. */
  fallSpeedStart: 40,
  fallSpeedEnd: 110,
  moveSpeed: 40,
  reducedMotionSpeed: 0.6,
  /** Blub's slide either way. */
  range: 12,
  catchTop: 8,
  catchBottom: -4,
  /** A snack counts this close to Blub's middle: the body, not the flippers. */
  catchHalf: 5,
  floorY: -20,
  happyMs: 500,
  funPerCatch: 2,
  maxFun: 30,
  energyCost: 8,
};
/** World size of one snack unit. Blub's body is about 32 units wide. */
export const SNACK_UNIT = 0.059;

/** Lower the resolution for a chunky pixel look. Off: crisp edges. */
export const PIXELATE = false;
export const PIXELATE_RATIO = 0.5;
export const MAX_PIXEL_RATIO = 2;

/** `halfWidth` and `halfHeight` are what must stay in view around `target`. */
export const CAMERA = {
  fov: 35,
  /** Radians above the horizon. */
  pitch: 0.5,
  portraitPitch: 0.72,
  island: { target: [0, 0.3, 0], halfWidth: 4.4, halfHeight: 3.9 },
  snack: { target: [0, 1.5, 1], halfWidth: 1.9, halfHeight: 2.8 },
  /** Time constant of the move between the two views. */
  easeMs: 250,
} as const;

export const LIGHT = {
  hemisphere: 1.75,
  sun: 1.55,
  sunPosition: [4, 8, 5] as const,
  shadowMapSize: 1024,
  shadowRadius: 4,
  /** Toon ramp, shadow side to lit side, 0–255. */
  ramp: [150, 215, 255],
};

/** Outline widths of props and snacks, in world units. */
export const PROP_OUTLINE = 0.03;
export const SNACK_OUTLINE = 0.02;
/** How far in front of Blub snacks are drawn, so they never clip through. */
export const SNACK_LIFT = 0.9;
export const CLOUDS = { opacity: 0.85, driftMs: 9000, drift: 0.6 };
/** Inner ring, then the fainter outer one. Offsets from the island's radius. */
export const WATER = [
  { inner: 0.1, outer: 0.55, opacity: 0.75 },
  { inner: 0.8, outer: 1.5, opacity: 0.35 },
];

export const ISLAND = { radius: 4.2, depth: 0.8, segments: 48 };

export type PropKind = "pine" | "snowman" | "igloo" | "ice";
/** Drawn by the world and walked around by Blub. `radius` is the footprint. */
export const PROPS: readonly {
  kind: PropKind;
  x: number;
  z: number;
  radius: number;
}[] = [
  { kind: "pine", x: -2.9, z: -1.9, radius: 0.55 },
  { kind: "pine", x: -1.5, z: -3.1, radius: 0.45 },
  { kind: "pine", x: 3.3, z: -0.9, radius: 0.45 },
  { kind: "igloo", x: 1.3, z: -2.6, radius: 1 },
  { kind: "snowman", x: -3.1, z: 1, radius: 0.45 },
  { kind: "ice", x: 3, z: 1.8, radius: 0.45 },
  { kind: "ice", x: -2, z: 2.8, radius: 0.35 },
];

export const WANDER = {
  start: [0, 1] as const,
  /** Where Blub stands for snack catch. */
  snackZ: 1,
  /** Kept between Blub's centre and the island's edge. */
  margin: 0.85,
  /** Blub's footprint against props. */
  body: 0.75,
  /** World units per second at speed 1, and radians per second turning. */
  speed: 1.1,
  turnSpeed: 6,
  moodSpeed: {
    happy: 1.15,
    content: 1,
    hungry: 0.8,
    dirty: 0.7,
    bored: 0.7,
    sleepy: 0.5,
    sad: 0.4,
    sleeping: 0,
  },
  pauseMs: [1200, 4000] as const,
  /** Give up on a target that can't be reached. */
  giveUpMs: 12_000,
  pickTries: 20,
  maxFrameMs: 100,
  /** Waddle: world units per full step cycle, lean and lift. */
  stride: 0.8,
  sway: 0.12,
  bob: 0.1,
  flipperSwing: 0.3,
  /** Happy Blub hops now and then. */
  hop: { everyMs: 5000, ms: 500, height: 0.5 },
};

export const SNOW = {
  count: 140,
  width: 14,
  height: 8,
  depth: 10,
  size: 0.035,
  fallMs: 9000,
};

/** DESIGN.md palette values used by the renderer. */
export const COLORS = {
  outline: "#000000",
  backLight: "#545454",
  back: "#3C3C3C",
  backDark: "#2A2A2A",
  white: "#FCFCFC",
  belly: "#BCBCBC",
  cheek: "#FCAEEA",
  yellow: "#FCD254",
  yellowDark: "#C09C30",
  ink: "#2B2A3A",
  tear: "#4F9FE8",
  bubble: "#6EC6FF",
  smudge: "#8F7A66",
  crumb: "#FF8C69",
  snow: "#FFFFFF",
  snowShade: "#E6EEFA",
  ice: "#A9CBEA",
  water: "#9FD4EE",
  pine: "#5E9E8A",
  pineDark: "#4C8273",
};
/** Sky gradient stops, top to bottom. */
export const SKY = ["#BDD9F7", "#C7D3F5", "#D1CEF2", "#DBC9F0"];
