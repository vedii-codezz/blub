/** When Blub speaks and what it says. Pure: time and random are passed in. */
import { COMPANION } from "../game/config";
import type { ExpressionName } from "../render/expressions";
import { between } from "./behaviour";
import { PHRASES, type Group, type Line } from "./phrases";
import type { Activity, Roam } from "./roam";

export type Chatty = "off" | keyof typeof COMPANION.bubble.gapTimes;
/** Things the person did, which are answered at once. */
export type ChatEvent = "click" | "trick";

export interface Said {
  text: string;
  face?: ExpressionName;
  group: Group;
}

export interface Chatter {
  said: Said | null;
  until: number;
  /** When the next unprompted line is due. */
  nextAt: number;
  recent: readonly string[];
  activity: Activity | null;
  /** Changes whenever Blub starts something new. */
  mark: string;
  pointing: boolean;
}

const GROUPS: Record<Activity, Group | null> = {
  idle: "idle",
  walk: "idle",
  wobble: "idle",
  look: "idle",
  spin: "dance",
  dance: "dance",
  hop: "hop",
  slide: "slide",
  faceplant: "faceplant",
  nap: "nap",
  sneeze: "sneeze",
  peek: "peek",
  chase: "chase",
  hat: "hat",
  read: "read",
  ball: "ball",
  cocoa: "cocoa",
  // These speak through events.
  jump: null,
  dizzy: null,
  held: null,
  fall: null,
};

const text = (line: Line) => (typeof line === "string" ? line : line[0]);

/** A line from the group that isn't one of the recent ones. */
export function pickLine(
  group: Group,
  recent: readonly string[],
  rand: () => number,
): Said {
  const fresh = (PHRASES[group] as readonly Line[]).filter(
    (line) => !recent.includes(text(line)),
  );
  const line = fresh[Math.floor(rand() * fresh.length)];
  return typeof line === "string"
    ? { text: line, group }
    : { text: line[0], face: line[1], group };
}

const gap = (level: Chatty, rand: () => number) => {
  const { minGapMs, maxGapMs, gapTimes } = COMPANION.bubble;
  const times = level === "off" ? 1 : gapTimes[level];
  return between([minGapMs, maxGapMs], rand) * times;
};

export const createChatter = (
  now: number,
  rand: () => number,
  level: Chatty,
): Chatter => ({
  said: null,
  until: 0,
  nextAt: now + gap(level, rand),
  recent: [],
  activity: null,
  mark: "",
  pointing: false,
});

/** A change of level takes effect now, not after the old gap. */
export const setLevel = (
  chatter: Chatter,
  now: number,
  rand: () => number,
  level: Chatty,
): Chatter => ({
  ...chatter,
  said: level === "off" ? null : chatter.said,
  nextAt: now + gap(level, rand),
});

function speak(
  chatter: Chatter,
  group: Group,
  now: number,
  rand: () => number,
  level: Chatty,
): Chatter {
  const said = pickLine(group, chatter.recent, rand);
  const until = now + between(COMPANION.bubble.showMs, rand);
  return {
    ...chatter,
    said,
    until,
    nextAt: until + gap(level, rand),
    recent: [...chatter.recent, said.text].slice(-3),
  };
}

export function chat(
  chatter: Chatter,
  state: Roam,
  now: number,
  rand: () => number,
  {
    level,
    motion,
    event,
  }: { level: Chatty; motion: boolean; event?: ChatEvent },
): Chatter {
  const { activity, target } = state;
  // A peek begins once Blub is at the edge, not when it sets off.
  const travelling = activity === "peek" && target !== null;
  const mark = travelling ? "" : activity;
  const started = mark !== "" && mark !== chatter.mark;
  const pointing = state.point !== null;
  let next: Chatter = { ...chatter, activity, mark, pointing };
  if (level === "off" || activity === "held") return { ...next, said: null };

  const landed =
    chatter.activity === "fall" && activity === "dizzy"
      ? "dizzy"
      : chatter.activity === "fall" && activity === "idle"
        ? "dropped"
        : undefined;
  const reaction = event ?? landed;
  // Reduced motion answers clicks and nothing else.
  if (reaction && (motion || reaction === "click" || reaction === "trick"))
    return speak(next, reaction, now, rand, level);

  // A point may come with a remark, but never sooner than the gap allows.
  if (motion && pointing && !chatter.pointing && now >= next.nextAt)
    return speak(next, "point", now, rand, level);

  const group = travelling ? null : GROUPS[activity];
  // Gone when its time is up, or when a different trick makes it untrue.
  const stale =
    next.said &&
    (now >= next.until ||
      (started && group && group !== "idle" && group !== next.said.group));
  if (stale) next = { ...next, said: null };
  // Unprompted lines wait for the next start, so tricks get theirs too.
  return motion && !next.said && started && group && now >= next.nextAt
    ? speak(next, group, now, rand, level)
    : next;
}
