import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@plmbr/music-core": r("./packages/music-core/src/index.ts"),
      "@plmbr/rules": r("./packages/rules/src/index.ts"),
      "@plmbr/content": r("./packages/content/src/index.ts"),
    },
  },
  test: { include: ["packages/*/test/**/*.test.ts"] },
});
