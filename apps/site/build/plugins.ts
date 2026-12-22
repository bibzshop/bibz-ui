/** Vite plugins of the showcase only: nothing here is part of the library. */
import {
  cpSync,
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type Plugin, runnerImport } from "vite";
import { DEFAULT_LOOK } from "../src/default-look.ts";
import { DOCS } from "../src/docs/contents.ts";
import { MORE, NAV } from "../src/nav.ts";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const registry = join(root, "registry");

/**
 * Excalidraw's hand-drawn fonts, served from the package instead of its CDN: in dev from
 * node_modules, at build copied into `dist/excalidraw/fonts`. The whiteboard demos pass
 * `assetPath="/excalidraw/"`; nothing is committed.
 */
export function excalidrawFonts(): Plugin {
  const fonts = join(root, "node_modules/@excalidraw/excalidraw/dist/prod/fonts");
  const prefix = "/excalidraw/fonts/";
  let outDir = "dist";
  return {
    name: "bibz-excalidraw-fonts",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split("?")[0];
        if (!path?.startsWith(prefix)) return next();
        const file = normalize(join(fonts, decodeURIComponent(path.slice(prefix.length))));
        if (!file.startsWith(fonts) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader("Content-Type", "font/woff2");
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      cpSync(fonts, join(outDir, "excalidraw/fonts"), { recursive: true });
    },
  };
}

const ICON = "virtual:bibz-icon/";

/**
 * One module per icon, at build time. `icons.tsx` declares the 2 200 icons in one file, and a
 * bundler never cuts a module in two: as soon as one lazy page lists them all (the icon
 * explorer), every page would download them all. Split, each page takes the icons it draws.
 */
const NAMED = /import \{([^}]*)\} from "@\/registry\/core\/lib\/icons(?:\/icons)?"/g;

/**
 * The icons some file asks for by name: a few hundred. The others are only reached by the pages
 * that list them all, which take them in one chunk of their own.
 */
function namedIcons(): ReadonlySet<string> {
  const names = new Set<string>();
  const visit = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (/\.tsx?$/.test(entry.name))
        for (const [, list = ""] of readFileSync(path, "utf8").matchAll(NAMED))
          for (const name of list.split(",")) names.add(name.replace(/^\s*(type )?|\s+as .*|\s+$/g, ""));
    }
  };
  visit(registry);
  visit(join(root, "apps/site/src"));
  return names;
}

const rare = new Set<string>();
/** A module of an icon nothing asks for by name, its drawing included. */
export const isRareIcon = (id: string) =>
  rare.has(id.replace(/^.*(virtual:bibz-icon\/|lucide-react\/dist\/esm\/icons\/)/, ""));

/** The file that holds a drawing: an icon with two names has one that only points to the other. */
function drawing(path: string): string {
  const file = `${path.split("/").at(-1)}.mjs`;
  const source = readFileSync(join(root, "node_modules/lucide-react/dist/esm/icons", file), "utf8");
  return source.match(/^export \{ default \} from '\.\/([^']+)'/)?.[1] ?? file;
}

export function splitIcons(): Plugin {
  const icons = join(registry, "core/lib/icons/icons.tsx");
  const swappable = join(registry, "core/lib/icons/swappable.tsx");
  const modules = new Map<string, string>();
  let barrel = "";
  const read = () => {
    const src = readFileSync(icons, "utf8");
    const paths = new Map([...src.matchAll(/^import (\w+) from "(lucide-react\/[^"]+)";$/gm)].map((m) => [m[1], m[2]]));
    const aliases = new Map<string, string[]>();
    for (const m of src.matchAll(/^export const (\w+) = (\w+);$/gm))
      aliases.set(m[2] as string, [...(aliases.get(m[2] as string) ?? []), m[1] as string]);
    const lines: string[] = [];
    const named = namedIcons();
    const drawn = new Set<string>();
    const drawings = new Map<string, string>();
    rare.clear();
    let kept = 1;
    for (const m of src.matchAll(/^export const (\w+) = \/\* @__PURE__ \*\/ swappable\("(\w+)", (\w+)\);$/gm)) {
      const [, name, label, base] = m as unknown as [string, string, string, string];
      const more = aliases.get(name) ?? [];
      modules.set(
        name,
        `import Base from "${paths.get(base)}";\nimport { swappable } from ${JSON.stringify(swappable)};\nexport const ${name} = /* @__PURE__ */ swappable("${label}", Base);\n${more.map((a) => `export { ${name} as ${a} };`).join("\n")}`,
      );
      kept += 1 + more.length;
      const file = drawing(paths.get(base) ?? "");
      if (named.has(name) || more.some((a) => named.has(a))) drawn.add(file);
      drawings.set(name, file);
      lines.push(`export { ${[name, ...more].join(", ")} } from "${ICON}${name}";`);
    }
    // Two names may share a drawing: it is rare when neither is asked for.
    for (const [name, file] of drawings) if (!drawn.has(file)) rare.add(name).add(file);
    const names = src.slice(src.indexOf("export const ICON_NAMES")).replace(/ as const;[\s\S]*$/, ";");
    modules.set("ICON_NAMES", names);
    lines.push(`export { ICON_NAMES } from "${ICON}ICON_NAMES";`);
    // Every name the file exports is still exported, or the build stops.
    const declared = [...src.matchAll(/^export const (\w+)/gm)].length;
    if (kept !== declared) throw new Error(`splitIcons: ${kept} of ${declared} exports of icons.tsx recognised`);
    barrel = lines.join("\n");
  };
  return {
    name: "bibz-split-icons",
    apply: "build",
    enforce: "pre",
    buildStart: read,
    async resolveId(source) {
      if (source.startsWith(ICON)) return { id: `\0${source}`, moduleSideEffects: false };
      return null;
    },
    load(id) {
      if (id === icons) return { code: barrel, moduleSideEffects: false, moduleType: "js" };
      if (id.startsWith(`\0${ICON}`))
        return { code: modules.get(id.slice(ICON.length + 1)) ?? "", moduleSideEffects: false };
      return null;
    },
  };
}

interface Item {
  readonly family: string;
  readonly name: string;
  readonly type: string;
  readonly title?: string;
  readonly description?: string;
  readonly meta?: { readonly internal?: boolean };
}

/** Every item with a page of its own (the rule of `isComponent` in catalog.ts). */
function components(): Item[] {
  return readdirSync(registry, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !["core", "themes"].includes(d.name))
    .flatMap((d) => {
      const file = join(registry, d.name, "registry.json");
      if (!existsSync(file)) return [];
      return (JSON.parse(readFileSync(file, "utf8")) as { items: Item[] }).items.map((i) => ({ ...i, family: d.name }));
    })
    .filter((i) => !i.meta?.internal && !["registry:lib", "registry:hook"].includes(i.type));
}

/** How many components there are, blocks apart, for pages that say so without loading the catalogue. */
export const componentCount = () => components().filter((i) => i.family !== "blocks").length;

/**
 * The visitor's theme before the first paint: the library's own `themeScript`, inline in <head>,
 * so a reload in dark or in another style never flashes the default look.
 */
export function themeFirst(): Plugin {
  let script: Promise<string> | undefined;
  const make = async () => {
    const { module } = await runnerImport<typeof import("../../../registry/core/lib/theme-script")>(
      join(registry, "core/lib/theme-script.ts"),
      { configFile: false, root, logLevel: "error", resolve: { alias: { "@/registry": registry } } },
    );
    return module.themeScript({ defaultTheme: DEFAULT_LOOK });
  };
  return {
    name: "bibz-theme-first",
    async transformIndexHtml(html) {
      script ??= make();
      const code = await script;
      // After the charset, which a browser looks for in the first 1024 bytes.
      return html.replace(/(<meta name="viewport"[^>]*>)/, (meta) => `${meta}\n    <script>${code}</script>`);
    },
  };
}

const ORIGIN = "https://ui.bibz-lab.fr";
const attribute = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * One HTML file per page, the same app under its own title, description and address: what a shared
 * link and a search engine read without running any JavaScript. `cloudflare/worker.ts` serves them.
 */
export function pageFiles(): Plugin {
  let outDir = "dist";
  return {
    name: "bibz-page-files",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = join(outDir, "index.html");
      if (!existsSync(index)) return;
      const html = readFileSync(index, "utf8");
      const pages = [
        ...[...NAV, ...MORE].map((n) => ({ path: n.to, title: n.label, line: n.line })),
        ...DOCS.map((d) => ({ path: d.path, title: d.title, line: d.line })),
        ...components().map((c) => ({
          path: `/components/${c.name}`,
          title: c.title ?? c.name,
          line: c.description ?? "",
        })),
      ];
      for (const { path, title, line } of pages) {
        const set = (page: string, selector: string, value: string) =>
          page.replace(new RegExp(`(<meta ${selector} content=")[^"]*`), (_, head) => head + attribute(value));
        let page = html.replace(/<title>[^<]*/, () => `<title>${attribute(title)} · Bibz UI`);
        page = set(page, 'name="description"', line);
        page = set(page, 'property="og:title"', title);
        page = set(page, 'property="og:description"', line);
        page = set(page, 'property="og:url"', ORIGIN + path);
        mkdirSync(join(outDir, path), { recursive: true });
        writeFileSync(join(outDir, path, "index.html"), page);
      }
    },
  };
}
