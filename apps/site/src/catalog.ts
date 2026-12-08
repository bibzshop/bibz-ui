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

export const installCommand = (name: string) => `npx shadcn@latest add @bibz/${name}`;

/** Items shown as components (the core libs and fonts live on their own pages). */
export const isComponent = (e: Entry) => !["core", "themes"].includes(e.family);
