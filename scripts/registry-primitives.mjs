#!/usr/bin/env node
/**
 * Writes the registry of each other primitive library (docs/primitives.md) after
 * `shadcn build` (run by `pnpm registry:build`): apps/site/public/r/base-ui/ and
 * apps/site/public/r/ui-sdk/ hold every item of apps/site/public/r/ under the same
 * name, where each file with a twin carries the twin's code and the dependencies
 * are the ones that code needs (`scripts/primitives/index.mjs`, `itemOn`).
 *
 * A project picks a library by its registry URL:
 *   "@bibz": "https://ui.bibz-lab.fr/r/base-ui/{name}.json"
 * Then `registry-split.mjs` splits each of the three folders.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { itemOn, OTHER_PRIMITIVES, PRIMITIVES, ROOT } from "./primitives/index.mjs";

const out = join(ROOT, "apps/site/public/r");
const rootReg = JSON.parse(readFileSync(join(ROOT, "registry.json"), "utf8"));
const sources = new Map();
for (const inc of rootReg.include) {
  const dir = join(ROOT, dirname(inc));
  for (const item of JSON.parse(readFileSync(join(ROOT, inc), "utf8")).items) sources.set(item.name, { item, dir });
}
const PRIMITIVE_PACKAGES = new Set(PRIMITIVES.flatMap((p) => p.packages));
const depName = (d) => (d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);
const index = JSON.parse(readFileSync(join(out, "registry.json"), "utf8"));

/** The built item on a library: twin contents, and its dependencies as `itemOn` derives them. */
function onLibrary(built, lib) {
  const source = sources.get(built.name);
  if (!source) return built;
  const on = itemOn(source.item, source.dir, lib);
  if (!on.twins.length) return built;
  const twins = new Map(on.files.filter((f) => f.twin).map((f) => [join(source.dir, f.path), f.abs]));
  // The built list keeps shadcn's resolved versions; only the primitive packages change.
  const wanted = new Set((on.dependencies ?? []).map(depName));
  const kept = (built.dependencies ?? []).filter((d) => !PRIMITIVE_PACKAGES.has(depName(d)) || wanted.has(depName(d)));
  const added = (on.dependencies ?? []).filter(
    (d) => PRIMITIVE_PACKAGES.has(depName(d)) && !kept.some((k) => depName(k) === depName(d)),
  );
  const dependencies = [...kept, ...added];
  return {
    ...built,
    ...(dependencies.length ? { dependencies } : { dependencies: undefined }),
    ...(on.registryDependencies ? { registryDependencies: on.registryDependencies } : {}),
    files: built.files?.map((f) => {
      const twin = twins.get(join(ROOT, f.path));
      return twin && f.content !== undefined ? { ...f, content: readFileSync(twin, "utf8") } : f;
    }),
  };
}

for (const lib of OTHER_PRIMITIVES) {
  const dir = join(out, lib);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let twinned = 0;
  for (const file of readdirSync(out).filter((f) => f.endsWith(".json") && f !== "registry.json")) {
    const built = JSON.parse(readFileSync(join(out, file), "utf8"));
    const item = onLibrary(built, lib);
    if (item !== built) twinned++;
    writeFileSync(join(dir, file), `${JSON.stringify(item, null, 2)}\n`);
  }
  const libIndex = {
    ...index,
    name: `${index.name}-${lib}`,
    items: index.items.map((entry) => {
      const { files, ...item } = onLibrary({ ...entry, files: undefined }, lib);
      return entry.files ? { ...item, files: entry.files } : item;
    }),
  };
  writeFileSync(join(dir, "registry.json"), `${JSON.stringify(libIndex, null, 2)}\n`);
  console.log(`registry: ${lib} — ${index.items.length} items, ${twinned} with their own code`);
}
