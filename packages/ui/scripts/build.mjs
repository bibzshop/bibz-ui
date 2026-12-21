#!/usr/bin/env node
/**
 * Builds @bibzshop/ui from the registry sources — the same files `shadcn add`
 * copies, so the two ways of using Bibz UI never drift.
 *
 *  1. copy every item file of every family into src/generated/<family>/,
 *     rewriting `@/registry/<family>/…` imports into relative paths;
 *  2. write one entry per family (src/generated/<family>/index.ts);
 *  3. copy the stylesheet (styles/) and compile to dist/ with tsc, then let every
 *     optional property of the declarations accept `undefined` (optional-undefined.mjs).
 *
 * Entries: @bibzshop/ui/core, /base, /ai, /data, /fx, /gantt, /motion, /patterns, /agents, /editor, /whiteboard, /blocks, /flow, /graph, /three, /styles.css.
 * The default primitive library (docs/primitives.md) is the unprefixed tree; each
 * other one gets the same families under its own folder, built from the twins:
 * @bibzshop/ui/base-ui/base, @bibzshop/ui/ui-sdk/base… `core` stays shared (one
 * theme for all) except the files that differ per library (`slot`, `render-part`),
 * which each library's tree carries.
 * The npm dependencies are the union of the registry items' dependencies
 * (checked here against package.json, so a new one is not forgotten).
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { coreOn, PRIMITIVES, resolveFile } from "../../../scripts/primitives/index.mjs";
import { patchDir } from "./optional-undefined.mjs";

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(pkgDir, "../..");
const out = join(pkgDir, "src/generated");
const FAMILIES = [
  "core",
  "base",
  "ai",
  "data",
  "fx",
  "gantt",
  "motion",
  "patterns",
  "agents",
  "editor",
  "whiteboard",
  "blocks",
  "flow",
  "graph",
  "three",
];
const rootReg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));

rmSync(out, { recursive: true, force: true });
rmSync(join(pkgDir, "dist"), { recursive: true, force: true });
const deps = new Set();
const exactVersions = new Map();
const entries = [];

/**
 * Copies one family into `src/generated/<lib.path><family>/`, rewriting `@/registry/…`
 * imports into relative paths. On another library, each file is its twin when one
 * exists, and imports of shared core files point at the one shared core tree.
 */
function buildFamily(family, lib) {
  const inc = rootReg.include.find((i) => i === `registry/${family}/registry.json`);
  if (!inc) return;
  const reg = JSON.parse(readFileSync(join(root, inc), "utf8"));
  if (reg.items.length === 0) return;
  const base = join(out, lib.path);
  const exportsOf = [];
  for (const item of reg.items) {
    for (const d of item.dependencies ?? []) {
      const name = d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0];
      deps.add(name);
      exactVersions.set(name, d.slice(name.length + 1));
    }
    for (const f of item.files ?? []) {
      if (lib.path && family === "core" && !lib.core.has(f.path.replace(/\.tsx?$/, ""))) continue;
      const src = resolveFile(join(root, "registry", family, f.path), lib.id);
      const dest = join(base, family, f.path);
      mkdirSync(dirname(dest), { recursive: true });
      if (!/\.(tsx?)$/.test(f.path)) {
        cpSync(src, dest);
        continue;
      }
      const code = readFileSync(src, "utf8").replace(/(["'])@\/registry\/([^"']+)\1/g, (_, q, spec) => {
        const shared = spec.startsWith("core/") && !lib.core.has(spec.slice("core/".length));
        let rel = relative(dirname(dest), join(shared ? out : base, spec));
        if (!rel.startsWith(".")) rel = `./${rel}`;
        return `${q}${rel}${q}`;
      });
      writeFileSync(dest, code);
      // Public surface: components and libs, not the icon sets (lazy chunks) nor CSS.
      if (/^(ui|components|lib|hooks)\//.test(f.path) && !f.path.includes("/sets/") && !f.path.includes("icon-sets")) {
        exportsOf.push(`./${f.path.replace(/\.tsx?$/, "")}`);
      }
    }
  }
  const unique = [...new Set(exportsOf)].filter(
    (p) => !(family === "core" && /\/icons\/(store|swappable|icons)$/.test(p)),
  );
  writeFileSync(join(base, family, "index.ts"), `${unique.map((p) => `export * from "${p}";`).join("\n")}\n`);
  // `@bibzshop/ui/base-ui/base` resolves through the package's "./*" export to `<lib>/base.js`.
  if (lib.path) writeFileSync(join(base, `${family}.ts`), `export * from "./${family}/index";\n`);
  entries.push(`${lib.path}${family}`);
}

for (const lib of PRIMITIVES) {
  const tree = { id: lib.id, path: lib.path, core: coreOn(lib.id) };
  for (const family of FAMILIES) buildFamily(family, tree);
}

// The stylesheet, with a @source so Tailwind sees the package's classes.
cpSync(join(root, "registry/core/styles"), join(pkgDir, "dist/styles"), { recursive: true });
writeFileSync(
  join(pkgDir, "dist/styles.css"),
  `@import "./styles/bibz.css";\n@import "./styles/skins/index.css";\n/* Let the consuming app's Tailwind see the components' classes. */\n@source "./";\n`,
);

const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const missing = [...deps].filter((d) => !pkg.dependencies?.[d] && !pkg.peerDependencies?.[d]);
// An optional peer (the 3D stack) must accept the exact version the registry installs.
const minor = (v) =>
  v
    .replace(/^[\^~]/, "")
    .split(".")
    .slice(0, 2)
    .join(".");
const peerDrift = [...exactVersions].filter(
  ([name, v]) => pkg.peerDependenciesMeta?.[name]?.optional && minor(pkg.peerDependencies[name]) !== minor(v),
);
if (peerDrift.length) {
  console.error(`optional peers out of step with the registry: ${peerDrift.map(([n, v]) => `${n}@${v}`).join(", ")}`);
  process.exit(1);
}
if (missing.length) {
  console.error(`packages/ui/package.json lacks: ${missing.join(", ")}`);
  process.exit(1);
}

execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", join(pkgDir, "tsconfig.build.json")], { stdio: "inherit" });
patchDir(join(pkgDir, "dist"));
// tsc emits JS only: ship the items' own CSS next to it.
cpSync(out, join(pkgDir, "dist"), { recursive: true, filter: (p) => !/\.tsx?$/.test(p) });
console.log(`@bibzshop/ui: ${entries.join(", ")} → dist/`);
if (!existsSync(join(pkgDir, "dist/core/index.js"))) process.exit(1);
