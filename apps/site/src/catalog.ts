/**
 * Everything the site shows comes from the registry itself: the family
 * `registry.json` files (names, descriptions, files, dependencies), the demo
 * file of each item, and the item's source files. Nothing is written twice.
 */
import type { ComponentType } from "react";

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
}

/** Display order and blurbs of the families. */
export const FAMILIES: readonly { id: string; name: string; blurb: string }[] = [
  { id: "base", name: "Primitives", blurb: "Buttons, cards, menus, fields: the bricks everything else is built from." },
  {
    id: "patterns",
    name: "Patterns",
    blurb: "Specialised components composed from primitives: poster card, agent card…",
  },
  { id: "data", name: "Data", blurb: "Tables, grids, kanban, calendar, dashboard, charts, editor." },
  { id: "gantt", name: "Gantt", blurb: "Timelines and schedules." },
  { id: "ai", name: "AI", blurb: "Conversation, message, prompt, tool, reasoning, plan." },
  { id: "motion", name: "Motion", blurb: "Animated text, reveals, counters and scenes, on Anime.js." },
  { id: "fx", name: "Effects", blurb: "Dither, dot matrix, ascii, gradient mesh, liquid glass." },
  { id: "blocks", name: "Templates", blurb: "Ready-made variants: a kanban of issues, a users table, a roadmap…" },
  { id: "core", name: "Core", blurb: "The theme engine, the icon module, the motion preset." },
  { id: "themes", name: "Themes", blurb: "Fonts and ready-made theme presets." },
];

const registries = import.meta.glob<{ items: RegistryItem[] }>("../../../registry/*/registry.json", {
  eager: true,
  import: "default",
});
const demos = import.meta.glob<DemoModule>("../../../registry/*/demos/*.tsx");
const sources = import.meta.glob<string>("../../../registry/**/*.{ts,tsx,css,json}", {
  query: "?raw",
  import: "default",
});

const familyOf = (path: string) => path.split("/").at(-2) ?? "";
const demoKey = (family: string, name: string) => `../../../registry/${family}/demos/${name}.tsx`;

export const ENTRIES: readonly Entry[] = Object.entries(registries)
  .flatMap(([path, reg]) =>
    reg.items.map((item) => {
      const family = familyOf(path);
      return { ...item, family, hasDemo: demoKey(family, item.name) in demos };
    }),
  )
  .sort((a, b) => a.name.localeCompare(b.name));

export function entry(name: string): Entry | undefined {
  return ENTRIES.find((e) => e.name === name);
}

export function entriesOf(family: string): readonly Entry[] {
  return ENTRIES.filter((e) => e.family === family);
}

export function loadDemo(e: Entry): Promise<DemoModule> | undefined {
  return demos[demoKey(e.family, e.name)]?.();
}

export function loadSource(e: Entry, file: RegistryFile): Promise<string> | undefined {
  return sources[`../../../registry/${e.family}/${file.path}`]?.();
}

export function loadDemoSource(e: Entry): Promise<string> | undefined {
  return sources[demoKey(e.family, e.name)]?.();
}

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

const RUNNERS: Record<PackageManager, string> = {
  pnpm: "pnpm dlx shadcn@latest",
  npm: "npx shadcn@latest",
  yarn: "yarn dlx shadcn@latest",
  bun: "bunx --bun shadcn@latest",
};

export const installCommand = (name: string, pm: PackageManager = "npm") => `${RUNNERS[pm]} add @bibz/${name}`;

/** Items shown as components (the core libs, fonts and helper libs live elsewhere). */
export const isComponent = (e: Entry) =>
  !["core", "themes"].includes(e.family) && !["registry:lib", "registry:hook"].includes(e.type);

/**
 * How the site shelves the components: primitives by usage (the second entry
 * of a base item's `categories`), then one shelf per family.
 */
export interface Shelf {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  /** The heading the shelf sits under. */
  readonly section: "Primitives" | "Composed" | "Specialised";
  readonly has: (e: Entry) => boolean;
}

const usage = (id: string, name: string, blurb: string): Shelf => ({
  id,
  name,
  blurb,
  section: "Primitives",
  has: (e) => e.family === "base" && e.categories?.[1] === id,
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
  family(["patterns"], "Patterns", "Specialised components composed from primitives.", "Composed"),
  family(["blocks"], "Templates", "Ready-made variants with realistic data.", "Composed"),
  family(["data", "gantt"], "Data", "Tables, kanban, calendar, Gantt, dashboard, charts, editor.", "Specialised"),
  family(["ai"], "AI", "Conversation, message, prompt, tool, reasoning, plan.", "Specialised"),
  family(["motion"], "Motion", "Animated text, reveals, counters and scenes.", "Specialised"),
  family(["fx"], "Effects", "Dither, dot matrix, ascii, gradient mesh, liquid glass.", "Specialised"),
];

export const shelfOf = (e: Entry): Shelf | undefined => SHELVES.find((s) => s.has(e));

export const SECTIONS: readonly Shelf["section"][] = ["Primitives", "Composed", "Specialised"];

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
