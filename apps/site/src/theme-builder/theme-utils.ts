/**
 * Shared metadata, randomizer, and export utilities for the Theme Studio.
 */
import { FONTS, type FontChoice, type FontId, fontsFor } from "@/registry/core/lib/fonts";
import type { IconSet, IconStroke } from "@/registry/core/lib/icons";
import {
  DEFAULT_THEME,
  EFFECT_STYLES,
  type EffectStyleOption,
  resolveThemeEffect,
  slug,
  type Theme,
  type ThemeEffect,
  withStyle,
} from "@/registry/core/lib/theme";
import { PALETTES, SKINS, type SkinId } from "@/registry/core/lib/theme-options";

export type WorkbenchTab = "presets" | "style" | "color" | "type" | "export";
export type PreviewScene = "dashboard" | "ai" | "components" | "surfaces";
export type PreviewViewport = "desktop" | "tablet" | "mobile";

export const ICON_SET_LABELS: Record<IconSet, string> = {
  lucide: "Lucide",
  tabler: "Tabler",
  phosphor: "Phosphor",
  hugeicons: "Hugeicons",
  remix: "Remix",
};

export const ICON_SETS: readonly IconSet[] = ["lucide", "tabler", "phosphor", "hugeicons", "remix"];

/**
 * Full list of global effect options shown in the Theme Studio:
 * every entry from `EFFECT_STYLES` plus `grainient` and `shimmer` from `COMPONENT_EFFECTS`.
 */
export const STUDIO_EFFECT_STYLES: readonly EffectStyleOption[] = [
  ...EFFECT_STYLES,
  {
    id: "grainient",
    name: "Grainient",
    description: "Organic domain-warped gradient mesh with subtle procedural film grain.",
  },
  {
    id: "shimmer",
    name: "Shimmer",
    description: "Soft specular light sweep across interactive borders and surfaces on hover.",
  },
];

/** Visual swatch pattern metadata for each global effect option. */
export const EFFECT_BADGE_LABEL: Record<ThemeEffect, string> = {
  auto: "Adaptive",
  none: "Pure",
  dither: "Bayer 8×8",
  dot: "Matrix",
  glass: "Frosted",
  afterglow: "Aura",
  grainient: "Mesh",
  shimmer: "Sweep",
};

/** Build a ready-to-paste `shadcn add` CLI command for the current theme. */
export function buildCliCommand(theme: Theme): string {
  const items: string[] = ["@bibz/theme", `@bibz/style-${theme.skin}`];
  if (theme.icons.set !== "lucide") {
    items.push(`@bibz/icons-${theme.icons.set}`);
  }
  const fontIds = [theme.fonts.body, theme.fonts.display, theme.fonts.code].filter((f): f is FontId => f !== "style");
  for (const id of new Set(fontIds)) {
    items.push(`@bibz/font-${id}`);
  }
  return `npx shadcn@latest add ${items.join(" ")} -y -o`;
}

/** Build a ready-to-paste `<html>` attribute snippet for SSR or static setups. */
export function buildHtmlSnippet(theme: Theme): string {
  const resolvedEffect = resolveThemeEffect(theme);
  const attrs: string[] = [`data-skin="${theme.skin}"`];
  if (theme.palette !== "default") attrs.push(`data-palette="${theme.palette}"`);
  if (resolvedEffect !== "none") attrs.push(`data-effect="${resolvedEffect}"`);
  if (theme.motion === "reduced") attrs.push(`data-motion="reduced"`);
  if (theme.mode === "dark") attrs.push(`class="dark"`);
  return `<html ${attrs.join(" ")}>`;
}

/** Trigger a client-side file download. */
export function downloadTextFile(filename: string, text: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Shallow-deep structural equality check for two `Theme` snapshots. */
export function themesEqual(a: Theme, b: Theme): boolean {
  return (
    a.name === b.name &&
    a.palette === b.palette &&
    a.hue === b.hue &&
    a.chroma === b.chroma &&
    a.skin === b.skin &&
    a.effect === b.effect &&
    a.texture === b.texture &&
    a.mode === b.mode &&
    a.motion === b.motion &&
    a.icons.set === b.icons.set &&
    a.icons.stroke === b.icons.stroke &&
    a.icons.duotone === b.icons.duotone &&
    a.fonts.body === b.fonts.body &&
    a.fonts.display === b.fonts.display &&
    a.fonts.code === b.fonts.code
  );
}

/** Resolve the readable font name for a `FontChoice`. */
export function fontLabel(choice: FontChoice): string {
  if (choice === "style") return "Style default";
  return FONTS.find((f) => f.id === choice)?.name ?? choice;
}

const pickRandom = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;

const RANDOM_ADJECTIVES = [
  "Solar",
  "Obsidian",
  "Velvet",
  "Kinetic",
  "Alpine",
  "Nordic",
  "Halcyon",
  "Quartz",
  "Atelier",
  "Meridian",
  "Signal",
  "Cobalt",
] as const;

/** Generate a cohesive, varied random theme across all five Bibz UI axes. */
export function createRandomTheme(current: Theme): Theme {
  const skinCandidates = SKINS.filter((s) => s.id !== current.skin);
  const skin = pickRandom(skinCandidates.length > 0 ? skinCandidates : SKINS).id as SkinId;
  const base = withStyle({ ...DEFAULT_THEME, mode: current.mode, motion: current.motion }, skin);

  const useCustom = Math.random() < 0.28;
  const namedPalettes = PALETTES.filter((p) => p.id !== "custom");
  const palette = useCustom ? "custom" : pickRandom(namedPalettes).id;
  const hue = Math.floor(Math.random() * 360);
  const chroma = Number((0.65 + Math.random() * 0.65).toFixed(2));

  const effectPool: readonly ThemeEffect[] = ["auto", "none", "dither", "dot", "glass", "afterglow", "grainient"];
  const effect = pickRandom(effectPool);

  const iconSet = pickRandom(ICON_SETS);
  const iconStroke: IconStroke = pickRandom(["light", "regular", "bold"]);
  const displayChoices: readonly FontChoice[] = ["style", "style", ...fontsFor("display").map((f) => f.id as FontId)];
  const bodyChoices: readonly FontChoice[] = [
    "style",
    "style",
    "inter",
    "geist",
    "dm-sans",
    "plus-jakarta-sans",
    "manrope",
  ];
  const codeChoices: readonly FontChoice[] = ["style", "jetbrains-mono", "geist-mono", "fira-code", "ibm-plex-mono"];

  const skinTitle = SKINS.find((s) => s.id === skin)?.name ?? skin;
  const name = `${pickRandom(RANDOM_ADJECTIVES)} ${skinTitle}`;

  return {
    ...base,
    name,
    palette,
    hue,
    chroma,
    effect,
    icons: {
      set: iconSet,
      stroke: iconStroke,
      duotone: iconSet === "phosphor" && Math.random() < 0.5,
    },
    fonts: {
      display: pickRandom(displayChoices),
      body: pickRandom(bodyChoices),
      code: pickRandom(codeChoices),
    },
  };
}

export { slug };
