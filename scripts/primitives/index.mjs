/**
 * The primitive libraries (docs/primitives.md) for the scripts: which exist, where a
 * file's twin sits, and what an item becomes on each. Read by the registry check and
 * build, the package build, the Vite plugin (site and tests) and the MCP catalog.
 *
 * A twin of `ui/dialog.tsx` for `base-ui` is `ui/dialog.base-ui.tsx`. Radix is the
 * default: its files are the plain ones.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, "../..");
/** `[{ id, title, packages, path, docs, beta? }]`, Radix first. */
export const PRIMITIVES = JSON.parse(readFileSync(join(here, "primitives.json"), "utf8"));
export const DEFAULT_PRIMITIVES = PRIMITIVES[0].id;
export const OTHER_PRIMITIVES = PRIMITIVES.slice(1).map((p) => p.id);
const ALL_PACKAGES = new Set(PRIMITIVES.flatMap((p) => p.packages));

const TWIN = new RegExp(`\\.(${OTHER_PRIMITIVES.join("|")})\\.(tsx?)$`);
/** `ui/dialog.base-ui.tsx` → `base-ui`; a plain file → undefined. */
export const twinLibrary = (path) => TWIN.exec(path)?.[1];
/** The path of a file's twin for a library (the file itself for Radix). */
export const twinPath = (path, id) =>
  id === DEFAULT_PRIMITIVES ? path : path.replace(/\.(tsx?)$/, (ext) => `.${id}${ext}`);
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
  if (id === DEFAULT_PRIMITIVES || !files.some((f) => f.twin)) return { ...item, files, twins: [] };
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
