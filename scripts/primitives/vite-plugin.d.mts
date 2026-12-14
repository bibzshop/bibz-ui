import type { Plugin } from "vite";

/** Resolves registry imports to their twins below a module imported with `?primitives=<id>`. */
export function primitives(): Plugin;
