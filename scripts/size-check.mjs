#!/usr/bin/env node
/**
 * What the package costs an application (`pnpm size`, after the package build), and
 * that it stays that way:
 *  - each import of the table, bundled and minified by Vite with React left out, weighs
 *    less than its limit in gzip (entry and static chunks, lazy ones excluded);
 *  - the light families reach no optional peer, so a plain `pnpm add @bibzshop/ui` is
 *    enough for them;
 *  - every npm package the build imports is declared in packages/ui/package.json.
 *
 * Over a limit: find what the component started to import, or raise the limit on purpose.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), "../packages/ui");
const dist = join(pkgDir, "dist");
if (!existsSync(join(dist, "core/index.js"))) {
  console.error("size-check: no build. Run `pnpm --filter @bibzshop/ui build` first.");
  process.exit(1);
}

/** [what, code (`~/` is the package), limit in kB gzip] */
const BUDGET = [
  ["cn", 'export { cn } from "~/core"', 11],
  ["one icon", 'export { ChevronDown } from "~/icons"', 3.5],
  ["ThemeProvider", 'export { ThemeProvider } from "~/theme"', 26],
  ["themeScript", 'export { themeScript } from "~/theme"', 20],
  ["Button", 'export { Button } from "~/button"', 16],
  ["Button from the family", 'export { Button } from "~/base"', 16],
  ["Dialog", 'export * from "~/dialog"', 37],
  ["Select", 'export * from "~/select"', 56],
  ["Sidebar", 'export * from "~/sidebar"', 64],
  ["DataTable", 'export { DataTable } from "~/data-table"', 110],
  ["Kanban", 'export * from "~/kanban"', 72],
  ["PromptInput", 'export * from "~/prompt-input"', 78],
  ["Reveal", 'export * from "~/reveal"', 43],
];
const LIGHT = ["core", "base", "patterns", "motion", "fx", "gantt", "agents"];

const kb = (n) => n / 1024;
async function measure(code) {
  const entry = join(dist, ".size-entry.js");
  writeFileSync(
    entry,
    code.replace(/~\/([\w-]+)/g, (_, name) =>
      existsSync(join(dist, `${name}.js`)) ? `./${name}.js` : `./${name}/index.js`,
    ),
  );
  const result = await build({
    root: pkgDir,
    configFile: false,
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    build: {
      write: false,
      minify: true,
      lib: { entry, formats: ["es"] },
      rolldownOptions: { external: [/^react($|\/|-dom)/] },
    },
  });
  const chunks = new Map([result].flat()[0].output.map((o) => [o.fileName, o]));
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name) || !chunks.has(name)) return;
    seen.add(name);
    for (const next of chunks.get(name).imports ?? []) visit(next);
  };
  visit([...chunks.values()].find((o) => o.isEntry).fileName);
  const text = [...seen].map((name) => chunks.get(name).code ?? "").join("");
  return { raw: kb(text.length), gzip: kb(gzipSync(text).length) };
}

const errors = [];
try {
  for (const [what, code, limit] of BUDGET) {
    const { raw, gzip } = await measure(code);
    const over = gzip > limit;
    if (over) errors.push(`${what}: ${gzip.toFixed(1)} kB gzip, over its ${limit} kB`);
    console.log(
      `${over ? "✗" : "✓"} ${what.padEnd(24)} ${gzip.toFixed(1).padStart(6)} / ${String(limit).padEnd(4)} kB gzip   ${raw.toFixed(0).padStart(5)} kB`,
    );
  }
} finally {
  rmSync(join(dist, ".size-entry.js"), { force: true });
}

// ── what each family reaches ────────────────────────────────────────────
const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const nameOf = (spec) =>
  spec
    .split("/")
    .slice(0, spec.startsWith("@") ? 2 : 1)
    .join("/");
function reach(entry) {
  const files = new Set([entry]);
  const packages = new Set();
  for (const file of files)
    for (const m of readFileSync(file, "utf8").matchAll(
      /^(?:import|export)\s[^;]*?from "([^"]+)";|^import "([^"]+)";|\bimport\("([^"]+)"\)/gm,
    )) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (!spec.startsWith(".")) packages.add(nameOf(spec));
      else if (spec.endsWith(".js")) files.add(join(dirname(file), spec));
    }
  return packages;
}
const families = Object.keys(pkg.exports).filter((k) => existsSync(join(dist, k, "index.js")));
for (const family of families) {
  const packages = reach(join(dist, family, "index.js"));
  const extra = [...packages].filter((p) => pkg.peerDependenciesMeta[p]?.optional);
  if (LIGHT.includes(family.slice(2)) && extra.length)
    errors.push(`${family} must stay light, but reaches ${extra.join(", ")}`);
  const unknown = [...packages].filter((p) => !pkg.dependencies[p] && !pkg.peerDependencies[p]);
  if (unknown.length) errors.push(`${family} imports ${unknown.join(", ")}, missing from packages/ui/package.json`);
}

if (errors.length) {
  console.error(`size-check: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}
console.log(`size-check: ${BUDGET.length} imports in budget, ${LIGHT.join(", ")} need no extra package`);
