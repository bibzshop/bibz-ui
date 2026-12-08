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
  // The icon packages are served as they are, never pre-bundled: a pre-bundle cache
  // made before the icon module gained imports would be re-optimised mid-session
  // (504 "Outdated Optimize Dep") and a set would fail to load. They are plain ESM.
  optimizeDeps: {
    exclude: ["lucide-react", "@tabler/icons-react", "@phosphor-icons/react", "@hugeicons/core-free-icons", "@hugeicons/react"],
  },
  server: { port: 5175 },
  preview: { port: 5175 },
});
