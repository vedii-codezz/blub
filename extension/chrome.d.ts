/** Only the parts of the extension API used here. */
declare namespace chrome {
  namespace storage {
    type Changes = Record<string, { newValue?: unknown }>;
    const local: {
      get(key: string): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
    };
    const onChanged: {
      addListener(heard: (changes: Changes, area: string) => void): void;
      removeListener(heard: (changes: Changes, area: string) => void): void;
    };
  }
  namespace tabs {
    function query(filter: {
      active: boolean;
      currentWindow: boolean;
    }): Promise<{ url?: string }[]>;
  }
}
