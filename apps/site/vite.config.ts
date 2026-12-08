import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const registry = fileURLToPath(new URL("../../registry", import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@/registry": registry,
      "@site": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // The registry sits outside the app root, so Vite would only discover its dependencies
  // (and each icon set's hundreds of per-icon files) the first time a page imports them,
  // re-optimise mid-session and answer 504 to the import in flight. Crawl it at start-up.
  optimizeDeps: { entries: ["index.html", "../../registry/**/*.{ts,tsx}"] },
  server: { port: 5175 },
  preview: { port: 5175 },
});
