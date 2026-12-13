import { defineConfig } from "vite";

// Declared here to avoid adding @types/node for one variable.
declare const process: { env: Record<string, string | undefined> };

// GitHub Pages sets VITE_BASE to the repo path; everywhere else serves at "/".
export default defineConfig({ base: process.env.VITE_BASE ?? "/" });
