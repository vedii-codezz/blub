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

/** Low on purpose: Blub comes out about 32 px wide. */
export const RENDER_SIZE = 64;
export const CAMERA = { fov: 35, distance: 6, height: 0.3 };
/** World units. `taper` narrows the top and widens the bottom. */
export const PENGUIN = {
  radii: [0.95, 0.95, 0.8] as const,
  taper: 0.12,
  widthSegments: 16,
  heightSegments: 12,
  textureSize: [64, 32] as const,
  /** About one render pixel. */
  outline: 0.06,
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

/** Height of the face sprite's top edge above the body centre. */
export const FACE_TOP = 0.37;

export const FLOE = {
  radii: [1.55, 0.3, 1.1] as const,
  segments: 9,
  /** Where Blub's feet rest. */
  top: -1.1,
};
/** Snack-catch mini-game. Distances are render pixels from the middle, y up. */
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
  /** Pixels per second, rising evenly from the start of the round to its end. */
  fallSpeedStart: 40,
  fallSpeedEnd: 110,
  moveSpeed: 40,
  reducedMotionSpeed: 0.6,
  /** Blub's slide either way. Raised flippers can clip the frame at the ends. */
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
/** World units covered by one render pixel at Blub's depth. */
export const WORLD_PER_PIXEL =
  (2 * CAMERA.distance * Math.tan((CAMERA.fov * Math.PI) / 360)) / RENDER_SIZE;

export const SNOW = { count: 14, width: 4, height: 4, z: -1, fallMs: 9000 };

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
  ice: "#A9CBEA",
};
/** Sky bands, top to bottom. */
export const SKY = ["#BDD9F7", "#C7D3F5", "#D1CEF2", "#DBC9F0"];
