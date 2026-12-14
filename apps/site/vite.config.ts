import { cpSync, createReadStream, existsSync, statSync } from "node:fs";
import { join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { primitives } from "../../scripts/primitives/vite-plugin.mjs";

const registry = fileURLToPath(new URL("../../registry", import.meta.url));

/**
 * Excalidraw's hand-drawn fonts, served from the package instead of its CDN: in dev from
 * node_modules, at build copied into `dist/excalidraw/fonts`. The whiteboard demos pass
 * `assetPath="/excalidraw/"`; nothing is committed.
 */
function excalidrawFonts(): Plugin {
  const fonts = fileURLToPath(new URL("../../node_modules/@excalidraw/excalidraw/dist/prod/fonts", import.meta.url));
  const prefix = "/excalidraw/fonts/";
  let outDir = "dist";
  return {
    name: "bibz-excalidraw-fonts",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split("?")[0];
        if (!path?.startsWith(prefix)) return next();
        const file = normalize(join(fonts, decodeURIComponent(path.slice(prefix.length))));
        if (!file.startsWith(fonts) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader("Content-Type", "font/woff2");
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      cpSync(fonts, join(outDir, "excalidraw/fonts"), { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [primitives(), react(), tailwindcss(), excalidrawFonts()],
  resolve: {
    alias: {
      "@/registry": registry,
      "@site": fileURLToPath(new URL("./src", import.meta.url)),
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
