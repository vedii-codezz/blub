import { defineConfig } from "vite";

const NOTICE =
  "/*! Blub (MIT). Includes three.js (MIT): Copyright \u00a9 2010-2026 three.js authors */";

// Two classic scripts into dist-extension/: content.js, then popup.js (with
// --mode popup). extension/public is copied beside them.
export default defineConfig(({ mode }) => {
  const entry = mode === "popup" ? "popup" : "content";
  return {
    publicDir: "extension/public",
    build: {
      outDir: "dist-extension",
      // three.js is bundled: its MIT licence asks to keep this notice.
      rolldownOptions: { output: { postBanner: NOTICE } },
      emptyOutDir: entry === "content",
      lib: {
        entry: `extension/${entry}.ts`,
        formats: ["iife"],
        name: "BlubExtension",
        fileName: () => `${entry}.js`,
      },
    },
  };
});
