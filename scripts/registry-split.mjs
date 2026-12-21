#!/usr/bin/env node
/**
 * Splits every built item of apps/site/public/r into the two ways of taking it,
 * after `shadcn build` (run by `pnpm registry:build`):
 *
 *   @bibz/<name>       follows the library: each file is a one-line re-export of
 *                      @bibzshop/ui at the same place in the project, and the item
 *                      depends on @bibzshop/ui@^<version>. A new version of the
 *                      library reaches the project with `pnpm update @bibzshop/ui`.
 *   @bibz/<name>-src   the code itself, as shadcn copies it: the project owns it and
 *                      it stops following the library. Its own dependencies on other
 *                      items stay on the following ones.
 *
 * Only items whose files all come from a family of the package are split; the others
 * (fonts and presets, the skill, the agents' rules) are files a project keeps either way.
 * The re-exports sit where the copies would, so code importing `@/components/ui/button`
 * works the same in both, and an item can be swapped from one way to the other.
 *
 * r/ (the default library) and each library's folder (r/radix/, r/base-ui/,
 * r/ui-sdk/, written by registry-primitives.mjs) are split the same way; the
 * re-exports point at the package's tree for that library
 * (`@bibzshop/ui/base-ui/base/ui/dialog`; the default's has no prefix), except the
 * core files all libraries share (`@bibzshop/ui/core/lib/theme`).
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { coreOn, PRIMITIVES } from "./primitives/index.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PKG = "@bibzshop/ui";
const pkg = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8"));
const { version } = pkg;
/** Optional peers of the package (the 3D stack): a following item installs the ones it uses itself. */
const OPTIONAL_PEERS = new Set(
  Object.entries(pkg.peerDependenciesMeta ?? {})
    .filter(([, meta]) => meta?.optional)
    .map(([name]) => name),
);
// The families @bibzshop/ui builds (packages/ui/scripts/build.mjs).
const buildScript = readFileSync(join(root, "packages/ui/scripts/build.mjs"), "utf8");
const FAMILIES = new Set(
  [...buildScript.match(/const FAMILIES = \[([^\]]+)\]/)[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]),
);
export const SRC = "-src";

const depName = (d) => (d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);

/**
 * What a following item installs: the package, plus those of its own npm
 * dependencies the package only declares as optional peers (three.js and
 * react-three for the 3D family), at the registry's exact version.
 */
export function thinDependencies(dependencies = [], pkgVersion, optionalPeers) {
  return [`${PKG}@^${pkgVersion}`, ...dependencies.filter((d) => optionalPeers.has(depName(d)))];
}

const familyOf = (path) => /^registry\/([^/]+)\//.exec(path)?.[1];
const inPackage = (item) =>
  (item.files ?? []).length > 0 && item.files.every((f) => FAMILIES.has(familyOf(f.path) ?? ""));

/** The re-export that stands in for one file of the package. */
function thinFile(file, name, lib) {
  const family = familyOf(file.path);
  const rel = file.path.slice(`registry/${family}/`.length);
  const head = `Bibz UI: follows ${PKG}. To own this code instead: npx shadcn@latest add @bibz/${name}${SRC} -o`;
  if (/\.tsx?$/.test(rel)) {
    const client = /^\s*["']use client["']/.test(file.content ?? "") ? `"use client";\n\n` : "";
    const stem = rel.replace(/\.tsx?$/, "");
    const tree = family === "core" && !lib.core.has(stem) ? "" : lib.path;
    return `${client}// ${head}\nexport * from "${PKG}/${tree}${family}/${stem}";\n`;
  }
  if (rel.endsWith(".css")) {
    // The theme's entry stylesheet brings the package's whole sheet: tokens, palettes,
    // every style, and the @source that lets Tailwind see the components' classes.
    if (family === "core" && rel === "styles/bibz.css") return `/* ${head} */\n@import "${PKG}/styles.css";\n`;
    // The rest of the theme's sheets come with it.
    if (family === "core" && rel.startsWith("styles/"))
      return `/* ${head}. Imported by bibz.css from the package: nothing to add here. */\n`;
    return `/* ${head} */\n@import "${PKG}/css/${family}/${rel}";\n`;
  }
  return file.content;
}

function split(out, lib) {
  const index = JSON.parse(readFileSync(join(out, "registry.json"), "utf8"));
  const names = new Set(index.items.map((i) => i.name));
  const added = [];
  let count = 0;

  for (const entry of index.items) {
    if (entry.name.endsWith(SRC)) throw new Error(`${entry.name}: the suffix ${SRC} is reserved for the copies`);
    if (names.has(`${entry.name}${SRC}`)) throw new Error(`${entry.name}${SRC} already exists`);
    const file = join(out, `${entry.name}.json`);
    const item = JSON.parse(readFileSync(file, "utf8"));
    if (!inPackage(item)) continue;
    count++;

    const src = {
      ...item,
      name: `${item.name}${SRC}`,
      title: `${item.title ?? item.name} (source)`,
      description: [
        item.description ?? "",
        `The code itself, to own and change: it no longer follows ${PKG}.`,
        // A copied provider is not the one the package's components read.
        item.files.some((f) => familyOf(f.path) === "core")
          ? "Shared by every component: copy it only with the components that use it."
          : "",
      ]
        .filter(Boolean)
        .join(" "),
    };
    writeFileSync(join(out, `${src.name}.json`), `${JSON.stringify(src, null, 2)}\n`);

    const { devDependencies: _dev, ...rest } = item;
    const thin = {
      ...rest,
      dependencies: thinDependencies(item.dependencies, version, OPTIONAL_PEERS),
      files: item.files.map((f) => ({ ...f, content: thinFile(f, item.name, lib) })),
    };
    writeFileSync(file, `${JSON.stringify(thin, null, 2)}\n`);

    const { files, ...meta } = entry;
    added.push({
      ...meta,
      name: src.name,
      title: src.title,
      description: src.description,
      ...(files ? { files } : {}),
    });
    Object.assign(entry, { dependencies: thin.dependencies });
    delete entry.devDependencies;
  }

  index.items.push(...added);
  writeFileSync(join(out, "registry.json"), `${JSON.stringify(index, null, 2)}\n`);
  const written = readdirSync(out).filter((f) => f.endsWith(".json")).length;
  console.log(
    `registry ${relative(root, out)} (${lib.id}): ${count} items follow ${PKG}@^${version}, each with its ${SRC} copy (${written} files)`,
  );
}

const libraryOf = (p) => ({ id: p.id, path: p.path, core: coreOn(p.id) });
// Run as a script (registry:build); imported, it only lends `thinDependencies`.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  split(join(root, "apps/site/public/r"), libraryOf(PRIMITIVES.find((p) => p.default)));
  for (const p of PRIMITIVES) split(join(root, "apps/site/public/r", p.id), libraryOf(p));
}
