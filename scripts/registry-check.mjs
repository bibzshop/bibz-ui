#!/usr/bin/env node
/**
 * Checks every registry before `shadcn build`, so a broken item fails here
 * with a readable message instead of in someone's project.
 *
 * For each item of each included registry.json:
 *  - unique name, a type, a one-line description, at least one file;
 *  - every file exists, and every non-file item states its `target`;
 *  - every `@/registry/<family>/…` import points to a file of this item or of
 *    an item in its `registryDependencies` (`@bibz/<name>`);
 *  - every npm import is in `dependencies` (react and react-dom excepted);
 *  - no icon library is imported outside `core/lib/icons` (the theme swaps it);
 *  - nothing imports `@myne/*`, `@maestro/*`, Better Auth or an app session;
 *  - a base item says what it is for: `categories: ["base", <usage>]`;
 *  - one entry per component (AGENTS.md, "What is an item"): outside core and
 *    themes, a component item has a demo; a lib or hook is `meta.internal`, and
 *    an internal lib serves at least two items (one parent: make it a file of it);
 *    `meta.replaces` (old names merged into an item) names no live item.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rootReg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
const errors = [];
const FAMILY_CATEGORIES = {
  "registry/base/registry.json": [
    "actions",
    "forms",
    "overlays",
    "navigation",
    "display",
    "feedback",
    "layout",
    "utilities",
  ],
  "registry/patterns/registry.json": ["auth", "cards", "navigation", "settings"],
  "registry/data/registry.json": [
    "tables",
    "boards",
    "calendars",
    "charts",
    "grids",
    "views",
    "collaboration",
    "editors",
  ],
  "registry/gantt/registry.json": ["calendars"],
  "registry/flow/registry.json": ["canvas", "nodes", "edges"],
  "registry/ai/registry.json": ["chat", "inputs", "activity", "citations", "developer"],
  "registry/agents/registry.json": ["identity", "workspace", "management"],
  "registry/motion/registry.json": ["text", "reveal", "interaction", "svg"],
  "registry/fx/registry.json": ["backgrounds", "surfaces", "media", "meters", "privacy"],
  "registry/blocks/registry.json": ["shells", "auth", "ai", "data", "ops", "product"],
};
const items = new Map();
const fileOwner = new Map();

for (const inc of rootReg.include) {
  const dir = dirname(join(root, inc));
  const reg = JSON.parse(readFileSync(join(root, inc), "utf8"));
  const allowedCats = FAMILY_CATEGORIES[inc];
  for (const item of reg.items) {
    const where = `${inc} › ${item.name}`;
    if (items.has(item.name)) errors.push(`${where}: duplicate name`);
    if (!item.type) errors.push(`${where}: no type`);
    if (!item.description || item.description.length > 200) errors.push(`${where}: needs a one-line description`);
    if (allowedCats && (!item.meta?.internal || inc === "registry/base/registry.json")) {
      if (!allowedCats.includes(item.categories?.[1])) {
        errors.push(`${where}: categories[1] must be one of ${allowedCats.join(" | ")}`);
      }
    }
    items.set(item.name, { ...item, dir, inc });
    for (const f of item.files ?? []) {
      const abs = join(dir, f.path);
      if (!existsSync(abs)) errors.push(`${where}: missing file ${f.path}`);
      if (!f.target) errors.push(`${where}: ${f.path} has no target (use @ui/, @components/, @lib/, @hooks/ or ~/)`);
      fileOwner.set(relative(join(root, "registry"), abs).replace(/\.(tsx?|css)$/, ""), item.name);
    }
  }
}

const ICON_LIBS = /^(lucide-react|@tabler\/icons-react|@phosphor-icons\/react|@hugeicons\/|@remixicon\/react)/;
const FORBIDDEN = /^(@myne\/|@maestro\/|better-auth|@better-auth\/)/;
const BUILTIN = new Set(["react", "react-dom"]);
const pkgName = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
const depName = (d) => (d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);

for (const [name, item] of items) {
  const deps = new Set((item.dependencies ?? []).map(depName));
  const regDeps = new Set((item.registryDependencies ?? []).map((d) => d.replace(/^@bibz\//, "")));
  // Registry deps are transitive for npm packages: a dep's packages are installed too.
  const reachable = new Set([name]);
  const queue = [...regDeps];
  while (queue.length) {
    const n = queue.shift();
    if (reachable.has(n)) continue;
    reachable.add(n);
    for (const d of items.get(n)?.registryDependencies ?? []) queue.push(d.replace(/^@bibz\//, ""));
    for (const d of items.get(n)?.dependencies ?? []) deps.add(depName(d));
  }
  for (const d of regDeps)
    if (!items.has(d) && !d.startsWith("@")) errors.push(`${name}: unknown registry dependency ${d}`);
  for (const f of item.files ?? []) {
    const abs = join(item.dir, f.path);
    if (!existsSync(abs) || !/\.(tsx?|mjs)$/.test(f.path)) continue;
    const src = readFileSync(abs, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    const isIconModule = relative(root, abs).startsWith("registry/core/lib/icons/");
    for (const m of src.matchAll(
      /(?:import|export)\s[^'"]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g,
    )) {
      const spec = m[1] ?? m[2];
      if (spec.startsWith(".")) continue;
      if (spec.startsWith("@/registry/")) {
        const owner =
          fileOwner.get(spec.replace("@/registry/", "")) ?? fileOwner.get(`${spec.replace("@/registry/", "")}/index`);
        if (!owner) errors.push(`${name}: ${f.path} imports ${spec}, which no item ships`);
        else if (!reachable.has(owner))
          errors.push(
            `${name}: ${f.path} imports ${spec} (item "${owner}") — add "@bibz/${owner}" to registryDependencies`,
          );
        continue;
      }
      if (spec.startsWith("@/")) {
        errors.push(`${name}: ${f.path} imports ${spec} — use @/registry/<family>/… paths`);
        continue;
      }
      if (FORBIDDEN.test(spec)) errors.push(`${name}: ${f.path} imports ${spec} — app code stays out of the library`);
      if (ICON_LIBS.test(spec) && !isIconModule)
        errors.push(`${name}: ${f.path} imports ${spec} — import icons from @/registry/core/lib/icons`);
      const pkg = pkgName(spec);
      if (!BUILTIN.has(pkg) && !deps.has(pkg))
        errors.push(`${name}: ${f.path} imports ${pkg}, missing from dependencies`);
    }
  }
}

const INFRA = ["registry/core/registry.json", "registry/themes/registry.json", "skills/registry.json"];
const users = new Map();
for (const [name, item] of items)
  for (const d of item.registryDependencies ?? []) {
    const dep = d.replace(/^@bibz\//, "");
    users.set(dep, [...(users.get(dep) ?? []), name]);
  }
for (const [name, item] of items) {
  const internal = item.meta?.internal === true;
  const libOrHook = ["registry:lib", "registry:hook"].includes(item.type);
  for (const old of item.meta?.replaces ?? [])
    if (items.has(old)) errors.push(`${name}: meta.replaces names "${old}", which is still an item`);
  if (INFRA.includes(item.inc)) continue;
  if (libOrHook && !internal) errors.push(`${name}: a lib or hook is internal — add "meta": { "internal": true }`);
  if (internal && !libOrHook) errors.push(`${name}: only a lib or hook is internal; a component is an entry`);
  if (internal && item.type === "registry:lib" && (users.get(name)?.length ?? 0) < 2)
    errors.push(`${name}: an internal lib serves one item at most — make its files part of that item`);
  if (!internal && !existsSync(join(item.dir, "demos", `${name}.tsx`)))
    errors.push(`${name}: a component needs demos/${name}.tsx (a part of another component is a file of it)`);
}

if (errors.length) {
  console.error(`registry-check: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}
console.log(`registry-check: ${items.size} items OK`);
