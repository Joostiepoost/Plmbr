import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // Relative base so the build works on GitHub Pages sub-paths and as a hosted artifact.
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@plmbr/music-core": r("../../packages/music-core/src/index.ts"),
      "@plmbr/rules": r("../../packages/rules/src/index.ts"),
      "@plmbr/content": r("../../packages/content/src/index.ts"),
    },
  },
  build: { target: "es2022", chunkSizeWarningLimit: 2500 },
});
