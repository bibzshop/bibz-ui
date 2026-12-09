#!/usr/bin/env node
/** Static hosting: serve the app for every route (404.html = index.html). */
import { copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "../apps/site/dist");
copyFileSync(join(dist, "index.html"), join(dist, "404.html"));
console.log("spa-fallback: dist/404.html");
