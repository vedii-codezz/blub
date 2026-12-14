/** All tunables. Pure data: no DOM, no Three.js. */
import type { ExpressionName } from "../render/expressions";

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
    /** How far the shoulder travels with a fore-and-aft swing. */
    reach: 0.4,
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

/**
 * A low third-person camera, to one side of Blub. Each lens gives the field of
 * view, the share of the screen height Blub fills at the island centre, and how
 * far Blub may come towards the camera before it backs away.
 */
export const CAMERA = {
  /** Radians above the horizon, and round from the front. */
  pitch: (12 * Math.PI) / 180,
  yaw: (30 * Math.PI) / 180,
  landscape: { fov: 35, share: 0.29, closer: 2 },
  portrait: { fov: 45, share: 0.34, closer: 0.7 },
  /** Feet to crown, in world units. */
  blubHeight: 2.1,
  /** How far the toes reach towards the camera from Blub's middle. */
  footReach: 0.8,
  /** How much of Blub's offset the camera follows, and its limits. */
  follow: {
    amount: 0.6,
    side: 2.2,
    depth: 1.2,
    easeMs: 900,
    /** Room kept either side of Blub's middle. */
    blubHalfWidth: 1.25,
  },
  /** Space between Blub's feet and the action bar, as a share of the height. */
  barGap: 0.04,
  /** However tall the bar, the feet are placed no higher than this share. */
  maxFeet: 0.4,
  /** Nearest and farthest distances drawn. */
  near: 0.1,
  far: 100,
  /** What snack catch must keep in view. */
  snack: { halfWidth: 1.9, height: 3.4 },
  /** Time constant of the move between the two views. */
  easeMs: 250,
};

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
/** A gently domed island: the rim is `drop` below the middle. */
export const ISLAND = { radius: 5.2, drop: 0.9, depth: 0.9, segments: 64 };

/** A spot `degrees` round from the camera: 180 is the back, 90 and 270 sides. */
export const around = (degrees: number, distance: number) => {
  const angle = CAMERA.yaw + (degrees * Math.PI) / 180;
  return { x: Math.sin(angle) * distance, z: Math.cos(angle) * distance };
};

/** Which look the game wears. "classic" is the earlier island in the sky. */
export type Theme = "cozy" | "classic";
export const THEME: Theme = "cozy";

export type PropKind = "pine" | "snowman" | "igloo" | "ice" | "fir" | "goldfir";
export interface Prop {
  kind: PropKind;
  x: number;
  z: number;
  /** The footprint Blub walks round. */
  radius: number;
}

/** Small things scattered round the back: nothing Blub could walk into. */
export interface Scatter {
  count: number;
  /** Distance from the middle. */
  ring: readonly [number, number];
  seed: number;
  /** Lowest and highest, for things that hang in the air. */
  height?: readonly number[];
}

export interface Scenery {
  /** Gradient stops, top to bottom. */
  sky: readonly string[];
  /** Trees and such, used for drawing and walking. */
  props: readonly Prop[];
  /** Flakes; every `sparkleEvery`th one is the sparkle colour. */
  snow: { flake: string; sparkle: string; sparkleEvery: number };
  /** Toys and bedding, shared with the companion. */
  toys: {
    warm: string;
    cool: string;
    mug: string;
    kite: string;
    blanket: string;
    pillow: string;
  };
  /** CSS custom properties for the panel and buttons. */
  ui: Record<
    | "page"
    | "ink"
    | "panel"
    | "panel-line"
    | "panel-width"
    | "disc"
    | "disc-line"
    | "disc-shadow"
    | "label"
    | "bar-back"
    | "warn"
    | "hunger"
    | "fun"
    | "cleanliness"
    | "energy"
    | "debug",
    string
  >;
}

/** Trees of the cozy look: the big golden one stands at the back. */
const firs: readonly Prop[] = [
  { kind: "goldfir", ...around(206, 4.1), radius: 0.8 },
  { kind: "fir", ...around(160, 4.3), radius: 0.7 },
  { kind: "fir", ...around(134, 4.3), radius: 0.45 },
  { kind: "fir", ...around(244, 4.3), radius: 0.55 },
  { kind: "fir", ...around(268, 3.9), radius: 0.4 },
  { kind: "fir", ...around(100, 4.1), radius: 0.45 },
];

export const THEMES: Record<Theme, Scenery> = {
  classic: {
    sky: ["#BDD9F7", "#C7D3F5", "#D1CEF2", "#DBC9F0"],
    props: [
      { kind: "pine", ...around(158, 4.4), radius: 0.55 },
      { kind: "pine", ...around(137, 4.2), radius: 0.45 },
      { kind: "pine", ...around(232, 4.5), radius: 0.45 },
      { kind: "igloo", ...around(200, 4), radius: 1 },
      { kind: "snowman", ...around(262, 3.9), radius: 0.45 },
      { kind: "ice", ...around(96, 4), radius: 0.45 },
      { kind: "ice", ...around(278, 4.3), radius: 0.35 },
    ],
    snow: { flake: "#FFFFFF", sparkle: "#FFFFFF", sparkleEvery: 0 },
    toys: {
      warm: "#FF8C69",
      cool: "#6EC6FF",
      mug: "#4C8273",
      kite: "#FCAEEA",
      blanket: "#BFE3D0",
      pillow: "#FFF1C9",
    },
    ui: {
      page: "#DBC9F0",
      ink: "#2B2A3A",
      panel: "rgb(255 255 255 / 70%)",
      "panel-line": "#2B2A3A",
      "panel-width": "0px",
      disc: "#FFD166",
      "disc-line": "#2B2A3A",
      "disc-shadow": "#2B2A3A",
      label: "rgb(255 255 255 / 70%)",
      "bar-back": "#FFFFFF",
      warn: "#E5484D",
      hunger: "#FF8C69",
      fun: "#B79CFF",
      cleanliness: "#6EC6FF",
      energy: "#B5E24A",
      debug: "rgb(255 255 255 / 85%)",
    },
  },
  cozy: {
    sky: ["#9DBAD8", "#A9C4DD", "#B8CFE4", "#CBDDEC"],
    props: firs,
    snow: { flake: "#F4F8FC", sparkle: "#F2C24E", sparkleEvery: 11 },
    toys: {
      warm: "#E3A857",
      cool: "#6F95BE",
      mug: "#4F77A6",
      kite: "#F2C24E",
      blanket: "#8FB1D4",
      pillow: "#FDF3DA",
    },
    ui: {
      page: "#A9C4DD",
      ink: "#22344F",
      panel: "rgb(253 246 229 / 90%)",
      "panel-line": "#C9973A",
      "panel-width": "2px",
      disc: "#FDF6E5",
      "disc-line": "#765619",
      "disc-shadow": "#C9973A",
      label: "rgb(253 246 229 / 85%)",
      "bar-back": "#FFFFFF",
      warn: "#B4232A",
      hunger: "#F2876A",
      fun: "#9C8BE0",
      cleanliness: "#5FA3DA",
      energy: "#9CC653",
      debug: "rgb(253 246 229 / 90%)",
    },
  },
};

export const SCENERY = THEMES[THEME];
export const PROPS = SCENERY.props;
export const SKY = SCENERY.sky;
export const TOY_COLORS = SCENERY.toys;

/** Scenery of the classic look only. */
export const CLOUDS = { opacity: 0.85, driftMs: 9000, drift: 0.6 };
/** Inner ring, then the fainter outer one. Offsets from the island's radius. */
export const WATER = [
  { inner: 0.1, outer: 0.55, opacity: 0.75 },
  { inner: 0.8, outer: 1.5, opacity: 0.35 },
];

/** The cozy look: ground, backdrop, trees and the little things. */
export const COZY = {
  ground: "#D2E1F0",
  /** How far past the island the snow fades into the backdrop, and from where. */
  fade: { from: 3.9, to: 6.8 },
  /** Which degrees round from the camera the small things may use. */
  band: [85, 275] as const,
  fir: {
    blue: "#6F95BE",
    light: "#93B5D7",
    dark: "#5479A5",
    line: "#3C618F",
    gold: "#D49F38",
    glint: "#FBE29A",
    shade: "#AE7F24",
    trunk: "#60789A",
    star: "#F5C64A",
    ornament: "#F0BC3C",
    /** Points round each tier's ragged skirt. */
    points: 9,
    ornaments: 9,
    glitterRows: 7,
  },
  daisies: { count: 14, ring: [4.15, 4.95], seed: 3 } satisfies Scatter,
  gifts: { count: 6, ring: [4.2, 4.8], seed: 11 } satisfies Scatter,
  dots: {
    count: 46,
    ring: [4.3, 6],
    seed: 7,
    height: [0.1, 3.6],
  } satisfies Scatter,
  stars: {
    count: 9,
    ring: [4.6, 6],
    seed: 19,
    height: [1, 3.8],
  } satisfies Scatter,
  petal: "#FFFDF6",
  heart: "#F0BC3C",
  leaf: "#7E9A62",
  gift: "#8FB1D4",
  giftCream: "#FDF3DA",
  ribbon: "#D49F38",
  swayMs: 2400,
  sway: 0.09,
  twinkleMs: 1800,
  /** The paper backdrop: prints per screen height, drift per second and how
   * much it follows the camera, in tiles. */
  backdrop: {
    tiles: 1.15,
    drift: [0.004, -0.006],
    parallax: 0.012,
    size: 1024,
    grain: 9000,
    flakes: 20,
    trees: 8,
    sprigs: 12,
    specks: 40,
    flake: "#F4F9FD",
    flakeShade: "#6F95BE",
    tree: "#DCE9F5",
    sprig: "#6F93BC",
    speck: "#D9AE55",
    light: "#FFFFFF",
    dark: "#5E7FA6",
  },
};

export const WANDER = {
  start: [0, 0] as const,
  /** Where Blub stands for snack catch. */
  snackZ: 1,
  /** Kept between Blub's centre and the island's edge. */
  margin: 1.8,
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
  /** World units per full waddle cycle, two steps. */
  stride: 0.8,
  /** Happy Blub hops now and then. */
  hop: { everyMs: 5000, ms: 500, height: 0.5 },
};

/** How Blub moves, in the game and on the companion. */
export const MOTION = {
  /** The longest frame taken at once, and the springs' sub-step. */
  maxFrameMs: 100,
  stepMs: 4,
  /** Setting off and arriving: time to full speed, how far out braking
   * starts (in Blub-heights), and the slowest it gets. */
  pace: { startMs: 350, brake: 0.3, min: 0.25 },
  gait: {
    /** Time to ease the waddle in or out. */
    easeMs: 220,
    roll: 0.12,
    bob: 0.1,
    lean: 0.06,
    footLift: 0.16,
    footReach: 0.12,
    /** How far the feet trail the body, radians of the cycle. */
    footDelay: 0.5,
    flipper: 0.35,
    /** The wobble's push on stopping. */
    settle: 0.9,
  },
  blink: {
    gapMs: [2000, 6000] as const,
    ms: 130,
    /** Half shut for this long going down and again coming up. */
    halfMs: 30,
    doubleChance: 0.15,
    doubleGapMs: 140,
  },
  /** Width swells by `amount`; height by `rise` times that, lifting the head. */
  breath: {
    idle: { amount: 0.014, periodMs: 3600, rise: 0.7 },
    asleep: { amount: 0.028, periodMs: 5200, rise: 0.7 },
  },
  flap: {
    gapMs: [3000, 8000] as const,
    ms: 500,
    /** Radians. */
    small: 0.3,
    big: 0.75,
    excited: ["happy", "playing", "petted"] as readonly string[],
    /** The lift through a hop, and the hop height that earns all of it. */
    hop: 0.7,
    hopFull: 0.3,
    /** Radians of trailing per world unit a second of rise or fall. */
    drag: 0.12,
    /** Downward push on landing, radians a second. */
    landKick: 4,
    spring: { hz: 4.5, damping: 0.55 },
  },
  squash: {
    /** Height scale limits. */
    min: 0.8,
    max: 1.12,
    spring: { hz: 5, damping: 0.4 },
    /** Pushes on the height scale, per second. */
    takeoff: 2.6,
    land: -3.8,
    pet: -2,
    pickUp: 2.6,
    /** Higher than this is off the ground, world units. */
    air: 0.03,
    /** The crouch before a hop: how low, and for how long. */
    crouch: 0.84,
    crouchMs: 150,
  },
  /** A tilt, glance and puff when the face changes. */
  react: {
    spring: { hz: 2.5, damping: 0.4 },
    tilt: 0.9,
    glance: 1.2,
    puff: 0.6,
  },
};

/** The box is centred `back` from the middle, away from the camera. */
export const SNOW = {
  count: 110,
  width: 16,
  height: 8,
  depth: 9,
  back: 3,
  size: 0.03,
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
interface ToyConfig {
  weight: number;
  cooldownMs: number;
  ms: readonly number[];
  face: ExpressionName;
  pose: ExpressionName;
}

/**
 * Fun things that turn up while Blub is awake and idle (the scenery is PROPS).
 * `face` and `pose` are expression names. `ms` is how long one stays.
 */
export const TOYS = {
  gapMs: [8000, 20_000],
  /** Quiet time after Blub was busy, so nothing pops up at once. */
  graceMs: 4000,
  puffMs: 400,
  pokeMs: 1200,
  hats: ["party", "beanie", "top"],
  /** All that reduced motion shows, held still. */
  still: ["hat", "sunglasses"],
  kinds: {
    ball: {
      weight: 14,
      cooldownMs: 40_000,
      ms: [14_000, 20_000],
      face: "happy",
      pose: "content",
    },
    newspaper: {
      weight: 10,
      cooldownMs: 60_000,
      ms: [7000, 10_000],
      face: "content",
      pose: "content",
    },
    hat: {
      weight: 12,
      cooldownMs: 40_000,
      ms: [8000, 14_000],
      face: "happy",
      pose: "happy",
    },
    duck: {
      weight: 8,
      cooldownMs: 50_000,
      ms: [6000, 9000],
      face: "petted",
      pose: "content",
    },
    fish: {
      weight: 8,
      cooldownMs: 50_000,
      ms: [5000, 8000],
      face: "hungry",
      pose: "content",
    },
    umbrella: {
      weight: 6,
      cooldownMs: 60_000,
      ms: [7000, 11_000],
      face: "content",
      pose: "content",
    },
    scarf: {
      weight: 7,
      cooldownMs: 60_000,
      ms: [8000, 14_000],
      face: "petted",
      pose: "petted",
    },
    sunglasses: {
      weight: 8,
      cooldownMs: 50_000,
      ms: [7000, 12_000],
      face: "content",
      pose: "content",
    },
    kite: {
      weight: 6,
      cooldownMs: 60_000,
      ms: [8000, 12_000],
      face: "happy",
      pose: "happy",
    },
    cocoa: {
      weight: 9,
      cooldownMs: 50_000,
      ms: [6000, 10_000],
      face: "petted",
      pose: "content",
    },
    snowflake: {
      weight: 6,
      cooldownMs: 50_000,
      ms: [5000, 6000],
      face: "happy",
      pose: "content",
    },
  } satisfies Record<string, ToyConfig>,
  /** The ball, in world units. `head` is Blub's crown above the floor. */
  ball: {
    radius: 0.27,
    reach: 1,
    batDistance: 1.7,
    flightMs: 800,
    peak: 0.8,
    head: 2.25,
    headChance: 0.3,
    /** Never nearer the camera than this, clear of the action bar. */
    maxZ: 1.2,
    chaseSpeed: 1.4,
  },
  /** Animation timings, ms. The swings are per radian of a sine wave. */
  motion: {
    pageEveryMs: 3200,
    pageFlipMs: 600,
    nodMs: 420,
    squeezeMs: 250,
    juggleMs: 450,
    scarfMs: 500,
    kiteMs: 700,
    steamMs: 1600,
    flakeFallMs: 3000,
    flakeSwayMs: 350,
    ballSpinMs: 600,
    /** The companion's ball, from side to side over its head. */
    ballJuggleMs: 1200,
  },
  /** Blanket and pillow. */
  sleep: { inMs: 600, outMs: 800 },
};

/** The embeddable companion (widget and extension). Sizes are CSS pixels. */
export const COMPANION = {
  /** Blub's standing height. */
  size: 96,
  sizes: { s: 64, m: 96, l: 128 },
  /** The soft light from below, whatever the game's theme. */
  bounceLight: "#C7D3F5",
  /** Canvas side and empty strip under the feet, as multiples of the height. */
  canvas: 2,
  floorPad: 0.1,
  /** Radians the camera looks down. */
  pitch: 0.14,
  fps: 30,
  maxFrameMs: 100,
  /** Gap from the side edge when first shown. */
  margin: 16,
  /**
   * The strip Blub lives in, along the bottom: its height in Blub-heights (what
   * is above 1 is room to hop) and its gap from the edge in pixels.
   */
  roam: { bottomStrip: 1.2, bottomMargin: 8 },
  /** Walking speed in Blub-heights per second. */
  speed: 0.7,
  /** Turning on the spot before setting off. */
  turnMs: 300,
  /** Sideways heading: a profile, a touch toward the viewer so an eye shows. */
  profile: 1.35,
  /** Distance per waddle step, in Blub-heights, and the flippers' swing. */
  stepLength: 0.22,
  armSwing: 1,
  pauseMs: [800, 3500],
  /** Time between tricks, multiplied per silliness level. */
  trickGapMs: [4000, 9000],
  silliness: { low: 3, normal: 1, high: 0.35 },
  /** `gentle` ones are all that reduced motion allows. */
  tricks: {
    wobble: { weight: 10, cooldownMs: 20_000, ms: [3000, 6000] },
    spin: { weight: 8, cooldownMs: 25_000, ms: [1200, 1800] },
    hop: { weight: 10, cooldownMs: 15_000, ms: [700, 700] },
    slide: { weight: 8, cooldownMs: 30_000, ms: [6000, 6000] },
    faceplant: { weight: 5, cooldownMs: 45_000, ms: [2800, 3200] },
    chase: { weight: 8, cooldownMs: 40_000, ms: [3000, 6000] },
    peek: { weight: 6, cooldownMs: 45_000, ms: [9000, 12_000] },
    sneeze: { weight: 7, cooldownMs: 30_000, ms: [1700, 1700] },
    dance: { weight: 8, cooldownMs: 30_000, ms: [3000, 5000] },
    nap: { weight: 5, cooldownMs: 60_000, ms: [9000, 15_000], gentle: true },
    look: { weight: 12, cooldownMs: 8000, ms: [2000, 3500], gentle: true },
    // Props (the popup can turn these off).
    hat: { weight: 7, cooldownMs: 40_000, ms: [6000, 9000], gentle: true },
    read: { weight: 6, cooldownMs: 60_000, ms: [6000, 9000], gentle: true },
    ball: { weight: 7, cooldownMs: 45_000, ms: [5000, 7000] },
    cocoa: { weight: 5, cooldownMs: 50_000, ms: [5000, 7000] },
  },
  jumpMs: 900,
  dizzyMs: 2500,
  /** How much of a yawn comes before the nap. */
  yawnMs: 1600,
  /** Belly slide speed and chase speed, as multiples of walking. */
  slideSpeed: 3.5,
  chaseSpeed: 1.8,
  /** How near the cursor a chase stops, and a peek's centre from the edge. */
  chaseStop: 0.8,
  /** A cursor this close to the floor, in Blub-heights, can be chased. */
  chaseNear: 2.5,
  peekAt: 0.1,
  /** Pointing at the cursor. Distances are in Blub-heights. */
  point: {
    chance: 0.5,
    durationMs: [1000, 3000],
    cooldownMs: 8000,
    /** A cursor closer than this is about to click: don't point. */
    minDistance: 0.8,
    /** It points when the cursor moves this fast, or rests this near. */
    fastPxPerMs: 1.2,
    /** Speed is measured over this long, whatever the mouse's event rate. */
    sampleMs: 40,
    /** A pause this long starts the measurement again. */
    pauseMs: 100,
    dwellMs: 400,
    near: 3,
    /** A cursor this close to straight above gets both flippers. */
    aboveBand: 0.6,
    /** Radians turned toward the side, and the flipper lifts. */
    turn: 0.5,
    raise: 1.2,
    raiseUp: 0.6,
    /** About how long the pose takes to come and go. */
    easeMs: 200,
    /** How far the face follows the cursor, [across, up] radians, and the
     * distance at which it is all the way there. */
    gaze: [0.09, 0.04],
    gazeRange: 3,
  },
  /** Speech bubbles. `gapTimes` scales the gap per "Chatty" level. */
  bubble: {
    minGapMs: 12_000,
    maxGapMs: 35_000,
    showMs: [2500, 4000],
    fadeMs: 250,
    gapTimes: { rarely: 1, often: 0.4 },
    font: "600 14px/1.3 system-ui, sans-serif",
    maxWidth: 220,
    /** Pixels kept clear of the viewport edges, and between tail and head. */
    inset: 6,
    tailGap: 9,
    tailEdge: 16,
    /** Where the tail sits along the bubble, when there is room. */
    lean: 0.3,
  },
  /** Falling physics, in Blub-heights. */
  gravity: 14,
  bounce: 0.4,
  restSpeed: 1,
  /** Dangling: radians of swing per pixel/s of drag, its limit and settling. */
  swingPerPx: 0.0015,
  maxSwing: 0.7,
  swingEaseMs: 160,
  /** Flipper lift while dangling. */
  dangleRaise: 0.8,
  /** Shaking: this many turnarounds, at this speed (px/ms), inside the window. */
  shake: { turns: 4, speed: 0.6, windowMs: 900 },
  /** A press that moves further than this is a drag, not a click. */
  dragPx: 5,
  /** Blub's clickable ellipse, as [width, height] multiples of the height. */
  hit: { up: [1, 1], lying: [1.3, 0.8] },
};
