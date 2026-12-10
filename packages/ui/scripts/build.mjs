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
 * Entries: @bibzshop/ui/core, /base, /ai, /data, /fx, /gantt, /motion, /patterns, /agents, /editor, /whiteboard, /blocks, /flow, /graph, /styles.css.
 * The npm dependencies are the union of the registry items' dependencies
 * (checked here against package.json, so a new one is not forgotten).
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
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
];
const rootReg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));

rmSync(out, { recursive: true, force: true });
rmSync(join(pkgDir, "dist"), { recursive: true, force: true });
const deps = new Set();
const entries = [];

for (const family of FAMILIES) {
  const inc = rootReg.include.find((i) => i === `registry/${family}/registry.json`);
  if (!inc) continue;
  const reg = JSON.parse(readFileSync(join(root, inc), "utf8"));
  if (reg.items.length === 0) continue;
  mkdirSync(join(out, family), { recursive: true });
  const exportsOf = [];
  for (const item of reg.items) {
    for (const d of item.dependencies ?? [])
      deps.add(d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);
    for (const f of item.files ?? []) {
      const src = join(root, "registry", family, f.path);
      const dest = join(out, family, f.path);
      mkdirSync(dirname(dest), { recursive: true });
      if (!/\.(tsx?)$/.test(f.path)) {
        cpSync(src, dest);
        continue;
      }
      const code = readFileSync(src, "utf8").replace(/(["'])@\/registry\/([^"']+)\1/g, (_, q, spec) => {
        let rel = relative(dirname(dest), join(out, spec));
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
  writeFileSync(join(out, family, "index.ts"), `${unique.map((p) => `export * from "${p}";`).join("\n")}\n`);
  entries.push(family);
}

// The stylesheet, with a @source so Tailwind sees the package's classes.
cpSync(join(root, "registry/core/styles"), join(pkgDir, "dist/styles"), { recursive: true });
writeFileSync(
  join(pkgDir, "dist/styles.css"),
  `@import "./styles/bibz.css";\n@import "./styles/skins/index.css";\n/* Let the consuming app's Tailwind see the components' classes. */\n@source "./";\n`,
);

const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const missing = [...deps].filter((d) => !pkg.dependencies?.[d] && !pkg.peerDependencies?.[d]);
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
