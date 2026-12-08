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
  server: { port: 5175 },
  preview: { port: 5175 },
});
