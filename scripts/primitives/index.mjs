/**
 * The primitive libraries (docs/primitives.md) for the scripts: which exist, where a
 * file's twin sits, and what an item becomes on each. Read by the registry check and
 * build, the package build, the Vite plugin (site and tests) and the MCP catalog.
 *
 * Two different things:
 *  - the SOURCE library, Radix: its files are the plain ones, and a twin of
 *    `ui/dialog.tsx` for `base-ui` is `ui/dialog.base-ui.tsx`;
 *  - the DEFAULT library, flagged `"default": true` in primitives.json (Radix today):
 *    the one served at `/r/{name}.json` and imported as `@bibzshop/ui/<family>`.
 *    Every library is also served at `/r/<id>/{name}.json` and `@bibzshop/ui/<id>/…`
 *    when it is not the default, so changing the flag is the whole switch.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, "../..");
export const SOURCE_PRIMITIVES = "radix";
/** `[{ id, title, packages, docs, beta?, default?, path }]`; `path` is `""` for the default, else `<id>/`. */
export const PRIMITIVES = JSON.parse(readFileSync(join(here, "primitives.json"), "utf8")).map((p) => ({
  ...p,
  path: p.default ? "" : `${p.id}/`,
}));
export const DEFAULT_PRIMITIVES = PRIMITIVES.find((p) => p.default).id;
/** The libraries with twins: every one but the source. */
export const OTHER_PRIMITIVES = PRIMITIVES.filter((p) => p.id !== SOURCE_PRIMITIVES).map((p) => p.id);
const ALL_PACKAGES = new Set(PRIMITIVES.flatMap((p) => p.packages));

const TWIN = new RegExp(`\\.(${OTHER_PRIMITIVES.join("|")})\\.(tsx?)$`);
/** `ui/dialog.base-ui.tsx` → `base-ui`; a plain file → undefined. */
export const twinLibrary = (path) => TWIN.exec(path)?.[1];
/** The path of a file's twin for a library (the file itself for Radix). */
export const twinPath = (path, id) =>
  id === SOURCE_PRIMITIVES ? path : path.replace(/\.(tsx?)$/, (ext) => `.${id}${ext}`);
/** The file to use on a library: its twin when one exists. */
export const resolveFile = (abs, id) => {
  const twin = twinPath(abs, id);
  return twin !== abs && existsSync(twin) ? twin : abs;
};

const pkgName = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
const depName = (d) => (d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);
/** The npm packages a source imports. */
export const importedPackages = (src) =>
  new Set(
    [
      ...src
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "")
        .matchAll(/(?:import|export)\s[^'"]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g),
    ]
      .map((m) => m[1] ?? m[2])
      .filter((s) => !s.startsWith(".") && !s.startsWith("@/"))
      .map(pkgName),
  );

const rootPkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const pinned = (name) => `${name}@${rootPkg.dependencies[name]}`;

let owners;
/** `base/ui/dialog` → the item that ships it, over every registry of the root registry.json. */
function ownerOf(spec) {
  if (!owners) {
    owners = new Map();
    for (const inc of JSON.parse(readFileSync(join(ROOT, "registry.json"), "utf8")).include) {
      if (!inc.startsWith("registry/")) continue;
      for (const item of JSON.parse(readFileSync(join(ROOT, inc), "utf8")).items)
        for (const f of item.files ?? [])
          owners.set(
            relative(join(ROOT, "registry"), join(ROOT, dirname(inc), f.path)).replace(/\.(tsx?|css)$/, ""),
            item.name,
          );
    }
  }
  return owners.get(spec) ?? owners.get(`${spec}/index`);
}

/**
 * An item of `registry/<family>/registry.json` on a library: each file with the
 * source to read (`abs`, the twin when one exists), and its dependencies as its
 * files actually need them: the primitive packages the twins import replace the
 * Radix one, and items only a twin imports (`render-part`) join `registryDependencies`.
 */
export function itemOn(item, familyDir, id) {
  const files = (item.files ?? []).map((f) => {
    const plain = join(familyDir, f.path);
    const abs = resolveFile(plain, id);
    return { ...f, abs, twin: abs !== plain };
  });
  if (id === SOURCE_PRIMITIVES || !files.some((f) => f.twin)) return { ...item, files, twins: [] };
  const used = new Set();
  const regDeps = [...(item.registryDependencies ?? [])];
  for (const f of files) {
    if (!/\.(tsx?)$/.test(f.abs) || !existsSync(f.abs)) continue;
    const src = readFileSync(f.abs, "utf8");
    for (const p of importedPackages(src)) if (ALL_PACKAGES.has(p)) used.add(p);
    if (!f.twin) continue;
    for (const m of src.matchAll(/from\s+["']@\/registry\/([^"']+)["']/g)) {
      const owner = ownerOf(m[1]);
      if (owner && owner !== item.name && !regDeps.includes(`@bibz/${owner}`)) regDeps.push(`@bibz/${owner}`);
    }
  }
  // A library comes whole: UI SDK's React package needs its core as a peer.
  for (const p of PRIMITIVES) if (p.packages.some((n) => used.has(n))) for (const n of p.packages) used.add(n);
  const kept = (item.dependencies ?? []).filter((d) => !ALL_PACKAGES.has(depName(d)) || used.has(depName(d)));
  const added = [...used].filter((p) => !kept.some((d) => depName(d) === p)).map(pinned);
  const dependencies = [...kept, ...added];
  const { dependencies: _, registryDependencies: __, ...rest } = item;
  return {
    ...rest,
    ...(dependencies.length ? { dependencies } : {}),
    ...(regDeps.length ? { registryDependencies: regDeps } : {}),
    files,
    twins: files.filter((f) => f.twin).map((f) => f.path),
  };
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

/**
 * The `core` files that differ on a library from the default library: those whose
 * code differs (a twin on either side) and those importing one (`render-part` imports
 * `slot`). The rest of core (theme, icons, utils) is shared by every library, so one
 * theme context serves them all. Paths are relative to `registry/core`, without
 * extension (`lib/slot`); empty for the default itself.
 */
export function coreOn(id) {
  const core = join(ROOT, "registry/core");
  const files = walk(core).filter((f) => /\.tsx?$/.test(f) && !twinLibrary(f));
  const key = (f) => relative(core, f).replace(/\.tsx?$/, "");
  const imports = new Map(
    files.map((f) => [
      key(f),
      [...readFileSync(f, "utf8").matchAll(/from\s+["']@\/registry\/core\/([^"']+)["']/g)].map((m) => m[1]),
    ]),
  );
  const on = new Set(files.filter((f) => resolveFile(f, id) !== resolveFile(f, DEFAULT_PRIMITIVES)).map(key));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [file, deps] of imports)
      if (!on.has(file) && deps.some((d) => on.has(d))) {
        on.add(file);
        grew = true;
      }
  }
  return on;
}
