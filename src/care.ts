/**
 * Looking after one Blub: the actions, their button locks, petting and the
 * sleep timer. Shared by the game and the companion. No DOM; time is passed in:
 * `now` is the wall clock, `frame` a monotonic one.
 */
import { ACTION_MS, FEED_COOLDOWN_MS, PET_REACTION_MS } from "./game/config";
import { clean, feed, pat, play, simulate, toggleSleep } from "./game/pet";
import type { Action } from "./render/expressions";
import type { Save } from "./storage/store";

export type CareId = "feed" | "play" | "clean" | "sleep";

const ACTIONS: Record<
  Exclude<CareId, "sleep">,
  { apply: typeof feed; pose: Action; lockMs: number }
> = {
  feed: {
    apply: feed,
    pose: "eating",
    lockMs: Math.max(ACTION_MS, FEED_COOLDOWN_MS),
  },
  play: { apply: play, pose: "playing", lockMs: ACTION_MS },
  clean: { apply: clean, pose: "cleaning", lockMs: ACTION_MS },
};

/** `save.pet` is updated in place. Cooldowns and poses are never saved. */
export function createCare(save: Save) {
  let sleptMs = 0;
  let pose: { name: Action; until: number } | null = null;
  let lockedUntil: Partial<Record<CareId, number>> = {};
  let lastPatAt = -Infinity;

  const advance = (now: number) => {
    ({ pet: save.pet, sleptMs } = simulate(save.pet, now, sleptMs));
  };
  const action = (frame: number) =>
    pose && frame < pose.until ? pose.name : null;

  return {
    save,
    advance,
    action,
    show(name: Action | null, until = 0) {
      pose = name && { name, until };
    },
    disabled: (id: CareId, frame: number) =>
      (save.pet.sleeping && id !== "sleep") || frame < (lockedUntil[id] ?? 0),
    press(id: CareId, now: number, frame: number) {
      advance(now);
      if (id === "sleep") {
        save.pet = toggleSleep(save.pet);
        sleptMs = 0;
        pose = null;
        return;
      }
      const { apply, pose: name, lockMs } = ACTIONS[id];
      save.pet = apply(save.pet);
      pose = { name, until: frame + ACTION_MS };
      lockedUntil[id] = frame + lockMs;
    },
    /** Tap-to-pet. False when ignored; a running action isn't interrupted. */
    stroke(now: number, frame: number) {
      const running = action(frame);
      if (running && running !== "petted") return false;
      advance(now);
      const patted = pat(save.pet, frame, lastPatAt);
      if (patted === save.pet) return false;
      save.pet = patted;
      lastPatAt = frame;
      pose = { name: "petted", until: frame + PET_REACTION_MS };
      return true;
    },
    /** Takes over a save written elsewhere. */
    adopt(other: Save) {
      save.pet = other.pet;
      if (!save.pet.sleeping) sleptMs = 0;
      else pose = null;
    },
    /** For a fresh Blub: forgets locks and timers. */
    forget() {
      sleptMs = 0;
      pose = null;
      lockedUntil = {};
      lastPatAt = -Infinity;
    },
  };
}
