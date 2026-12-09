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
