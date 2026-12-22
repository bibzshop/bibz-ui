import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { primitives } from "../../scripts/primitives/vite-plugin.mjs";
import { componentCount, excalidrawFonts, isRareIcon, pageFiles, splitIcons, themeFirst } from "./build/plugins.ts";

const registry = fileURLToPath(new URL("../../registry", import.meta.url));

export default defineConfig({
  plugins: [primitives(), splitIcons(), react(), tailwindcss(), excalidrawFonts(), themeFirst(), pageFiles()],
  define: { __COMPONENT_COUNT__: componentCount() },
  resolve: {
    alias: {
      "@/registry": registry,
      "@site": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // What every icon is made with, apart from the icons.
            { name: "icon-base", test: /lucide-react[\\/]dist[\\/]esm[\\/](?!icons)|icons[\\/]swappable/, priority: 3 },
            { name: "all-icons", test: isRareIcon, priority: 2 },
            {
              // Icons travel with the pages that draw them; sets of a few icons join the common chunk.
              name: "icons",
              test: /virtual:bibz-icon|[\\/]lucide-react[\\/]/,
              entriesAware: true,
              entriesAwareMergeThreshold: 12_000,
            },
          ],
        },
      },
    },
  },
  // Two ways a dependency could be re-optimised mid-session, answering 504 to the import in
  // flight. The registry sits outside the app root, so Vite would discover its dependencies
  // only when a page first imports them: crawl it at start-up (`entries`). And a cache made
  // before the icon module gained imports would be stale: the icon packages are plain ESM,
  // so they are served as they are, never pre-bundled (`exclude`).
  optimizeDeps: {
    entries: ["index.html", "../../registry/**/*.{ts,tsx}"],
    exclude: [
      "lucide-react",
      "@tabler/icons-react",
      "@phosphor-icons/react",
      "@hugeicons/core-free-icons",
      "@hugeicons/react",
    ],
  },
  server: { port: 5175 },
  preview: { port: 5175 },
});
