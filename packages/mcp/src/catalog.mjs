/**
 * The library as data, read from the sources of a checkout: every registry
 * item with its shelf, its install command, where its files land, and (from
 * its demo) a props table and a usage snippet. One reader for everything an
 * agent is given: the skill's index, `llms.txt`, `llms-full.txt`, the MCP server.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

export const SETUP = `1. shadcn on Radix: \`npx shadcn@latest init -b radix\` (React 19, Tailwind 4, the \`@/\` alias on \`src/\`).
2. Declare the registry in \`components.json\`: \`"registries": { "@bibz": "https://ui.bibz-lab.fr/r/{name}.json" }\`.
3. \`npx shadcn@latest add @bibz/theme @bibz/style-<id> -y -o\` (styles: see below; \`-o\` because \`-y\` alone stops on an existing file).
4. Main CSS, in this order, and nothing else from shadcn's init (delete its \`@theme inline\`, \`:root\` and \`.dark\` blocks: Bibz owns the tokens):
   \`@import "tailwindcss"; @import "tw-animate-css"; @import "./styles/bibz/bibz.css"; @import "./styles/bibz/skins/<id>.css";\`
5. Wrap the app: \`<ThemeProvider defaultTheme={withStyle(DEFAULT_THEME, "<id>")}>\` from \`@/lib/theme\`.
6. Add components: \`npx shadcn@latest add @bibz/<name> -y -o\`. Their dependencies (other items, npm packages) come with them.`;

export const RULES = `- Icons come only from \`@/lib/icons\`, under their Lucide names (\`ChevronDown\`, \`Search\`). Never import \`lucide-react\` or another icon package: the theme swaps the set.
- Colours, radii and shadows come only from tokens and roles (\`bg-background\`, \`text-muted-foreground\`, \`bg-surface-raised\`, \`border-line\`, \`rounded-(--card-radius)\`). Never a raw colour (\`bg-white\`, \`#fff\`, \`text-gray-500\`): it breaks every style, palette and dark mode.
- The look is the style's job. Pick a style (\`withStyle\`) instead of restyling components; compose parts instead of forking a component.`;

const SHELVES = [
  "Primitives",
  "Patterns",
  "Templates",
  "Data",
  "Flow",
  "Graph",
  "Editor",
  "Whiteboard",
  "AI",
  "Agents",
  "Motion",
  "Effects",
  "Core",
  "Styles",
  "Fonts",
  "Presets",
  "Agent skills",
  "Internal",
];
const USAGES = ["actions", "forms", "overlays", "navigation", "display", "feedback", "layout", "utilities"];

function shelfOf(family, item) {
  const cats = item.categories ?? [];
  if (item.meta?.internal) return ["Internal"];
  switch (family) {
    case "base":
      return ["Primitives", cats[1] ?? "utilities"];
    case "patterns":
      return ["Patterns", cats[1]];
    case "blocks":
      return ["Templates", cats[1]];
    case "data":
    case "gantt":
      return ["Data", family === "gantt" ? "gantt" : undefined];
    case "flow":
      return ["Flow"];
    case "graph":
      return ["Graph"];
    case "editor":
      return ["Editor"];
    case "whiteboard":
      return ["Whiteboard"];
    case "ai":
      return ["AI"];
    case "agents":
      return ["Agents"];
    case "motion":
      return ["Motion", cats[1]];
    case "fx":
      return ["Effects"];
    case "themes":
      return [cats.includes("font") ? "Fonts" : "Presets"];
    case "core":
      return [cats.includes("style") ? "Styles" : "Core"];
    default:
      return ["Agent skills"];
  }
}

/** `@ui/kanban.tsx` → `@/components/ui/kanban`: the import path in a project with shadcn's default aliases. */
function importPathOf(target) {
  const path = target
    .replace(/^@ui\//, "@/components/ui/")
    .replace(/^@components\//, "@/components/")
    .replace(/^@lib\//, "@/lib/")
    .replace(/^@hooks\//, "@/hooks/")
    .replace(/^~\/src\//, "@/");
  return /\.css$/.test(path) ? path : path.replace(/\.(tsx?|mjs)$/, "").replace(/\/index$/, "");
}

const firstComment = (src) => /\/\*\*[\s\S]*?\*\//.exec(src.slice(0, 6000))?.[0] ?? "";
const plainComment = (comment) =>
  comment
    .replace(/^\/\*\*\s*|\s*\*\/$/g, "")
    .split("\n")
    .map((l) => l.replace(/^\s*\* ?/, ""))
    .join("\n")
    .trim();

export function loadCatalog(root) {
  const rootReg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
  const items = [];
  const importPaths = new Map();
  for (const inc of rootReg.include) {
    const dir = dirname(join(root, inc));
    const family = inc.split("/").at(-2);
    for (const raw of JSON.parse(readFileSync(join(root, inc), "utf8")).items) {
      const [shelf, group] = shelfOf(family, raw);
      const files = (raw.files ?? []).map((f) => ({ source: relative(root, join(dir, f.path)), target: f.target }));
      for (const f of files) {
        importPaths.set(`@/${f.source.replace(/\.(tsx?|mjs)$/, "")}`, importPathOf(f.target));
        if (/\/index\.tsx?$/.test(f.source))
          importPaths.set(`@/${f.source.replace(/\/index\.tsx?$/, "")}`, importPathOf(f.target));
      }
      items.push({
        name: raw.name,
        family,
        shelf,
        group,
        type: raw.type,
        title: raw.title ?? raw.name,
        description: raw.description ?? "",
        install: `npx shadcn@latest add @bibz/${raw.name}`,
        dependencies: raw.dependencies ?? [],
        registryDependencies: raw.registryDependencies ?? [],
        files,
        docs: raw.docs,
        /** A shared lib or hook other items depend on: installable, never listed as a component. */
        internal: raw.meta?.internal === true,
        /** Former item names now merged into this one (their files are files of this item). */
        replaces: raw.meta?.replaces ?? [],
        demo: existsSync(join(dir, "demos", `${raw.name}.tsx`))
          ? relative(root, join(dir, "demos", `${raw.name}.tsx`))
          : undefined,
      });
    }
  }
  items.sort(
    (a, b) =>
      SHELVES.indexOf(a.shelf) - SHELVES.indexOf(b.shelf) ||
      USAGES.indexOf(a.group) - USAGES.indexOf(b.group) ||
      (a.group ?? "").localeCompare(b.group ?? ""),
  );

  /** `@/registry/base/ui/button` → `@/components/ui/button`, as the shadcn CLI rewrites it on install. */
  const rewriteImports = (code) =>
    code.replace(/(["'])(@\/registry\/[^"']+)\1/g, (all, q, spec) => {
      const to = importPaths.get(spec.replace(/\.tsx?$/, "")) ?? importPaths.get(spec);
      return to ? `${q}${to}${q}` : all;
    });

  /** What the demo of an item says: its props table and its main preview as a usage snippet. */
  const usageOf = (item, { maxLines = 60, headerLines = 60 } = {}) => {
    const main = item.files.find((f) => /\.tsx?$/.test(f.source));
    const full = main ? plainComment(firstComment(readFileSync(join(root, main.source), "utf8"))).split("\n") : [];
    const header = full.length > headerLines ? `${full.slice(0, headerLines).join("\n")}\n…` : full.join("\n");
    if (!item.demo) return { header, props: [], snippet: "" };
    const src = readFileSync(join(root, item.demo), "utf8");
    const literal = /^export const props = (\[.*\]|\[\n[\s\S]*?\n\]);$/m.exec(src)?.[1];
    const props = literal ? new Function(`return ${literal}`)() : [];
    // Demos are formatted: the main preview ends at the first closing brace in column 0.
    const at = src.indexOf("export default function");
    const body = at < 0 ? "" : src.slice(at, src.indexOf("\n}\n", at) + 2);
    // Type-only and demo-local imports (`./shared/replay`, a replay button) are not part of the usage.
    const imports = [...src.matchAll(/^import [\s\S]*?;$/gm)]
      .map((m) => m[0])
      .filter((i) => !/^import type |from "\.\.?\//.test(i));
    const code = `${imports.join("\n")}\n\n${body}`.replace(/<Replay[^>]*>/g, "<>").replace(/<\/Replay>/g, "</>");
    const lines = rewriteImports(code).split("\n");
    const snippet =
      lines.length > maxLines
        ? `${lines.slice(0, maxLines).join("\n")}\n// … (${lines.length - maxLines} more lines in the demo)`
        : lines.join("\n");
    return { header, props, snippet };
  };

  const byName = new Map(items.map((i) => [i.name, i]));
  /** An item by name, or by a former name it replaces (`gantt-view` → `gantt`). */
  const resolve = (name) => byName.get(name) ?? items.find((i) => i.replaces.includes(name));
  return { root, items, shelves: SHELVES, rewriteImports, usageOf, byName, resolve };
}

/** Styles, palettes and presets, from the generated theme options and the preset files. */
export async function loadTheme(root) {
  const { SKINS, PALETTES } = await import(join(root, "registry/core/lib/theme-options.ts"));
  const dir = join(root, "registry/themes/presets");
  const presets = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ({ id: f.replace(/\.json$/, ""), ...JSON.parse(readFileSync(join(dir, f), "utf8")) }));
  return { styles: SKINS, palettes: PALETTES, presets };
}

/** One item as markdown: what an agent needs to install and use it, nothing else. */
export function describeItem(catalog, item, options) {
  const { header, props, snippet } = catalog.usageOf(item, options);
  const out = [`## ${item.name}`, "", item.description, "", `Install: \`${item.install} -y -o\``];
  if (!options?.compact) {
    const targets = item.files.map((f) => f.target);
    if (targets.length)
      out.push(`Files: ${targets.slice(0, 4).join(", ")}${targets.length > 4 ? `, … (${targets.length})` : ""}`);
    if (item.registryDependencies.length) out.push(`Brings: ${item.registryDependencies.join(", ")}`);
    if (item.docs) out.push(`After install: ${item.docs}`);
    if (item.replaces.length) out.push(`Includes (former items, now files of this one): ${item.replaces.join(", ")}`);
  }
  if (header) out.push("", header);
  if (props.length) {
    out.push("", "| Prop | Type | Default | Notes |", "| --- | --- | --- | --- |");
    for (const p of props)
      out.push(
        `| ${p.name} | \`${String(p.type).replaceAll("|", "\\|")}\` | ${p.default ?? ""} | ${p.description ?? ""} |`,
      );
  }
  if (snippet) out.push("", "```tsx", snippet, "```");
  return out.join("\n");
}

/** Every item, one line each, grouped by shelf. Fonts share a line per genre: 54 lines would say the same thing. */
export function renderIndex(catalog) {
  const out = [];
  for (const shelf of catalog.shelves) {
    const items = catalog.items.filter((i) => i.shelf === shelf);
    if (!items.length) continue;
    out.push("", `## ${shelf} (${items.length})`);
    if (shelf === "Fonts") {
      out.push("", "`font-<id>`: self-hosted through Fontsource, loaded when the theme picks it.", "");
      const genres = Map.groupBy(items, (i) => /, (\w+) \(/.exec(i.description)?.[1] ?? "other");
      for (const [genre, list] of genres) out.push(`- ${genre}: ${list.map((i) => i.name).join(", ")}`);
      continue;
    }
    if (shelf === "Internal") {
      out.push(
        "",
        "Shared libs and hooks, not components: the items above that need them bring them on install.",
        "",
        ...items.map((i) => `- ${i.name}: ${i.description}`),
      );
      continue;
    }
    let group;
    for (const item of items) {
      if (item.group !== group && ["Primitives", "Motion"].includes(shelf)) {
        group = item.group;
        out.push("", `### ${group}`, "");
      } else if (group === undefined) {
        group = null;
        out.push("");
      }
      out.push(`- ${item.name}: ${item.description}`);
    }
  }
  return out.join("\n").trim();
}

export const tokens = (text) => Math.round(text.length / 4);
