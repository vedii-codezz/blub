/** Where Blub was last, as a share of the width. All that a page keeps. */
export interface Place {
  x: number;
}

export interface PlaceStore {
  load(): Promise<Place | null>;
  save(place: Place): Promise<void>;
}

export const PLACE_KEY = "blub.companion.place";

const share = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;

export function parsePlace(value: unknown): Place | null {
  const v = value as Partial<Place> | null;
  return v && share(v.x) ? { x: v.x! } : null;
}

// Storage errors must never break the page: Blub just starts in its corner.
export const localPlace: PlaceStore = {
  async load() {
    try {
      return parsePlace(JSON.parse(localStorage.getItem(PLACE_KEY) ?? "null"));
    } catch {
      return null;
    }
  },
  async save(place) {
    try {
      localStorage.setItem(PLACE_KEY, JSON.stringify(place));
    } catch {
      // Full or blocked.
    }
  },
};
