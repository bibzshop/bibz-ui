/**
 * Every demo and every source of the registry, each one an `import()`. Kept apart from the
 * catalogue: the names of a thousand files are heavy, and only a page that shows one needs them.
 */
import { type DemoModule, type PrimitivesId, SOURCE_PRIMITIVES } from "./catalog";

const demos = import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx");
// The same demos with every registry import resolved to its twin (scripts/primitives/vite-plugin.mjs).
const demosOn: Record<PrimitivesId, typeof demos> = {
  radix: demos,
  "base-ui": import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx", { query: "?primitives=base-ui" }),
  "ui-sdk": import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx", { query: "?primitives=ui-sdk" }),
};
const sources = import.meta.glob<string>("../../../registry/**/*.{ts,tsx,css,json}", {
  query: "?raw",
  import: "default",
});

const key = (path: string) => `../../../registry/${path}`;

export function demo(family: string, name: string, lib: PrimitivesId): Promise<DemoModule> {
  const load = demosOn[lib][key(`${family}/demos/${name}.tsx`)];
  return load ? load() : Promise.reject(new Error(`No demo for ${family}/${name}`));
}

/** A file on a library: its twin (`x.base-ui.tsx`) when it has one, else the file itself. */
export function source(path: string, lib: PrimitivesId = SOURCE_PRIMITIVES): Promise<string> | undefined {
  const twin = lib === SOURCE_PRIMITIVES ? path : path.replace(/\.(tsx?)$/, `.${lib}$&`);
  return (sources[key(twin)] ?? sources[key(path)])?.();
}
