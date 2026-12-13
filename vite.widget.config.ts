import { defineConfig } from "vite";

const NOTICE =
  "/*! Blub (MIT). Includes three.js (MIT): Copyright \u00a9 2010-2026 three.js authors */";

// Two builds into dist-widget/: blub.mjs (import mountBlub) and, with
// --mode script, blub.js (a script tag).
export default defineConfig(({ mode }) => {
  const script = mode === "script";
  return {
    publicDir: false,
    build: {
      outDir: "dist-widget",
      // three.js is bundled: its MIT licence asks to keep this notice.
      rolldownOptions: { output: { postBanner: NOTICE } },
      emptyOutDir: !script,
      lib: {
        entry: script ? "src/companion/script.ts" : "src/companion/index.ts",
        formats: [script ? "iife" : "es"],
        name: "BlubScript",
        fileName: () => (script ? "blub.js" : "blub.mjs"),
      },
    },
  };
});
