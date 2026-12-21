/**
 * Everything the site shows comes from the registry itself: the family
 * `registry.json` files (names, descriptions, files, dependencies), the demo
 * file of each item, and the item's source files. Nothing is written twice.
 */
import type { ComponentType } from "react";
import PRIMITIVES_JSON from "../../../scripts/primitives/primitives.json";

export interface RegistryFile {
  readonly path: string;
  readonly type: string;
  readonly target?: string;
}

export interface RegistryItem {
  readonly name: string;
  readonly type: string;
  readonly title?: string;
  readonly description?: string;
  readonly dependencies?: readonly string[];
  readonly registryDependencies?: readonly string[];
  readonly files?: readonly RegistryFile[];
  readonly categories?: readonly string[];
  readonly docs?: string;
  readonly meta?: RegistryMeta;
}

/** Bibz's own keys in a registry item's `meta`. */
export interface RegistryMeta {
  /** A shared lib or hook other items depend on: installable, never listed as a component. */
  readonly internal?: boolean;
  /** Former item names now merged into this one (`gantt-view` → `gantt`). */
  readonly replaces?: readonly string[];
  /** One line per part, keyed by file name without extension (`gantt-view`). */
  readonly parts?: Readonly<Record<string, string>>;
  /** Concise lowercase search keywords for discovery in the site and MCP server. */
  readonly tags?: readonly string[];
  /** Short lowercase UI use-cases this component answers. */
  readonly useCases?: readonly string[];
}

/** A documented prop, as a demo file exports it in `props`. */
export interface PropDoc {
  readonly name: string;
  readonly type: string;
  readonly default?: string;
  readonly description?: string;
}

/** The contract of `registry/<family>/demos/<item>.tsx`. */
export interface DemoModule {
  readonly default: ComponentType;
  readonly variants?: Readonly<Record<string, ComponentType>>;
  readonly props?: readonly PropDoc[];
  /** Taller or full-bleed preview. */
  readonly layout?: "center" | "padded" | "fullscreen";
}

export interface Entry extends RegistryItem {
  readonly family: string;
  readonly hasDemo: boolean;
  /** `meta.internal`: a shared lib or hook, kept out of browsing, the palette and the counts. */
  readonly internal: boolean;
  /** `meta.replaces`: former item names that now resolve to this entry. */
  readonly replaces: readonly string[];
  /** What the item is made of: one part per file, in registry order. */
  readonly parts: readonly Part[];
}

/** One file of an item, as the component page lists it under "what's inside". */
export interface Part {
  /** File name without extension: `gantt-view`. */
  readonly name: string;
  /** Path in the family folder (`ui/gantt/gantt-view.tsx`): pass the file to `loadSource`. */
  readonly path: string;
  readonly file: RegistryFile;
  /** Where it lands in a project: `@/components/ui/gantt/gantt-view`. */
  readonly importPath?: string;
  readonly kind: "component" | "lib" | "hook" | "style" | "other";
  /** One line, from `meta.parts` when the item declares it. */
  readonly description?: string;
}

/** A name a part exports, read from its source by `loadParts`. */
export interface PartExport {
  readonly name: string;
  readonly kind: "component" | "hook" | "type" | "value";
}

export interface LoadedPart extends Part {
  readonly exports: readonly PartExport[];
  /** `description`, or else the first sentence of the file's header comment. */
  readonly summary?: string;
}

/** Display order and blurbs of the families. */
export const FAMILIES: readonly { id: string; name: string; blurb: string }[] = [
  { id: "base", name: "Primitives", blurb: "Buttons, cards, menus, fields: the bricks everything else is built from." },
  {
    id: "patterns",
    name: "Patterns",
    blurb: "Specialised components composed from primitives: poster card…",
  },
  { id: "data", name: "Data", blurb: "Tables, grids, kanban, calendar, dashboard, charts, editor." },
  { id: "gantt", name: "Gantt", blurb: "Timelines and schedules." },
  { id: "flow", name: "Flow", blurb: "Node graphs, pipelines and interactive diagrams on React Flow." },
  {
    id: "graph",
    name: "Graph",
    blurb: "Network graphs on Sigma.js (WebGL): layouts, communities, search, legend, details, minimap.",
  },
  {
    id: "three",
    name: "3D",
    blurb: "Printed parts in 3D on react-three-fiber: model viewer, print materials, swatches, parameter panel.",
  },
  {
    id: "editor",
    name: "Editor",
    blurb: "Rich text on TipTap: toolbar, menus, slash commands, mentions, tables, code, block editor.",
  },
  {
    id: "whiteboard",
    name: "Whiteboard",
    blurb: "Hand-drawn canvas on Excalidraw: toolbar, shape library, export, collaborators, static viewer.",
  },
  { id: "ai", name: "AI", blurb: "Conversation, message, prompt, tool, reasoning, plan." },
  {
    id: "agents",
    name: "Agents",
    blurb: "Agent mascot, avatar, card, roster, editor, connectors and sessions.",
  },
  { id: "motion", name: "Motion", blurb: "Animated text, reveals, counters and scenes, on Anime.js." },
  { id: "fx", name: "Effects", blurb: "Dither, dot matrix, ascii, gradient mesh, liquid glass." },
  {
    id: "blocks",
    name: "Blocks",
    blurb: "Ready-made app shells, auth, AI chatbot, ops/admin, data & product blocks.",
  },
  { id: "core", name: "Core", blurb: "The theme engine, the icon module, the motion preset." },
  { id: "themes", name: "Themes", blurb: "Fonts and ready-made theme presets." },
];

const registries = import.meta.glob<{ items: RegistryItem[] }>("../../../registry/*/registry.json", {
  eager: true,
  import: "default",
});
const demos = import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx");
// The same demos with every registry import resolved to its twin (scripts/primitives/vite-plugin.mjs).
const demosOn: Record<PrimitivesId, typeof demos> = {
  radix: demos,
  "base-ui": import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx", { query: "?primitives=base-ui" }),
  "ui-sdk": import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx", { query: "?primitives=ui-sdk" }),
};
const sources = import.meta.glob<string>("../../../registry/**/*.{ts,tsx,css,json}", {
  query: "?raw",
  import: "default",
});

const familyOf = (path: string) => path.split("/").at(-2) ?? "";
const demoKey = (family: string, name: string) => `../../../registry/${family}/demos/${name}.tsx`;

const stem = (path: string) => (path.split("/").at(-1) ?? path).replace(/\.[^.]+$/, "");

function partKind(file: RegistryFile): Part["kind"] {
  if (/\.css$/.test(file.path)) return "style";
  if (file.type === "registry:hook" || /^use-/.test(stem(file.path))) return "hook";
  if (file.type === "registry:lib" || file.target?.startsWith("@lib/")) return "lib";
  if (/\.tsx$/.test(file.path)) return "component";
  return "other";
}

const partsOf = (item: RegistryItem): Part[] =>
  (item.files ?? []).map((file) => ({
    name: stem(file.path),
    path: file.path,
    file,
    importPath: importPath(file.target),
    kind: partKind(file),
    description: item.meta?.parts?.[stem(file.path)],
  }));

export const ENTRIES: readonly Entry[] = Object.entries(registries)
  .flatMap(([path, reg]) =>
    reg.items.map((item) => {
      const family = familyOf(path);
      return {
        ...item,
        family,
        hasDemo: demoKey(family, item.name) in demos,
        internal: item.meta?.internal === true,
        replaces: item.meta?.replaces ?? [],
        parts: partsOf(item),
      };
    }),
  )
  .sort((a, b) => a.name.localeCompare(b.name));

/** An entry by name, or by a former name it replaces (`/components/gantt-view` shows `gantt`). */
export function entry(name: string): Entry | undefined {
  return ENTRIES.find((e) => e.name === name) ?? ENTRIES.find((e) => e.replaces.includes(name));
}

/** The shared libs and hooks (`meta.internal`): installable, listed apart from the components. */
export const INTERNALS: readonly Entry[] = ENTRIES.filter((e) => e.internal);

/** The names a source file exports, sorted components, hooks, values, then types. */
export function exportsOf(src: string): PartExport[] {
  const found = new Map<string, boolean>();
  const declared =
    /^export\s+(?:default\s+)?(?:declare\s+)?(?:async\s+)?(function\*?|const|let|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm;
  for (const m of src.matchAll(declared)) if (m[2]) found.set(m[2], m[1] === "interface" || m[1] === "type");
  for (const m of src.matchAll(/^export\s+(type\s+)?\{([^}]*)\}/gm))
    for (const raw of (m[2] ?? "").split(",")) {
      const isType = Boolean(m[1]) || /^\s*type\s/.test(raw);
      const name = raw
        .replace(/^\s*type\s+/, "")
        .split(/\s+as\s+/)
        .at(-1)
        ?.trim();
      if (name && name !== "default") found.set(name, isType);
    }
  const kindOf = (name: string, isType: boolean): PartExport["kind"] =>
    isType ? "type" : /^use[A-Z]/.test(name) ? "hook" : /^[A-Z][a-z]/.test(name) ? "component" : "value";
  const order = ["component", "hook", "value", "type"];
  return [...found]
    .map(([name, isType]) => ({ name, kind: kindOf(name, isType) }))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name));
}

const headerSummary = (src: string) => {
  const doc = /\/\*\*([\s\S]*?)\*\//.exec(src.slice(0, 6000))?.[1];
  const text = doc
    ?.split("\n")
    .map((l) => l.replace(/^\s*\* ?/, "").trim())
    .join(" ")
    .trim();
  return text ? (/^(.*?[.:])(\s|$)/.exec(text)?.[1] ?? text) : undefined;
};

/** The parts of an entry with what each exports (reads the sources, lazily). */
export async function loadParts(e: Entry): Promise<readonly LoadedPart[]> {
  return Promise.all(
    e.parts.map(async (part) => {
      const src = part.kind === "style" ? "" : ((await loadSource(e, part.file)) ?? "");
      return { ...part, exports: exportsOf(src), summary: part.description ?? headerSummary(src) };
    }),
  );
}

export function entriesOf(family: string): readonly Entry[] {
  return ENTRIES.filter((e) => e.family === family);
}

export function loadDemo(e: Entry, lib: PrimitivesId = DEFAULT_PRIMITIVES): Promise<DemoModule> | undefined {
  return demosOn[lib][demoKey(e.family, e.name)]?.();
}

/** A file's source on a library: its twin (`x.base-ui.tsx`) when it has one. */
export function loadSource(
  e: Entry,
  file: RegistryFile,
  lib: PrimitivesId = DEFAULT_PRIMITIVES,
): Promise<string> | undefined {
  return sources[sourceKey(e, file, lib)]?.() ?? sources[sourceKey(e, file, SOURCE_PRIMITIVES)]?.();
}

const sourceKey = (e: Entry, file: RegistryFile, lib: PrimitivesId) =>
  `../../../registry/${e.family}/${lib === SOURCE_PRIMITIVES ? file.path : file.path.replace(/\.(tsx?)$/, `.${lib}$&`)}`;

/** The libraries an item has its own code for (twins), beside Radix. */
export const twinsOf = (e: Entry): PrimitivesId[] =>
  PRIMITIVES.filter(
    (p) => p.id !== SOURCE_PRIMITIVES && (e.files ?? []).some((f) => sourceKey(e, f, p.id) in sources),
  ).map((p) => p.id);

export function loadDemoSource(e: Entry): Promise<string> | undefined {
  return sources[demoKey(e.family, e.name)]?.();
}

/**
 * The primitive libraries (docs/primitives.md). Radix is the source (its files are
 * the plain ones, the others are twins); the default is flagged in primitives.json.
 */
export type PrimitivesId = "radix" | "base-ui" | "ui-sdk";
export interface Primitives {
  readonly id: PrimitivesId;
  readonly title: string;
  readonly packages: readonly string[];
  /** Segment of the registry URL and package path: `""` for the default, else `<id>/`. */
  readonly path: string;
  readonly docs: string;
  readonly beta?: boolean;
  readonly default?: boolean;
}
export const SOURCE_PRIMITIVES: PrimitivesId = "radix";
export const PRIMITIVES: readonly Primitives[] = (PRIMITIVES_JSON as Omit<Primitives, "path">[]).map((p) => ({
  ...p,
  path: p.default ? "" : `${p.id}/`,
}));
export const DEFAULT_PRIMITIVES: PrimitivesId = PRIMITIVES.find((p) => p.default)?.id ?? SOURCE_PRIMITIVES;
export const primitivesOf = (id: PrimitivesId) => PRIMITIVES.find((p) => p.id === id) ?? PRIMITIVES[0]!;
/** The `@bibz` registry URL a project declares in `components.json` for a library. */
export const registryUrl = (id: PrimitivesId, origin = "https://ui.bibz-lab.fr") =>
  `${origin}/r/${primitivesOf(id).path}{name}.json`;

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

const RUNNERS: Record<PackageManager, string> = {
  pnpm: "pnpm dlx shadcn@latest",
  npm: "npx shadcn@latest",
  yarn: "yarn dlx shadcn@latest",
  bun: "bunx --bun shadcn@latest",
};

export const installCommand = (name: string, pm: PackageManager = "npm") => `${RUNNERS[pm]} add @bibz/${name}`;

/** Items with a `-src` twin (scripts/registry-split.mjs): those of the package's families. */
export const followsPackage = (e: Pick<Entry, "family">) => !["themes", "skills"].includes(e.family);

export const installManyCommand = (names: readonly string[], pm: PackageManager = "npm", flags?: string) =>
  `${RUNNERS[pm]} add ${names.map((n) => `@bibz/${n}`).join(" ")}${flags ? ` ${flags}` : ""}`;

/** Items shown as components (the core libs, fonts and helper libs live elsewhere). */
export const isComponent = (e: Entry) =>
  !e.internal && !["core", "themes"].includes(e.family) && !["registry:lib", "registry:hook"].includes(e.type);

/**
 * How the site shelves the components: primitives by usage (the second entry
 * of a base item's `categories`), then one shelf per family.
 */
export interface Shelf {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  /** The heading the shelf sits under. */
  readonly section: "Primitives" | "Motion & effects" | "Apps & kits" | "Templates";
  readonly has: (e: Entry) => boolean;
}

const usage = (id: string, name: string, blurb: string): Shelf => ({
  id,
  name,
  blurb,
  section: "Primitives",
  has: (e) => e.family === "base" && e.categories?.[1] === id,
});
/**
 * Motion (Anime.js) and effects (canvas, SVG, CSS) are one section, shelved by
 * what they do for you rather than by how they are drawn: `categories[1]`,
 * with a few items moved to where people look for them.
 */
const MOVED: Record<string, string> = {
  "number-roll": "numbers",
  "number-ticker": "numbers",
  "image-reveal": "images",
  "sand-away": "images",
  "refine-frame": "images",
  "dither-veil": "surfaces",
};
const KIND: Record<string, string> = {
  text: "text",
  meters: "numbers",
  reveal: "entrances",
  interaction: "pointer",
  svg: "svg",
  backgrounds: "backgrounds",
  surfaces: "surfaces",
  privacy: "surfaces",
  media: "images",
};
const kindOf = (e: Entry) => MOVED[e.name] ?? KIND[e.categories?.[1] ?? ""] ?? "surfaces";
const effect = (id: string, name: string, blurb: string): Shelf => ({
  id,
  name,
  blurb,
  section: "Motion & effects",
  has: (e) => (e.family === "motion" || e.family === "fx") && kindOf(e) === id,
});
const family = (ids: string[], name: string, blurb: string, section: Shelf["section"]): Shelf => ({
  id: ids[0] ?? name,
  name,
  blurb,
  section,
  has: (e) => ids.includes(e.family),
});

export const SHELVES: readonly Shelf[] = [
  usage("actions", "Actions", "Buttons and toggles: what the user presses."),
  usage("forms", "Forms", "Fields, pickers and their labels."),
  usage("overlays", "Menus & overlays", "Dialogs, sheets, popovers, menus, tooltips."),
  usage("navigation", "Navigation", "Tabs, sidebar, breadcrumb, pagination."),
  usage("display", "Display", "Cards, tables, badges, avatars: what shows content."),
  usage("feedback", "Feedback", "Alerts, toasts, progress, loading and empty states."),
  usage("layout", "Layout", "Separators, scroll areas, resizable panels."),
  effect("text", "Text", "Text that reveals, scrambles, types itself or shimmers."),
  effect("numbers", "Numbers & meters", "Counters, odometers, dot-matrix figures and gauges."),
  effect("entrances", "Entrances & scroll", "Reveals, staggers, timelines, marquees and parallax."),
  effect("pointer", "Pointer", "Magnetic, tilt, spotlight and ripple: surfaces that answer the pointer."),
  effect("svg", "Icons & SVG", "Strokes drawn by hand, shapes that morph, icons that animate."),
  effect("backgrounds", "Backgrounds", "Dither fields, ascii, mesh gradients, grain and embers."),
  effect("surfaces", "Surfaces & materials", "Liquid glass, afterglow, privacy veils, effect wrappers."),
  effect("images", "Images & media", "Image reveals, dissolves, dithered images and logos."),
  family(["ai"], "AI", "Conversation, message, prompt, tool, reasoning, plan.", "Apps & kits"),
  family(["agents"], "Agents", "Agent mascot, avatar, card, roster, editor, connectors and sessions.", "Apps & kits"),
  family(["data", "gantt"], "Data", "Tables, kanban, calendar, Gantt, dashboard, charts, editor.", "Apps & kits"),
  family(["flow"], "Flow", "Node graphs, pipelines and interactive diagrams on React Flow.", "Apps & kits"),
  family(
    ["graph"],
    "Graph",
    "Network graphs on Sigma.js (WebGL): layouts, communities, search, legend, details, minimap.",
    "Apps & kits",
  ),
  family(
    ["three"],
    "3D",
    "Printed parts in 3D on react-three-fiber: model viewer, print materials, swatches, parameter panel.",
    "Apps & kits",
  ),
  family(
    ["editor"],
    "Editor",
    "Rich text on TipTap: toolbar, menus, slash commands, mentions, tables, code, block editor.",
    "Apps & kits",
  ),
  family(
    ["whiteboard"],
    "Whiteboard",
    "Hand-drawn canvas on Excalidraw: toolbar, shape library, export, collaborators, static viewer.",
    "Apps & kits",
  ),
  family(["patterns"], "Patterns", "Specialised components composed from primitives.", "Templates"),
  family(
    ["blocks"],
    "Blocks",
    "Ready-made app shells, auth, AI chatbot, ops/admin, data & product blocks.",
    "Templates",
  ),
];

export const shelfOf = (e: Entry): Shelf | undefined => SHELVES.find((s) => s.has(e));

export const SECTIONS: readonly Shelf["section"][] = ["Primitives", "Motion & effects", "Apps & kits", "Templates"];

/** Sub-category option for filtering a shelf by `categories[1]`. */
export interface ShelfCategory {
  readonly id: string;
  readonly label: string;
  readonly slugs?: readonly string[];
}

/** Block sub-categories for filtering the `blocks` shelf by `categories[1]`. */
export interface BlockCategory {
  readonly id: "all" | "shells" | "ai" | "auth" | "data" | "ops" | "product";
  readonly label: string;
  readonly slugs: readonly string[];
}

export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  { id: "all", label: "All", slugs: [] },
  {
    id: "shells",
    label: "App & Shells",
    slugs: ["app-shell", "shells", "shell", "app", "dashboard", "page-shell", "layout"],
  },
  { id: "ai", label: "AI", slugs: ["ai", "chat", "chatbot", "agents"] },
  { id: "auth", label: "Auth", slugs: ["auth", "authentication"] },
  {
    id: "data",
    label: "Data",
    slugs: ["data", "data-table", "kanban", "gantt", "big-calendar", "analytics", "viz", "charts", "flow", "graph"],
  },
  {
    id: "ops",
    label: "Ops & Admin",
    slugs: ["ops", "admin", "ops-admin", "devtools", "security", "integrations", "settings", "infra"],
  },
  {
    id: "product",
    label: "Product",
    slugs: [
      "product",
      "marketing",
      "onboarding",
      "feedback",
      "billing",
      "team",
      "changelog",
      "pricing",
      "whiteboard",
      "editor",
    ],
  },
];

export type BlockCategoryId = BlockCategory["id"];

export function matchesBlockCategory(categoryId: BlockCategoryId, item: Entry): boolean {
  if (categoryId === "all") return true;
  const sub = item.categories?.[1]?.toLowerCase();
  if (!sub) return false;
  if (sub === categoryId) return true;
  const group = BLOCK_CATEGORIES.find((c) => c.id === categoryId);
  return group ? group.slugs.includes(sub) : false;
}

/** Sub-categories available on `/components` per shelf id. */
export const SHELF_CATEGORIES: Readonly<Record<string, readonly ShelfCategory[]>> = {
  blocks: BLOCK_CATEGORIES,
  data: [
    { id: "all", label: "All" },
    { id: "tables", label: "Tables" },
    { id: "boards", label: "Boards" },
    { id: "calendars", label: "Calendars" },
    { id: "charts", label: "Charts" },
    { id: "grids", label: "Grids" },
    { id: "views", label: "Views" },
    { id: "collaboration", label: "Collaboration" },
    { id: "editors", label: "Editors" },
  ],
  ai: [
    { id: "all", label: "All" },
    { id: "chat", label: "Chat" },
    { id: "inputs", label: "Inputs" },
    { id: "activity", label: "Activity" },
    { id: "citations", label: "Citations" },
    { id: "developer", label: "Developer" },
  ],
  fx: [
    { id: "all", label: "All" },
    { id: "backgrounds", label: "Backgrounds" },
    { id: "surfaces", label: "Surfaces" },
    { id: "media", label: "Media" },
    { id: "meters", label: "Meters" },
    { id: "privacy", label: "Privacy" },
  ],
  agents: [
    { id: "all", label: "All" },
    { id: "identity", label: "Identity" },
    { id: "workspace", label: "Workspace" },
    { id: "management", label: "Management" },
  ],
  motion: [
    { id: "all", label: "All" },
    { id: "text", label: "Text" },
    { id: "reveal", label: "Reveal" },
    { id: "interaction", label: "Interaction" },
    { id: "svg", label: "SVG" },
  ],
  flow: [
    { id: "all", label: "All" },
    { id: "canvas", label: "Canvas" },
    { id: "nodes", label: "Nodes" },
    { id: "edges", label: "Edges" },
  ],
  patterns: [
    { id: "all", label: "All" },
    { id: "cards", label: "Cards" },
    { id: "auth", label: "Auth" },
    { id: "navigation", label: "Navigation" },
    { id: "settings", label: "Settings" },
  ],
};

export function shelfCategories(shelfId: string): readonly ShelfCategory[] {
  return SHELF_CATEGORIES[shelfId] ?? [];
}

export function matchesShelfCategory(shelfId: string, categoryId: string, item: Entry): boolean {
  if (categoryId === "all") return true;
  if (shelfId === "blocks") return matchesBlockCategory(categoryId as BlockCategoryId, item);
  const sub = item.categories?.[1]?.toLowerCase();
  if (!sub) return false;
  if (sub === categoryId) return true;
  const group = SHELF_CATEGORIES[shelfId]?.find((c) => c.id === categoryId);
  return group?.slugs ? group.slugs.includes(sub) : false;
}

/** Every component, in the order the site shelves them (shelf, then name). */
export const COMPONENTS: readonly Entry[] = SHELVES.flatMap((s) => ENTRIES.filter((e) => isComponent(e) && s.has(e)));

export const shelfItems = (shelf: Shelf): readonly Entry[] => COMPONENTS.filter(shelf.has);

/** Where the files of an item land in a project, as an import path (`@ui/x.tsx` → `@/components/ui/x`). */
export function importPath(target: string | undefined): string | undefined {
  if (!target) return undefined;
  const path = target.replace(/\.(tsx?|css|json)$/, "");
  const roots: Record<string, string> = {
    "@ui": "@/components/ui",
    "@components": "@/components",
    "@lib": "@/lib",
    "@hooks": "@/hooks",
  };
  const root = Object.keys(roots).find((r) => path.startsWith(`${r}/`));
  return root ? roots[root] + path.slice(root.length) : undefined;
}

/** The items that list this one in their `registryDependencies`. */
export const usedBy = (name: string): readonly Entry[] =>
  ENTRIES.filter((e) => e.registryDependencies?.some((d) => d.replace(/^@bibz\//, "") === name));
