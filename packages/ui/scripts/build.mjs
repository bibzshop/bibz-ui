#!/usr/bin/env node
/**
 * Builds @bibzshop/ui from the registry sources — the same files `shadcn add`
 * copies, so the two ways of using Bibz UI never drift.
 *
 *  1. copy every item file into src/generated/<family>/, its imports rewritten to
 *     relative ones with their extension (plain Node and `nodenext` read them), and
 *     `"use client"` added where a React Server Component needs it (sources.mjs);
 *  2. write the entries: one per family (`base/index.ts`) and one per item
 *     (`button.ts`, for `@bibzshop/ui/button`);
 *  3. compile with tsc, let every optional property of the declarations accept
 *     `undefined` (optional-undefined.mjs), drop the comments of the JS, copy the CSS.
 *
 * The default primitive library (docs/primitives.md) is the unprefixed tree. Each other
 * one has the same paths under its own folder (`@bibzshop/ui/base-ui/dialog`,
 * `…/base-ui/base`, `…/base-ui/base/ui/dialog`): the files that differ are built from the
 * twins, the others are one-line re-exports of the shared ones.
 *
 * It also checks package.json: every npm dependency of an item is there, and an optional
 * peer accepts the version the registry installs.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIMITIVES, resolveFile, treeOn } from "../../../scripts/primitives/index.mjs";
import { patchDir } from "./optional-undefined.mjs";
import {
  clientFiles,
  depName,
  exportsOf,
  FAMILIES,
  finishJs,
  headerOf,
  inlineIcons,
  withDirective,
} from "./sources.mjs";

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(pkgDir, "../..");
const out = join(pkgDir, "src/generated");
const dist = join(pkgDir, "dist");
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const write = (path, code) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, code);
};
const SOURCE = /\.tsx?$/;
const IMPORTS = /(["'])((?:@\/registry\/|\.\.?\/)[^"'\n]+)\1/g;
const STAR = /^export \* from "([^"]+)";$/gm;
const stem = (path) => path.replace(SOURCE, "");

/** Path of a declaration → the header comment of its source. */
const headers = new Map();

const families = FAMILIES.map((family) => ({
  family,
  items: JSON.parse(readFileSync(join(root, "registry", family, "registry.json"), "utf8")).items,
}));

// ── package.json knows every dependency ─────────────────────────────────
const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const versions = new Map(
  families.flatMap(({ items }) => items.flatMap((i) => i.dependencies ?? [])).map((d) => [depName(d), d]),
);
const missing = [...versions.keys()].filter((d) => !pkg.dependencies?.[d] && !pkg.peerDependencies?.[d]);
if (missing.length) fail(`packages/ui/package.json lacks: ${missing.join(", ")}`);
const minor = (v) => /^[\^~]?(\d+\.\d+)/.exec(v)?.[1];
const drift = [...versions].filter(
  ([name, d]) =>
    pkg.peerDependenciesMeta?.[name]?.optional && minor(pkg.peerDependencies[name]) !== minor(d.slice(name.length + 1)),
);
if (drift.length) fail(`optional peers out of step with the registry: ${drift.map(([, d]) => d).join(", ")}`);

rmSync(out, { recursive: true, force: true });
rmSync(dist, { recursive: true, force: true });

/** Public surface of a family: components and libs, not the icon sets (lazy chunks) nor CSS. */
const isPublic = (family, path) =>
  SOURCE.test(path) &&
  !path.includes("/sets/") &&
  !path.includes("icon-sets") &&
  !(family === "core" && /\/icons\/(store|swappable|icons)\.tsx?$/.test(path));

const shared = new Set(
  families.flatMap(({ family, items }) =>
    items.flatMap((i) => (i.files ?? []).filter((f) => SOURCE.test(f.path)).map((f) => `${family}/${stem(f.path)}`)),
  ),
);
const collisions = new Set();

function buildTree(lib) {
  const own = lib.path ? treeOn(lib.id) : shared;
  const base = join(out, lib.path);
  const sources = new Map();
  for (const { family, items } of families)
    for (const f of items.flatMap((i) => i.files ?? [])) {
      const src = resolveFile(join(root, "registry", family, f.path), lib.id);
      if (!SOURCE.test(f.path)) {
        const sheet = join(dist, family, f.path);
        if (!lib.path) cpSync(src, join(mkdirp(dirname(sheet)), sheet.split("/").at(-1)));
        else if (f.path.endsWith(".css") && family !== "core") {
          const dest = join(dist, lib.path, family, f.path);
          write(dest, `@import "${relative(dirname(dest), sheet)}";\n`);
        }
        continue;
      }
      const key = `${family}/${stem(f.path)}`;
      const known = (k) => (shared.has(k) ? k : shared.has(`${k}/index`) ? `${k}/index` : undefined);
      const resolve = (spec) =>
        spec.startsWith("@/registry/")
          ? known(spec.slice("@/registry/".length))
          : /^\.\.?\//.test(spec)
            ? known(join(dirname(key), spec))
            : undefined;
      sources.set(key, {
        code: readFileSync(src, "utf8"),
        jsx: src.endsWith("x"),
        ext: f.path.match(SOURCE)[0],
        resolve,
      });
    }

  const iconCode = sources.get("core/lib/icons/icons").code;
  for (const [key, source] of sources) source.code = inlineIcons(key, source, iconCode);
  const client = clientFiles(sources);
  /** `./x.js` from the folder of `from` to a source, wherever it lives (this tree or the shared one). */
  const to = (from, key) => {
    const rel = relative(dirname(from), join(own.has(key) ? base : out, `${key}.js`));
    return rel.startsWith(".") ? rel : `./${rel}`;
  };
  const exported = new Map([...sources].map(([key, s]) => [key, exportsOf(s.code, s.jsx)]));
  /** Where an exported name is really declared, through the files that pass it on. */
  const origin = (key, e) => {
    const from = e.from && sources.get(key).resolve(e.from);
    const next = from && exported.get(from)?.find((x) => x.name === e.as);
    return next ? origin(from, next) : `${key}#${e.name}`;
  };
  const all = new Map();
  /** Every name a file exports, its own `export *` included, with where it is declared. */
  const allExports = (key) => {
    if (!all.has(key))
      all.set(key, [
        ...exported.get(key).map((e) => ({ ...e, origin: origin(key, e) })),
        ...[...sources.get(key).code.matchAll(STAR)].flatMap((m) => allExports(sources.get(key).resolve(m[1]))),
      ]);
    return all.get(key);
  };
  /** Next (webpack) refuses `export *` in a `"use client"` file: name them. */
  const named = (key, code) =>
    code.replace(STAR, (_, spec) => {
      const names = allExports(sources.get(key).resolve(spec));
      const list = (type) => names.filter((e) => e.type === type).map((e) => e.name);
      return [
        ["export", list(false)],
        ["export type", list(true)],
      ]
        .filter(([, l]) => l.length)
        .map(([how, l]) => `${how} { ${[...new Set(l)].join(", ")} } from "${spec}";`)
        .join("\n");
    });
  for (const [key, { code: source, ext, resolve }] of sources) {
    const dest = join(base, `${key}${ext}`);
    if (!own.has(key)) {
      // Core is imported from its one place, on every library.
      if (key.startsWith("core/")) continue;
      write(join(base, `${key}.ts`), `export * from "${to(dest, key)}";\n`);
      continue;
    }
    const code = client.has(key) ? named(key, source) : source;
    const linked = code.replace(IMPORTS, (all, q, spec) => {
      const target = resolve(spec);
      return target ? `${q}${to(dest, target)}${q}` : all;
    });
    write(dest, client.has(key) ? withDirective(linked) : linked);
    headers.set(join(dist, lib.path, `${key}.d.ts`), headerOf(source));
  }

  /**
   * A barrel over sources. A name two of them export is written out: Next's server graph
   * sees two references where there is one thing, and of two different things the first
   * keeps the name (a value before a type).
   */
  const barrel = (dest, keys, label) => {
    const first = new Map();
    const twice = new Set();
    for (const key of keys)
      for (const e of allExports(key)) {
        const seen = first.get(e.name);
        const own = { ...e, key };
        if (!seen) {
          first.set(e.name, own);
          continue;
        }
        twice.add(e.name);
        if (seen.origin === own.origin) continue;
        const [kept, hidden] = seen.type && !own.type ? [own, seen] : [seen, own];
        first.set(e.name, kept);
        if (label) collisions.add(`${label}: \`${e.name}\` of ${hidden.key} is hidden by ${kept.key}'s`);
      }
    const lines = keys.map((key) => `export * from "${to(dest, key)}";`);
    for (const name of twice) {
      const { type, key } = first.get(name);
      lines.push(`export ${type ? "type " : ""}{ ${name} } from "${to(dest, key)}";`);
    }
    write(dest, `${lines.join("\n")}\n`);
  };
  const entries = new Set();
  for (const { family, items } of families) {
    const keys = [
      ...new Set(
        items.flatMap((i) =>
          (i.files ?? []).filter((f) => isPublic(family, f.path)).map((f) => `${family}/${stem(f.path)}`),
        ),
      ),
    ];
    barrel(join(base, family, "index.ts"), keys, lib.path ? undefined : `@bibzshop/ui/${family}`);
    if (lib.path) write(join(base, `${family}.ts`), `export * from "./${family}/index.js";\n`);
    entries.add(family);
  }
  for (const { family, items } of families)
    for (const item of items) {
      const keys = (item.files ?? [])
        .filter((f) => isPublic(family, f.path) && !f.path.includes("/internal/"))
        .map((f) => `${family}/${stem(f.path)}`);
      // The family keeps its name: `@bibzshop/ui/gantt` is the family, which is that one component.
      if (!keys.length || entries.has(item.name)) continue;
      if (family === "core" && !keys.some((k) => own.has(k))) continue;
      entries.add(item.name);
      barrel(join(base, `${item.name}.ts`), keys);
    }

  // `<family>.css`: where Tailwind finds the classes of a family and of what it is made of.
  for (const { family, items } of families) {
    if (family === "core") continue;
    const reached = new Set(items.flatMap((i) => i.files ?? []).map((f) => `${family}/${stem(f.path)}`));
    for (const key of reached)
      for (const m of sources.get(key)?.code.matchAll(IMPORTS) ?? []) {
        const target = sources.get(key).resolve(m[2]);
        if (target) reached.add(target);
      }
    const sheet = items.flatMap((i) => i.files ?? []).find((f) => f.path.endsWith(`/${family}.css`));
    const lines = [...reached]
      .filter((key) => sources.has(key) && !key.startsWith(`${family}/`) && !key.startsWith("core/lib/icons/"))
      .map((key) => `@source "${to(join(base, "_"), key)}";`)
      .sort();
    if (sheet) lines.unshift(`@import "${relative(base, join(out, family, sheet.path)).replace(/^(?!\.)/, "./")}";`);
    write(join(dist, lib.path, `${family}.css`), `${lines.join("\n")}\n@source "./${family}/**/*.js";\n`);
  }
  return entries.size;
}
function mkdirp(dir) {
  mkdirSync(dir, { recursive: true });
  return dir;
}

const counts = PRIMITIVES.map((lib) => `${lib.id} ${buildTree(lib)} entries`);

// ── stylesheets ─────────────────────────────────────────────────────────
cpSync(join(root, "registry/core/styles"), join(dist, "styles"), { recursive: true });
write(
  join(dist, "styles.css"),
  `@import "./theme.css";\n@import "./styles/skins/index.css";\n/* Every component's classes, for the app's Tailwind. */\n@source "./**/*.js";\n`,
);
// The lighter way: the theme alone, then `skins/<id>.css` and `<family>.css` for what the app uses.
write(join(dist, "theme.css"), `@import "tw-animate-css";\n@import "./styles/bibz.css";\n`);

// A component's own sheet, by its name: `@bibzshop/ui/flow.css`.
for (const { family, items } of families)
  for (const f of items.flatMap((i) => i.files ?? []))
    if (family !== "core" && f.path.endsWith(".css") && !f.path.endsWith(`/${family}.css`))
      write(join(dist, f.path.split("/").at(-1)), `@import "./${family}/${f.path}";\n`);

execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", join(pkgDir, "tsconfig.build.json")], { stdio: "inherit" });
patchDir(dist);
// tsc drops a file's header when it drops the import under it: an agent reads how to use a part there.
for (const [path, header] of headers) {
  const code = readFileSync(path, "utf8");
  if (header && !code.includes(header)) writeFileSync(path, `${header}\n${code}`);
}
finishJs(dist);
if (!existsSync(join(dist, "core/index.js"))) fail("tsc wrote nothing");
for (const c of collisions) console.warn(`same name twice in a family — ${c} (import it by its own path)`);
console.log(`@bibzshop/ui: ${counts.join(", ")} → dist/`);
