import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { primitives } from "./scripts/primitives/vite-plugin.mjs";

export default defineConfig({
  plugins: [primitives()],
  resolve: { alias: { "@/registry": fileURLToPath(new URL("./registry", import.meta.url)) } },
  test: {
    environment: "happy-dom",
    include: ["tests/**/*.test.{ts,tsx}", "registry/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    // A demo may mount ten thousand rows (data-table): the default 5 s is too tight.
    testTimeout: 20000,
  },
});
