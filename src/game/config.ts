/** All tunables. Pure data: no DOM, no Three.js. */

export const TICK_MS = 1000;
export const SAVE_INTERVAL_MS = 10_000;
/** Longest frame gap fed to the tick accumulator (e.g. after a hidden tab). */
export const MAX_FRAME_MS = 5000;

export const START_NEED = 100;
export const DEFAULT_NAME = "Blub";
export const NAME_MAX_LENGTH = 20;

export const RENDER_SIZE = 192;
export const CAMERA = { fov: 35, distance: 6, height: 0.3 };
export const LIGHT = {
  ambient: 2,
  directional: 1.5,
  position: [2, 3, 4] as const,
};
export const BLOB = { radius: 1, segments: 32, squash: 0.9 };
export const BOB = { periodMs: 2400, height: 0.12, reducedHeight: 0.03 };
export const FACE = { textureSize: 32, scale: 1.2 };

/** DESIGN.md palette values used by the renderer. */
export const COLORS = {
  body: "#8FE3C8",
  blush: "#FF9EB5",
  ink: "#2B2A3A",
  background: "#FDF3E7",
  light: "#FFFFFF",
};
