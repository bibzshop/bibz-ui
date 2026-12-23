/**
 * The library as data, read from the sources of a checkout: every registry
 * item with its shelf, its install command, where its files land, and (from
 * its demo) a props table and a usage snippet. One reader for everything an
 * agent is given: the skill's index, `llms.txt`, `llms-full.txt`, the MCP server.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join, relative } from "node:path";
import { itemOn, PRIMITIVES } from "../../../scripts/primitives/index.mjs";

export const SETUP = `1. shadcn: \`npx shadcn@latest init\` (React 19, Tailwind 4, the \`@/\` alias on \`src/\`).
2. Declare the registry in \`components.json\`: \`"registries": { "@bibz": "https://ui.bibz-lab.fr/r/{name}.json" }\` for Radix (default); \`…/r/base-ui/{name}.json\` for Base UI, \`…/r/ui-sdk/{name}.json\` for UI SDK (see "Primitive libraries").
3. \`npx shadcn@latest add @bibz/theme @bibz/style-<id> -y -o\` (styles: see below; \`-o\` because \`-y\` alone stops on an existing file).
4. Main CSS, in this order, and nothing else from shadcn's init (delete its \`@theme inline\`, \`:root\` and \`.dark\` blocks: Bibz owns the tokens):
   \`@import "tailwindcss"; @import "tw-animate-css"; @import "./styles/bibz/bibz.css"; @import "./styles/bibz/skins/<id>.css";\`
5. Wrap the app: \`<ThemeProvider defaultTheme={withStyle(DEFAULT_THEME, "<id>")}>\` from \`@/lib/theme\`. Server-rendered (Next): also \`<html suppressHydrationWarning>\` and, in \`<head>\`, \`<script dangerouslySetInnerHTML={{ __html: themeScript({ defaultTheme }) }} />\`: the saved theme is there before the first paint.
6. Add components: \`npx shadcn@latest add @bibz/<name> -y -o\`. Their dependencies (other items, npm packages) come with them.

Without shadcn, by import: \`pnpm add @bibzshop/ui\`; CSS \`@import "tailwindcss"; @import "@bibzshop/ui/styles.css";\`; \`import { Button } from "@bibzshop/ui/button"\` (one path per item, or a family: \`@bibzshop/ui/base\`); theme and icons from \`@bibzshop/ui/core\`. Charts, calendar, markdown, code, editor, flow, graph, 3D and whiteboard need their own packages: get_component names them.`;

/** How a project picks the headless library under the components (docs/primitives.md). */
export const PRIMITIVES_GUIDE = `Every component exists on ${PRIMITIVES.map((p) => `${p.title}${p.beta ? " (beta)" : ""}`).join(", ")}: same item names, parts, props (\`asChild\`, \`onOpenChange\`, \`onValueChange\`…), \`data-slot\`s and classes, so code and styles do not change. Pick one per project, by the \`@bibz\` URL in \`components.json\`:
${PRIMITIVES.map((p) => `- ${p.title}: \`"@bibz": "https://ui.bibz-lab.fr/r/${p.path}{name}.json"\`${p.path ? "" : ` (default; to pin it: \`/r/${p.id}/{name}.json\`)`}`).join("\n")}
On UI SDK, put \`@import "@ui-sdk/core/layer.css";\` first in the main stylesheet, above \`tailwindcss\`.
By import instead: \`@bibzshop/ui/<family>\` is Radix, \`@bibzshop/ui/base-ui/<family>\` and \`@bibzshop/ui/ui-sdk/<family>\` the others; \`@bibzshop/ui/core\` (theme, icons) is shared. Do not mix libraries in one project.`;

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
  "3D",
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

const COMPONENT_SHELVES = new Set([
  "Primitives",
  "Patterns",
  "Templates",
  "Data",
  "Flow",
  "Graph",
  "3D",
  "Editor",
  "Whiteboard",
  "AI",
  "Agents",
  "Motion",
  "Effects",
]);

const GROUP_ORDER = {
  Primitives: ["actions", "forms", "overlays", "navigation", "display", "feedback", "layout", "utilities"],
  Patterns: ["cards", "auth", "navigation", "settings"],
  Templates: ["shells", "auth", "ai", "data", "ops", "product"],
  Data: ["tables", "boards", "calendars", "charts", "grids", "views", "collaboration", "editors"],
  Flow: ["canvas", "nodes", "edges"],
  "3D": ["viewer", "materials", "controls"],
  AI: ["chat", "inputs", "activity", "citations", "developer"],
  Agents: ["identity", "workspace", "management"],
  Motion: ["text", "reveal", "interaction", "svg"],
  Effects: ["backgrounds", "surfaces", "media", "meters", "privacy"],
};

export const CATEGORY_DESCRIPTIONS = {
  // Shelves
  Primitives: "Foundational UI building blocks: buttons, forms, overlays, navigation, display, feedback and layout.",
  Patterns: "Reusable composed patterns built from primitives: auth shells, settings kits, cards and workspace menus.",
  Templates: "Ready-made full screens and feature blocks with realistic fixtures ready to wire to real data.",
  Data: "Rich data experiences: tables, boards, calendars, Gantt timelines, charts, visual grids, multi-views and editors.",
  Flow: "Interactive node graphs, workflow builders, pipelines and diagrams built on React Flow.",
  Graph: "Network graphs on Sigma.js (WebGL): layouts, communities, search, legend, details and minimap.",
  "3D": "3D parts on react-three-fiber: a model viewer for printed parts, print materials, swatches and a parameter panel.",
  Editor: "Rich text editor on TipTap: toolbar, bubble menus, slash commands, mentions, tables, code and blocks.",
  Whiteboard: "Hand-drawn canvas on Excalidraw: toolbar, shape library, export, collaborators and static viewer.",
  AI: "Conversational and agentic UI primitives: chat, prompt inputs, reasoning traces, tool calls, citations and dev viewers.",
  Agents:
    "Multi-agent identity, workspaces and management: animated mascots, avatars, cards, rosters, sessions and editors.",
  Motion:
    "Choreographed typography, scroll reveals, pointer interactions and animated SVGs powered by Anime.js and Motion.",
  Effects:
    "Procedural GPU/CSS backgrounds, material surfaces (glass, dither, afterglow), dithered media, meters and privacy masks.",
  Core: "Theme engine, swappable icon module, motion presets and utility helpers.",
  Styles: "Installable design systems and brand styles that transform the entire library.",
  Fonts: "Self-hosted Fontsource font packages wired directly into the theme axes.",
  Presets: "Curated ready-made theme combinations (style + palette + icons + fonts).",
  "Agent skills": "Documentation skills and rules shipped into projects for coding agents.",
  Internal: "Shared internal libraries and hooks automatically pulled in by components.",

  // Primitives groups
  "Primitives/actions": "Buttons, icon buttons, copy buttons, toggles, segmented controls and swipe gestures.",
  "Primitives/forms":
    "Text inputs, typed fields (money, duration, time, OTP), selectors, date pickers, uploads and validation.",
  "Primitives/overlays":
    "Dialogs, confirmation prompts, sheets, drawers, popovers, menus, command palette, tooltips and tours.",
  "Primitives/navigation":
    "Sidebars, mobile docks, page/view headers, tabs, breadcrumbs, pagination and branched menus.",
  "Primitives/display":
    "Cards, stat KPIs, tables, avatars, badges, media players, image viewers/compare, QR codes and trees.",
  "Primitives/feedback":
    "Alerts, banners, toasts (Sonner), spinners, skeletons, progress/pace bars, status marks and empty states.",
  "Primitives/layout": "Resizable split panels, styled scroll areas and hairline separators.",
  "Primitives/utilities": "Shared primitive helper hooks and utilities.",

  // Patterns groups
  "Patterns/cards": "Specialised editorial and media cards composed from base card primitives.",
  "Patterns/auth": "Reusable authentication frame and OAuth/split-screen layout parts.",
  "Patterns/navigation": "Account dropdowns and multi-tenant workspace switchers for app chrome.",
  "Patterns/settings": "Structured settings page layout with grouped nav, sections, danger zone and save bar.",

  // Templates (blocks) groups
  "Templates/shells": "Complete application, page and analytics dashboard frames ready to populate.",
  "Templates/auth": "Drop-in login, sign-up, OTP verification and password reset screens.",
  "Templates/ai": "Drop-in AI chatbot workspace combining sessions, tools, approvals, citations and voice.",
  "Templates/data":
    "Ready-made data tables, kanban boards, calendars, Gantt roadmaps, multi-view databases and CSV import.",
  "Templates/ops":
    "Developer & admin console blocks: env secrets, API keys, IP allowlist, job queue, integrations, team and settings.",
  "Templates/product":
    "Product and growth screens: pricing, onboarding wizard, changelog timeline, swipe duel and error pages.",

  // Data groups
  "Data/tables":
    "Enterprise TanStack DataTable (sort, filter, virtual, inline edit, tree rows) and rich formatted DataCells.",
  "Data/boards": "Drag-and-drop Kanban boards with swimlanes and composable Sortable lists/grids.",
  "Data/calendars": "Event scheduling BigCalendar (month/week/day/agenda) and multi-scale resource Gantt timeline.",
  "Data/charts":
    "Recharts kit (default/dot/dither), inline sparklines, Sankey flows, heatmaps, uptime bars and ratio balancers.",
  "Data/grids":
    "Visual editorial layouts: Bento/Masonry media grid, accordion gallery, 3D constellation sphere, flex carousel and widget dashboard.",
  "Data/views":
    "Notion-style multi-view orchestrator unifying tabs, search, faceted filters, pagination and detail sheets.",
  "Data/collaboration": "In-app notification center inbox and threaded comment discussions with replies and reactions.",
  "Data/editors": "CodeMirror 6 Markdown editor with slash commands and collapsible JSON tree/diff inspector.",

  // Flow groups
  "Flow/canvas": "Themed React Flow canvas with dotted ground, zoom controls, minimap and floating panels.",
  "Flow/nodes":
    "Card-surface flow nodes with status states, typed handles and ready-made schema/group/annotation nodes.",
  "Flow/edges": "Animated flow edges with status tones, marching current, pulse particles and label pills.",

  // AI groups
  "AI/chat":
    "Full chat screens, auto-scrolling conversations, streaming markdown messages, turn scrollers, actions and suggestions.",
  "AI/inputs":
    "Prompt composer with @mentions and /commands, speech dictation, live voice waveform pill and LLM model selector.",
  "AI/activity":
    "Live agent traces, thinking/action loaders, reasoning traces, tool calls, tasks, plans, approval cards and context gauges.",
  "AI/citations": "RAG source cards, favicon strips and inline numbered citation pills with hover previews.",
  "AI/developer":
    "Syntax-highlighted code blocks, unified/split diff viewers, ANSI log terminals, structured log streams and file trees.",

  // Agents groups
  "Agents/identity": "Animated pixel-bot mascots, provider icons, state-ring avatars and live agent profile cards.",
  "Agents/workspace": "Team agent rosters, date-grouped session lists and MCP/skill/plugin connector cards.",
  "Agents/management": "Character-sheet agent editor/wizard and quick-launch task dispatch dialog.",

  // Motion groups
  "Motion/text": "Animated headlines, scramble decode, typewriter, shimmer, word rotation and rolling/ticking numbers.",
  "Motion/reveal":
    "Scroll and mount entrances, stagger waves, marquees, parallax, timelines, stamps, image reveals and sand dissolve.",
  "Motion/interaction":
    "Pointer-reactive surfaces: magnetic attraction, 3D tilt glare, cursor spotlight and press ripples.",
  "Motion/svg": "SVG stroke drawing, shape morphing, self-drawing status icons and 36 micro-animated glyphs.",

  // Effects groups
  "Effects/backgrounds":
    "WebGL2 and CSS backdrops: film-grain gradients, soft mesh gradients, ambient embers, GPU dither fields and ASCII.",
  "Effects/surfaces":
    "Composable material wrappers: universal EffectSurface, style-driven Effect slots, liquid glass and luminous afterglow.",
  "Effects/media": "8×8 Bayer dithered photography, dot-matrix wordmark logos and dithered empty-state motifs.",
  "Effects/meters": "Dot-matrix LED displays, animated quota dot meters and gliding dithered telemetry gauges.",
  "Effects/privacy":
    "Optical 8×8 Bayer privacy veil for masking secrets, API keys and sensitive values with click/hold reveal.",
};

const EFFECT_AWARE_RE = /\b(?:effectProps|useActiveEffect|EffectSurface)\b|data-fx-aware/;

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
      return ["Data", cats[1]];
    case "flow":
      return ["Flow", cats[1]];
    case "graph":
      return ["Graph", cats[1]];
    case "three":
      return ["3D", cats[1]];
    case "editor":
      return ["Editor", cats[1]];
    case "whiteboard":
      return ["Whiteboard", cats[1]];
    case "ai":
      return ["AI", cats[1]];
    case "agents":
      return ["Agents", cats[1]];
    case "motion":
      return ["Motion", cats[1]];
    case "fx":
      return ["Effects", cats[1]];
    case "themes":
      return [cats.includes("font") ? "Fonts" : "Presets"];
    case "core":
      return [cats.includes("style") ? "Styles" : "Core"];
    default:
      return ["Agent skills"];
  }
}

function groupRank(shelf, group) {
  const order = GROUP_ORDER[shelf];
  if (!order || !group) return 999;
  const idx = order.indexOf(group);
  return idx === -1 ? 999 : idx;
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

/** `^3.11.0` → `3`, `^0.188.0` → `0.188`, a pinned beta as it is: what to write after `pnpm add <name>@`. */
const addSpec = (name, range) => {
  const version = range.replace(/^[^\d]*/, "");
  if (version.includes("-")) return `${name}@${version}`;
  const [major, minor] = version.split(".");
  return `${name}@${major === "0" ? `0.${minor}` : major}`;
};
const depName = (d) => (d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);

/** Multi-line imports on one line: in a snippet the usage matters, not twenty lines of names. */
const packImports = (code) =>
  code.replace(/^import [\s\S]*?;$/gm, (i) => i.replace(/\s*\n\s*/g, " ").replace(/, \}/, " }"));

const firstComment = (src) => /\/\*\*[\s\S]*?\*\//.exec(src.slice(0, 6000))?.[0] ?? "";
const plainComment = (comment) =>
  comment
    .replace(/^\/\*\*\s*|\s*\*\/$/g, "")
    .split("\n")
    .map((l) => l.replace(/^\s*\* ?/, ""))
    .join("\n")
    .trim();

function detectEffectAware(root, shelf, files) {
  if (!COMPONENT_SHELVES.has(shelf)) return false;
  for (const f of files) {
    if (!/\.(tsx?|mjs)$/.test(f.source)) continue;
    const abs = join(root, f.source);
    if (!existsSync(abs)) continue;
    const src = readFileSync(abs, "utf8");
    if (EFFECT_AWARE_RE.test(src)) return true;
  }
  return false;
}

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
      const effectAware = detectEffectAware(root, shelf, files);
      items.push({
        name: raw.name,
        family,
        shelf,
        group,
        categories: raw.categories ?? [],
        tags: raw.meta?.tags ?? [],
        useCases: raw.meta?.useCases ?? [],
        effectAware,
        type: raw.type,
        title: raw.title ?? raw.name,
        description: raw.description ?? "",
        install: `npx shadcn@latest add @bibz/${raw.name}`,
        dependencies: raw.dependencies ?? [],
        devDependencies: raw.devDependencies ?? [],
        registryDependencies: raw.registryDependencies ?? [],
        files,
        docs: raw.docs,
        /** A shared lib or hook other items depend on: installable, never listed as a component. */
        internal: raw.meta?.internal === true,
        /** Former item names now merged into this one (their files are files of this item). */
        replaces: raw.meta?.replaces ?? [],
        /** The other libraries where the item has code of its own (twins), and its dependencies there. */
        ownCode: PRIMITIVES.slice(1)
          .map((p) => ({ id: p.id, on: itemOn(raw, dir, p.id) }))
          .filter(({ on }) => on.twins.length > 0)
          .map(({ id, on }) => ({ id, dependencies: on.dependencies ?? [] })),
        demo: existsSync(join(dir, "demos", `${raw.name}.tsx`))
          ? relative(root, join(dir, "demos", `${raw.name}.tsx`))
          : undefined,
      });
    }
  }
  items.sort(
    (a, b) =>
      SHELVES.indexOf(a.shelf) - SHELVES.indexOf(b.shelf) ||
      groupRank(a.shelf, a.group) - groupRank(b.shelf, b.group) ||
      (a.group ?? "").localeCompare(b.group ?? ""),
  );

  /** `@/registry/base/ui/button` → `@/components/ui/button`, as the shadcn CLI rewrites it on install. */
  const rewriteImports = (code) =>
    code.replace(/(["'])(@\/registry\/[^"']+)\1/g, (all, q, spec) => {
      // The pictures of the demos are not installed: the reader has their own.
      const to = /\/demos\/shared\//.test(spec)
        ? `@/assets/${spec.split("/").at(-1)}`
        : (importPaths.get(spec.replace(/\.tsx?$/, "")) ?? importPaths.get(spec));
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
    const lines = packImports(rewriteImports(code)).split("\n");
    const snippet =
      lines.length > maxLines
        ? `${lines.slice(0, maxLines).join("\n")}\n// … (${lines.length - maxLines} more lines in the demo)`
        : lines.join("\n");
    return { header, props, snippet };
  };

  const byName = new Map(items.map((i) => [i.name, i]));
  /** An item by name, or by a former name it replaces (`gantt-view` → `gantt`). */
  const resolve = (name) => byName.get(name) ?? items.find((i) => i.replaces.includes(name));

  const { peerDependencies, peerDependenciesMeta } = JSON.parse(
    readFileSync(join(root, "packages/ui/package.json"), "utf8"),
  );
  /**
   * The optional packages an item needs when it is used by import, with everything it is
   * made of (`shadcn add` installs them itself): `["recharts@3"]` for `chart`.
   */
  const packagesOf = (item) => {
    const seen = new Set();
    const packages = new Set();
    const queue = [item.name];
    for (let name = queue.pop(); name; name = queue.pop()) {
      const it = byName.get(name);
      if (!it || seen.has(name)) continue;
      seen.add(name);
      for (const d of [...it.dependencies, ...it.devDependencies].map(depName))
        if (peerDependenciesMeta[d]?.optional) packages.add(addSpec(d, peerDependencies[d]));
      queue.push(...it.registryDependencies.map((d) => d.replace("@bibz/", "")));
    }
    return [...packages].sort();
  };
  /** What an item is imported from without the registry. */
  const packagePathOf = (item, lib = "") =>
    /^registry\//.test(item.files[0]?.source ?? "") && item.family !== "themes" && !/\.css$/.test(item.files[0].source)
      ? `@bibzshop/ui/${item.family === "core" ? "core" : `${lib}${item.name}`}`
      : undefined;
  return {
    root,
    items,
    shelves: SHELVES,
    rewriteImports,
    usageOf,
    byName,
    resolve,
    packagesOf,
    packagePathOf,
    addSpec: (name) => addSpec(name, peerDependencies[name]),
  };
}

/** Structured summary of shelves and their sub-categories: `{ shelf, group, count, description, examples }`. */
export function listCategories(catalog, shelfFilter) {
  const summaries = [];
  const shelves = shelfFilter
    ? catalog.shelves.filter((s) => s === shelfFilter)
    : catalog.shelves.filter((s) => COMPONENT_SHELVES.has(s));

  for (const shelf of shelves) {
    const shelfItems = catalog.items.filter((i) => i.shelf === shelf && !i.internal);
    if (!shelfItems.length) continue;
    const grouped = new Map();
    for (const item of shelfItems) {
      const key = item.group ?? "";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(item);
    }
    for (const [group, list] of grouped) {
      const descKey = group ? `${shelf}/${group}` : shelf;
      summaries.push({
        shelf,
        group: group || undefined,
        count: list.length,
        description: CATEGORY_DESCRIPTIONS[descKey] ?? CATEGORY_DESCRIPTIONS[shelf] ?? "",
        examples: list.slice(0, 4).map((i) => i.name),
      });
    }
  }
  return summaries;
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

/** Lets Node import the engine's TypeScript, whose relative imports have no extension. */
const tsResolver = `export async function resolve(specifier, context, next) {
  try { return await next(specifier, context); }
  catch (error) { if (specifier.startsWith(".") && !/\\.\\w+$/.test(specifier)) return next(specifier + ".ts", context); throw error; }
}`;
let tsResolving = false;

/** The theme engine's catalogue (registry/core/lib/engine): every id an agent may write in a `Theme`. */
export async function loadEngine(root) {
  if (!tsResolving) {
    register(`data:text/javascript,${encodeURIComponent(tsResolver)}`);
    tsResolving = true;
  }
  const dir = join(root, "registry/core/lib/engine");
  const [animation, atmosphere, material, tweaks] = await Promise.all(
    ["animation", "atmosphere", "material", "tweaks"].map((f) => import(join(dir, `${f}.ts`))),
  );
  return {
    materials: material.MATERIALS,
    reveals: material.REVEALS,
    animations: animation.ANIMATIONS,
    backdrops: atmosphere.BACKDROPS,
    textures: atmosphere.TEXTURES,
    targets: atmosphere.TARGETS,
    shadows: tweaks.SHADOW_KINDS,
  };
}

/** The engine guide: the layers, a theme as JSON, the component contract. */
export function engineGuide(root) {
  return readFileSync(join(root, "docs/engine.md"), "utf8").trim();
}

/** The catalogue as markdown, one line per id. */
export function renderEngine(e) {
  const params = (m) =>
    m.params.length
      ? m.params
          .map((p) => `\`${p.key}\` ${p.options ? p.options.join("|") : `${p.min}-${p.max}`} (${p.default})`)
          .join(", ")
      : "none";
  return [
    "## Materials: `material: { id, params, reveal }`, params as `key range (default)`",
    ...e.materials.map((m) => `- ${m.id}: ${m.description} Reveal \`${m.reveal}\`. Params: ${params(m)}.`),
    "",
    '## Reveals: `material.reveal` ("auto" = the material\'s own)',
    ...e.reveals.map((r) => `- ${r.id}: ${r.description}`),
    "",
    '## Animation presets: `animation` ("auto" = the style\'s own, or an AnimationSpec)',
    ...e.animations.map((a) => `- ${a.id}: ${a.description} (${a.duration} ms, ${a.easing.type})`),
    "",
    "## Backdrops: `atmosphere.backdrop`",
    ...e.backdrops.map((b) => `- ${b.id}: ${b.description}`),
    "",
    "## Finishes: `atmosphere.targets: { <target>: { texture, amount 0-1 } }`, one per part of the UI",
    ...e.targets.map((t) => `- ${t.id}: ${t.description}`),
    `Textures: ${e.textures.map((t) => `\`${t.id}\` (${t.description})`).join(", ")}`,
    "Screen: `atmosphere.vignette` 0-1 (on the film), `atmosphere.glow` 0-1 (pointer light on the ground)",
    "",
    `## Shadows: \`tweaks.shadow\`: ${e.shadows.map((s) => s.id).join(" | ")}`,
  ].join("\n");
}

/** One item as markdown: what an agent needs to install and use it, nothing else. */
export function describeItem(catalog, item, options) {
  const { header, props, snippet } = catalog.usageOf(item, {
    ...(options?.compact ? {} : { maxLines: 48 }),
    ...options,
  });
  const out = [`## ${item.name}`, "", item.description, "", `Install: \`${item.install} -y -o\``];
  const lib = PRIMITIVES.find((p) => p.id === options?.primitives);
  const path = catalog.packagePathOf(item, lib?.path);
  const packages = catalog.packagesOf(item);
  if (path) out.push(`Or by import: \`${path}\`${packages.length ? `, with \`pnpm add ${packages.join(" ")}\`` : ""}`);
  if (!options?.compact) {
    const catPath = [item.shelf, item.group, item.categories?.[2]].filter(Boolean).join(" / ");
    if (catPath) out.push(`Category: ${catPath}`);
    if (item.tags?.length) out.push(`Tags: ${item.tags.join(", ")}`);
    if (item.effectAware) out.push("Effects: supports `effect` prop and global `data-effect`");
    const targets = item.files.map((f) => f.target);
    if (targets.length)
      out.push(`Files: ${targets.slice(0, 4).join(", ")}${targets.length > 4 ? `, … (${targets.length})` : ""}`);
    if (item.registryDependencies.length) out.push(`Brings: ${item.registryDependencies.join(", ")}`);
    if (item.docs) out.push(`After install: ${item.docs}`);
    if (item.replaces.length) out.push(`Includes (former items, now files of this one): ${item.replaces.join(", ")}`);
    if (lib?.path) {
      const own = item.ownCode.find((o) => o.id === lib.id);
      out.push(
        `On ${lib.title}: registry \`https://ui.bibz-lab.fr/r/${lib.path}{name}.json\`; ${own ? `its own ${lib.title} code, needs ${own.dependencies.join(", ") || "nothing more"}` : "the same code as on Radix"}.`,
      );
    } else if (item.ownCode.length)
      out.push(
        `Also on: ${item.ownCode.map((o) => PRIMITIVES.find((p) => p.id === o.id)?.title).join(", ")} (same API; pass \`primitives\` for details).`,
      );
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
      if (item.group && item.group !== group && COMPONENT_SHELVES.has(shelf)) {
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
