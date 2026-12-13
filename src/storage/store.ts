import type { PetState } from "../game/pet";

export const SAVE_VERSION = 1;

export interface Settings {
  reducedMotion?: boolean;
  gist: null; // TODO (M8)
}

export interface Save {
  version: typeof SAVE_VERSION;
  pet: PetState;
  settings: Settings;
}

export interface SaveStore {
  load(): Promise<Save | null>;
  save(data: Save): Promise<void>;
}
