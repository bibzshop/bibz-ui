/**
 * Shared metadata and export helpers for the Studio.
 */
import { FONTS, type FontChoice, type FontId } from "@/registry/core/lib/fonts";
import type { IconSet } from "@/registry/core/lib/icons";
import { EFFECT_STYLES, type EffectStyleOption, resolveThemeEffect, type Theme } from "@/registry/core/lib/theme";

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

/** Resolve the readable font name for a `FontChoice`. */
export function fontLabel(choice: FontChoice): string {
  if (choice === "style") return "Style default";
  return FONTS.find((f) => f.id === choice)?.name ?? choice;
}
