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

const registries = import.meta.glob<{ items: RegistryItem[] }>("../../../registry/*/registry.json", {
  eager: true,
  import: "default",
});
const familyOf = (path: string) => path.split("/").at(-2) ?? "";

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

/** Families and types that are not components: the core libs, fonts and helper libs live elsewhere. */
const SHARED = ["core", "themes"];
const HELPERS = ["registry:lib", "registry:hook"];

export const ENTRIES: readonly Entry[] = Object.entries(registries)
  .flatMap(([path, reg]) =>
    reg.items.map((item) => {
      const family = familyOf(path);
      return {
        ...item,
        family,
        // `pnpm registry:check` holds the rule: every item a visitor can open has a demo.
        hasDemo: item.meta?.internal !== true && !SHARED.includes(family) && !HELPERS.includes(item.type),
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

/** The demos and the sources are a list of a thousand files: it comes with the first one asked for. */
const files = () => import("./catalog-files");

export function loadDemo(e: Entry, lib: PrimitivesId = DEFAULT_PRIMITIVES): Promise<DemoModule> | undefined {
  return e.hasDemo ? files().then((f) => f.demo(e.family, e.name, lib)) : undefined;
}

/** A file's source on a library: its twin (`x.base-ui.tsx`) when it has one. */
export function loadSource(
  e: Entry,
  file: RegistryFile,
  lib: PrimitivesId = DEFAULT_PRIMITIVES,
): Promise<string | undefined> {
  return files().then((f) => f.source(`${e.family}/${file.path}`, lib));
}

export function loadDemoSource(e: Entry): Promise<string | undefined> | undefined {
  return e.hasDemo ? files().then((f) => f.source(`${e.family}/demos/${e.name}.tsx`)) : undefined;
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
export const isComponent = (e: Entry) => !e.internal && !SHARED.includes(e.family) && !HELPERS.includes(e.type);

/**
 * How the site shelves the components: by what you are looking for ("a list", "a chart", "a
 * chat"), not by the family they are built in. An item is on one shelf: the one that names it in
 * `PLACED`, else the one of its family or its category (`FALLBACK`), so a new item always lands.
 */
export type Section = "Primitives" | "AI & agents" | "Editors & canvases" | "Motion & effects" | "Templates";
export interface Shelf {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  /** The heading the shelf sits under. */
  readonly section: Section;
  readonly has: (e: Entry) => boolean;
}

const PLACED: Readonly<Record<string, string>> = {
  actions: "dial toolbar",
  forms: "autocomplete tags-input",
  dates:
    "calendar mini-calendar date-picker date-time-picker time-field duration-field recurrence-picker weekday-picker relative-time big-calendar",
  overlays: "branched-menu menubar command",
  navigation: "settings user-menu workspace-switcher auth-shell show-more collapsible accordion",
  lists:
    "table data-table data-cells virtual-list filter-bar data-view tree item activity-feed description-list notification-center comment-thread",
  boards: "kanban sortable gantt dashboard",
  charts:
    "chart micro-chart sankey-chart activity-heatmap status-bars ratio-balancer stat-card meter dot-meter dither-gauge dot-matrix number-roll number-ticker context-gauge",
  display: "poster-card qr-code",
  feedback: "dither-empty-state status-indicator",
  media:
    "image-compare image-viewer lightbox carousel media-player aspect-ratio media-grid accordion-gallery flex-carousel constellation-grid dither-image dither-logo image-reveal refine-frame sand-away",
  code: "code-block diff-viewer log-view log-stream file-tree json-inspector",
  editor: "markdown-editor",
};
const PLACE = new Map(Object.entries(PLACED).flatMap(([id, names]) => names.split(" ").map((n) => [n, id] as const)));

/** `family/category/sub-category`, then `family/category`, then `family`. */
const FALLBACK: Readonly<Record<string, string>> = {
  "base/actions": "actions",
  "base/forms": "forms",
  "base/forms/selection": "choices",
  "base/forms/media": "choices",
  "base/forms/date-time": "dates",
  "base/overlays": "overlays",
  "base/navigation": "navigation",
  "base/layout": "navigation",
  "base/display": "display",
  "base/feedback": "feedback",
  data: "lists",
  "data/charts": "charts",
  "data/boards": "boards",
  "data/calendars": "dates",
  "data/grids": "media",
  gantt: "boards",
  patterns: "navigation",
  "patterns/cards": "display",
  ai: "chat",
  "ai/activity": "work",
  "ai/developer": "code",
  agents: "agents",
  editor: "editor",
  flow: "flow",
  graph: "graph",
  whiteboard: "whiteboard",
  three: "three",
  motion: "entrances",
  "motion/text": "text",
  "motion/interaction": "pointer",
  "motion/svg": "drawings",
  fx: "backgrounds",
  "fx/meters": "charts",
  "fx/media": "media",
  blocks: "blocks",
};
const shelfId = (e: Entry): string => {
  const [, kind, sub] = e.categories ?? [];
  return (
    PLACE.get(e.name) ??
    FALLBACK[`${e.family}/${kind}/${sub}`] ??
    FALLBACK[`${e.family}/${kind}`] ??
    FALLBACK[e.family] ??
    "display"
  );
};

const shelf = (section: Section, id: string, name: string, blurb: string): Shelf => ({
  id,
  name,
  blurb,
  section,
  has: (e) => shelfId(e) === id,
});

export const SHELVES: readonly Shelf[] = [
  shelf("Primitives", "actions", "Buttons & actions", "What the user presses."),
  shelf("Primitives", "forms", "Text & numbers", "Fields to type in, and the form around them."),
  shelf("Primitives", "choices", "Choices & pickers", "One option or several: from a checkbox to a colour."),
  shelf("Primitives", "dates", "Dates & calendars", "A day, a time, a repetition, a whole month."),
  shelf("Primitives", "overlays", "Menus & dialogs", "What opens over the page."),
  shelf("Primitives", "navigation", "Navigation & layout", "Moving around, and holding the page together."),
  shelf("Primitives", "lists", "Lists & tables", "Rows, from ten to a hundred thousand."),
  shelf("Primitives", "boards", "Boards & planning", "Cards to move, tasks to schedule, tiles to arrange."),
  shelf("Primitives", "charts", "Charts & figures", "Trends, gauges and numbers that count."),
  shelf("Primitives", "display", "Cards & details", "What shows one thing well."),
  shelf("Primitives", "feedback", "Status & feedback", "Working, done, empty, failed."),
  shelf("Primitives", "media", "Images & media", "Galleries, viewers, players and image effects."),
  shelf("AI & agents", "chat", "Chat", "A conversation: messages, composer, sources."),
  shelf("AI & agents", "work", "Agent at work", "What the agent is doing: steps, tools, plans, approvals."),
  shelf("AI & agents", "agents", "Agents & personas", "Who the agent is, and the team around it."),
  shelf("AI & agents", "code", "Code & logs", "Code, diffs, files and output that streams."),
  shelf("Editors & canvases", "editor", "Text editor", "Rich text on TipTap, and its menus."),
  shelf("Editors & canvases", "flow", "Diagrams", "Nodes and edges on React Flow."),
  shelf("Editors & canvases", "graph", "Networks", "Large graphs on Sigma.js."),
  shelf("Editors & canvases", "whiteboard", "Whiteboard", "A hand-drawn canvas on Excalidraw."),
  shelf("Editors & canvases", "three", "3D", "Printed parts on react-three-fiber."),
  shelf("Motion & effects", "text", "Moving text", "Text that reveals, types itself or shimmers."),
  shelf("Motion & effects", "entrances", "Entrances & scroll", "Reveals, staggers, timelines, marquees."),
  shelf("Motion & effects", "pointer", "Pointer", "Surfaces that answer the pointer."),
  shelf("Motion & effects", "drawings", "Drawn icons", "Strokes that draw themselves, shapes that morph."),
  shelf("Motion & effects", "backgrounds", "Backgrounds & surfaces", "Dither, gradients, ascii, liquid glass."),
  shelf("Templates", "blocks", "Blocks", "Whole screens, ready to fill."),
];

/** The headings of the shelves, as a visitor reads them. */
export const SECTIONS: readonly { readonly id: Section; readonly label: string }[] = [
  { id: "Primitives", label: "Interface" },
  { id: "AI & agents", label: "AI & agents" },
  { id: "Editors & canvases", label: "Editors & canvases" },
  { id: "Motion & effects", label: "Motion & effects" },
];

export const shelfOf = (e: Entry): Shelf | undefined => SHELVES.find((s) => s.has(e));

/** Every component, in the order the site shelves them (shelf, then name); the blocks come last. */
export const COMPONENTS: readonly Entry[] = SHELVES.flatMap((s) => ENTRIES.filter((e) => isComponent(e) && s.has(e)));

const byShelf = new Map(SHELVES.map((s) => [s.id, COMPONENTS.filter(s.has)]));
export const shelfItems = (s: Shelf): readonly Entry[] => byShelf.get(s.id) ?? [];

/** The kinds of blocks, by the second entry of their `categories` or, first, by name. */
export const BLOCK_KINDS: readonly { readonly id: string; readonly label: string }[] = [
  { id: "app", label: "Apps & dashboards" },
  { id: "marketing", label: "Marketing" },
  { id: "auth", label: "Sign in & onboarding" },
  { id: "tables", label: "Tables" },
  { id: "planning", label: "Boards & planning" },
  { id: "admin", label: "Admin" },
  { id: "content", label: "Writing & feedback" },
  { id: "diagrams", label: "Diagrams" },
  { id: "canvas", label: "Whiteboards" },
];
export function blockKind(e: Entry): string {
  const [, kind = "", sub = ""] = e.categories ?? [];
  if (kind === "auth" || sub === "onboarding") return "auth";
  if (sub === "marketing" || sub === "landing" || /^(landing|pricing)/.test(e.name)) return "marketing";
  if (kind === "shells" || kind === "ai" || sub === "mail" || sub === "files") return "app";
  if (sub === "data-table" || sub === "import") return "tables";
  if (["kanban", "gantt", "calendar", "multi-view"].includes(sub)) return "planning";
  if (sub === "flow" || sub === "graph") return "diagrams";
  if (sub === "whiteboard") return "canvas";
  if (kind === "ops" || sub === "billing") return "admin";
  return "content";
}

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
