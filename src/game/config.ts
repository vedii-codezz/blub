/** All tunables. Pure data: no DOM, no Three.js. */

export const TICK_MS = 1000;
export const SAVE_INTERVAL_MS = 10_000;
/** Longest frame gap fed to the tick accumulator (e.g. after a hidden tab). */
export const MAX_FRAME_MS = 5000;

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
/** Radians and world units. */
export const WADDLE = {
  periodMs: 2400,
  height: 0.09,
  roll: 0.06,
  flipper: 0.14,
  /** Flipper flaps per waddle cycle. */
  flapRate: 4,
};
/** Size of the face sprite in render pixels, and its height above centre. */
export const FACE = { width: 20, height: 10, y: 0.12 };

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
  background: "#FDF3E7",
};
