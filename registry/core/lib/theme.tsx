"use client";
/**
 * The Bibz UI theme: independent axes that compose, plus the light/dark mode.
 *
 *   style       the design language (`data-skin`), with `tweaks` over it
 *               (radius, shadow, colours) and the effect level (`texture`)
 *   material    what surfaces are made of and how overlays materialise
 *   animation   how things move (a preset or an `AnimationSpec`)
 *   atmosphere  backdrop and textures, and which targets take them
 *   colours     palette (`data-palette`), or `custom` with a hue and a chroma
 *   icons       the icon set and its stroke (lib/icons)
 *   fonts       body, display and code faces (`--type-*`)
 *
 * Material, animation, atmosphere and tweaks are compiled by `lib/engine`
 * into custom properties and `data-*` attributes (`styles/engine.css`).
 *
 * A theme is plain data (`Theme`), kept in a JSON file or in localStorage.
 * `applyTheme` writes it onto an element (<html>, or a preview tile);
 * `ThemeProvider` keeps it in React state; `themeToCss` and
 * `themeToRegistryItem` export it. Adapted from Myne's `theme/appearance.ts`.
 */
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ANIMATIONS,
  type AnimationChoice,
  type Atmosphere,
  DEFAULT_ATMOSPHERE,
  ENGINE_ATTRS,
  type EngineRuntime,
  engineOutput,
  MATERIALS,
  type MaterialChoice,
  mountEngine,
  parseAnimation,
  parseAtmosphere,
  parseTweaks,
  REVEALS,
  resolveMaterial,
  resolveReveal,
  type Tweaks,
} from "./engine";
import { type FontChoice, fontFamily } from "./fonts";
import { type IconSet, type IconSetLoader, type IconStroke, registerIconSets, setIconAppearance } from "./icons";
import { PALETTES, type PaletteId, SKINS, type SkinId, type StyleDefaults } from "./theme-options";
import { COMPONENT_EFFECTS, type ComponentEffect } from "./utils";

export type ThemeMode = "light" | "dark" | "system";
export type ThemeEffect = "auto" | ComponentEffect;

export interface EffectStyleOption {
  readonly id: ThemeEffect;
  readonly name: string;
  readonly description: string;
}

/** The 5th theme axis: the effect & animation signature applied only where it belongs (media, reveals, charts, interaction edges). */
export const EFFECT_STYLES: readonly EffectStyleOption[] = [
  { id: "auto", name: "Auto (style)", description: "Follows the active design style's default effect language." },
  { id: "none", name: "Clean", description: "Pure design style with no effect overrides." },
  {
    id: "dither",
    name: "Dither",
    description: "Bayer 8×8 dithering on images, dither reveals and dither chart fills.",
  },
  { id: "dot", name: "Dot matrix", description: "Dot-matrix charts, gauges and mosaic dissolve image reveals." },
  { id: "glass", name: "Glass", description: "Reeded glass image reveals and frosted floating media HUDs." },
  {
    id: "afterglow",
    name: "Afterglow",
    description: "Subtle hairline hover/focus light trace and curtain scan reveals.",
  },
];

const SKIN_DEFAULT_EFFECT: Partial<Record<SkinId, ComponentEffect>> = {
  glass: "glass",
  apple: "glass",
  raycast: "glass",
  linear: "afterglow",
  myne: "dither",
  bitmap: "dither",
  nothing: "dot",
};

/** Resolves `theme.effect` (`"auto"` maps to the active skin's natural effect). */
export function resolveThemeEffect(theme: Pick<Theme, "skin" | "effect">): ComponentEffect {
  if (theme.effect && theme.effect !== "auto") return theme.effect;
  return SKIN_DEFAULT_EFFECT[theme.skin] ?? "none";
}

export interface Theme {
  /** Display name; also the file and registry name, slugified. */
  readonly name: string;
  readonly palette: PaletteId;
  /** `custom` palette only: OKLCH hue (0-360) and a chroma multiplier (0-1.6). */
  readonly hue: number;
  readonly chroma: number;
  readonly skin: SkinId;
  /** Effect style axis: transforms effect-aware components, media and reveals globally. */
  readonly effect: ThemeEffect;
  /** Effect loudness: 0 = off, 1 = as designed, up to 2.2. */
  readonly texture: number;
  readonly icons: { readonly set: IconSet; readonly stroke: IconStroke; readonly duotone: boolean };
  readonly fonts: { readonly body: FontChoice; readonly display: FontChoice; readonly code: FontChoice };
  readonly mode: ThemeMode;
  readonly motion: "full" | "reduced";
  /** How things move: `auto` (the style's own motion), a preset id, or an `AnimationSpec`. */
  readonly animation: AnimationChoice;
  /** What surfaces are made of (`auto` = the style as designed) and how overlays appear. */
  readonly material: MaterialChoice;
  readonly atmosphere: Atmosphere;
  /** Radius, shadow and colours laid over the style. */
  readonly tweaks: Tweaks;
}

export const TEXTURE_RANGE = { min: 0, max: 2.2, step: 0.05 } as const;
export const CHROMA_RANGE = { min: 0, max: 1.6, step: 0.05 } as const;

export const DEFAULT_THEME: Theme = {
  name: "Bibz",
  palette: "default",
  hue: 58,
  chroma: 1,
  skin: "flat",
  effect: "auto",
  texture: 1,
  icons: { set: "lucide", stroke: "regular", duotone: false },
  fonts: { body: "style", display: "style", code: "style" },
  mode: "system",
  motion: "full",
  animation: "auto",
  material: { id: "auto", params: {}, reveal: "auto" },
  atmosphere: DEFAULT_ATMOSPHERE,
  tweaks: {},
};

function parseAnimationChoice(x: unknown): AnimationChoice {
  if (x === "auto" || x == null) return "auto";
  if (typeof x === "string") return ANIMATIONS.some((a) => a.id === x) ? (x as AnimationChoice) : "auto";
  return typeof x === "object" ? parseAnimation(x) : "auto";
}

function parseMaterialChoice(x: unknown): MaterialChoice {
  const v = (typeof x === "string" ? { id: x } : typeof x === "object" && x !== null ? x : {}) as Record<
    string,
    unknown
  >;
  const id = MATERIALS.some((m) => m.id === v.id) ? (v.id as MaterialChoice["id"]) : "auto";
  const params: Record<string, number | string> = {};
  if (typeof v.params === "object" && v.params !== null)
    for (const [k, p] of Object.entries(v.params)) if (typeof p === "number" || typeof p === "string") params[k] = p;
  const reveal = REVEALS.some((r) => r.id === v.reveal) ? (v.reveal as MaterialChoice["reveal"]) : "auto";
  return { id, params, reveal };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Tolerant read: every field falls back on its own. */
export function parseTheme(value: unknown): Theme {
  const v = (typeof value === "object" && value !== null ? value : {}) as Partial<Record<keyof Theme, unknown>>;
  const pick = <T,>(x: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(x as T) ? (x as T) : fallback;
  const num = (x: unknown, fallback: number) => (typeof x === "number" && Number.isFinite(x) ? x : fallback);
  const icons = (v.icons ?? {}) as Partial<Theme["icons"]>;
  const fonts = (v.fonts ?? {}) as Partial<Theme["fonts"]>;
  const d = DEFAULT_THEME;
  return {
    name: typeof v.name === "string" && v.name.trim() ? v.name.trim() : d.name,
    palette: pick(
      v.palette,
      PALETTES.map((p) => p.id),
      d.palette,
    ),
    hue: ((num(v.hue, d.hue) % 360) + 360) % 360,
    chroma: clamp(num(v.chroma, d.chroma), CHROMA_RANGE.min, CHROMA_RANGE.max),
    skin: pick(
      v.skin,
      SKINS.map((s) => s.id),
      d.skin,
    ),
    effect: pick(v.effect, ["auto", ...COMPONENT_EFFECTS] as ThemeEffect[], d.effect),
    texture: clamp(num(v.texture, d.texture), TEXTURE_RANGE.min, TEXTURE_RANGE.max),
    icons: {
      set: pick(icons.set, ["lucide", "tabler", "phosphor", "hugeicons", "remix"] as IconSet[], d.icons.set),
      stroke: pick(icons.stroke, ["light", "regular", "bold"] as IconStroke[], d.icons.stroke),
      duotone: icons.duotone === true,
    },
    fonts: {
      body: typeof fonts.body === "string" ? (fonts.body as FontChoice) : d.fonts.body,
      display: typeof fonts.display === "string" ? (fonts.display as FontChoice) : d.fonts.display,
      code: typeof fonts.code === "string" ? (fonts.code as FontChoice) : d.fonts.code,
    },
    mode: pick(v.mode, ["light", "dark", "system"] as ThemeMode[], d.mode),
    motion: pick(v.motion, ["full", "reduced"] as const, d.motion),
    animation: parseAnimationChoice(v.animation),
    material: parseMaterialChoice(v.material),
    atmosphere: parseAtmosphere(v.atmosphere),
    tweaks: parseTweaks(v.tweaks),
  };
}

function systemDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches === true;
}

/** The CSS custom properties a theme sets inline. */
export function themeVars(theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {
    "--custom-h": String(theme.hue),
    "--custom-c": String(theme.chroma),
    "--texture-gain": String(theme.texture),
    "--dither-gain": String(theme.texture),
  };
  const body = fontFamily(theme.fonts.body);
  const display = fontFamily(theme.fonts.display);
  const code = fontFamily(theme.fonts.code);
  if (body) vars["--type-body"] = body;
  if (display) vars["--type-display"] = display;
  if (code) vars["--type-code"] = code;
  return vars;
}

const FONT_VARS = ["--type-body", "--type-display", "--type-code"];

/** The engine's vars last written on each element, so a re-apply removes the stale ones. */
const engineVarsOf = new WeakMap<HTMLElement, readonly string[]>();

const isDark = (theme: Theme) => theme.mode === "dark" || (theme.mode === "system" && systemDark());

/** The engine's half of a theme (material, animation, atmosphere, tweaks). */
export const themeEngine = (theme: Theme, dark = isDark(theme)) => engineOutput(theme, dark);

/**
 * Write a theme onto an element. On <html> it also switches the icon set and
 * the mode; on a nested element (a preview tile) it scopes skin, palette,
 * fonts and mode to that subtree (`dark` class included).
 */
export function applyTheme(element: HTMLElement, theme: Theme): void {
  const isRoot = element === element.ownerDocument.documentElement;
  const dark = isDark(theme);
  const effect = resolveThemeEffect(theme);
  const engine = themeEngine(theme, dark);
  const vars = themeVars(theme);
  // Only what changed is written: every write to <html> restyles the page.
  const attr = (name: string, value: string | null) => {
    if (element.getAttribute(name) === value) return;
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  };
  attr("data-skin", theme.skin);
  attr("data-effect", effect === "none" ? null : effect);
  attr("data-palette", theme.palette === "default" ? null : theme.palette);
  attr("data-motion", theme.motion === "reduced" ? "reduced" : null);
  for (const name of ENGINE_ATTRS) attr(name, engine.attrs[name] ?? null);
  const next = { ...vars, ...engine.vars };
  for (const prop of [...FONT_VARS, ...(engineVarsOf.get(element) ?? [])])
    if (!(prop in next)) element.style.removeProperty(prop);
  for (const [prop, value] of Object.entries(next))
    if (element.style.getPropertyValue(prop) !== value) element.style.setProperty(prop, value);
  engineVarsOf.set(element, Object.keys(engine.vars));
  element.classList.toggle("dark", dark);
  // A light tile inside a dark page: no dark rule may reach into it (see bibz.css).
  element.toggleAttribute("data-light", !dark && !isRoot);
  element.style.colorScheme = dark ? "dark" : "light";
  if (isRoot) void setIconAppearance(theme.icons.set, theme.icons.stroke, theme.icons.duotone);
}

/**
 * The theme with another style, taking that style's proposals for the other
 * axes (palette, icons, fonts, texture) — what "pick the Notion style" means.
 * `keep` lists the axes the user has set on purpose and wants to keep.
 */
export function withStyle(
  theme: Theme,
  skin: SkinId,
  keep: readonly ("palette" | "icons" | "fonts" | "texture" | "effect")[] = [],
): Theme {
  const d: StyleDefaults = SKINS.find((s) => s.id === skin)?.defaults ?? {};
  return parseTheme({
    ...theme,
    skin,
    effect: keep.includes("effect") ? theme.effect : "auto",
    palette: keep.includes("palette") ? theme.palette : (d.palette ?? "default"),
    icons: keep.includes("icons") ? theme.icons : { ...DEFAULT_THEME.icons, ...d.icons },
    fonts: keep.includes("fonts") ? theme.fonts : { ...DEFAULT_THEME.fonts, ...d.fonts },
    texture: keep.includes("texture") ? theme.texture : (d.texture ?? 1),
  });
}

export const slug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "theme";

/** A stylesheet that reproduces the theme without any JavaScript. */
export function themeToCss(theme: Theme): string {
  const block = (vars: Record<string, string>) =>
    Object.entries(vars)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join("\n");
  const light = themeEngine(theme, false);
  const dark = themeEngine(theme, true);
  const darkOnly = Object.fromEntries(Object.entries(dark.vars).filter(([k, v]) => light.vars[k] !== v));
  const attrs = Object.entries(light.attrs)
    .filter(([, v]) => v != null)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join("");
  // The engine's roles must outrank a style's `[data-skin="x"][data-skin]` and its dark block.
  return `/* Bibz UI theme "${theme.name}". Needs bibz.css; set the attributes on <html>:
   <html data-skin="${theme.skin}"${theme.palette === "default" ? "" : ` data-palette="${theme.palette}"`}${attrs}${theme.mode === "dark" ? ' class="dark"' : ""}>
   Icons: ${theme.icons.set} (${theme.icons.stroke}${theme.icons.duotone ? ", duotone" : ""}).
   Overlay reveals and the liquid refraction need the runtime: mountEngine() from lib/engine. */
:root {
${block(themeVars(theme))}
}
${
  Object.keys(light.vars).length
    ? `:root:root:root:root {
${block(light.vars)}
}
`
    : ""
}${
  Object.keys(darkOnly).length
    ? `:root:root:root:root.dark {
${block(darkOnly)}
}
`
    : ""
}`;
}

/**
 * The theme as a shadcn registry item (`registry:base` style preset): it pulls
 * the style, the palette, the fonts and the icon set it is made of.
 */
export function themeToRegistryItem(theme: Theme) {
  const fonts = [theme.fonts.body, theme.fonts.display, theme.fonts.code].filter((f) => f !== "style");
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: `preset-${slug(theme.name)}`,
    type: "registry:item",
    title: theme.name,
    description: `Bibz UI theme: ${theme.skin} style, ${theme.palette} palette, ${theme.icons.set} icons.`,
    registryDependencies: [
      "@bibz/theme",
      `@bibz/style-${theme.skin}`,
      ...(theme.icons.set === "lucide" ? [] : [`@bibz/icons-${theme.icons.set}`]),
      ...[...new Set(fonts)].map((f) => `@bibz/font-${f}`),
    ],
    meta: { bibzTheme: theme },
    cssVars: {
      theme: themeVars(theme),
      light: themeEngine(theme, false).vars,
      dark: themeEngine(theme, true).vars,
    },
  };
}

// ── React ────────────────────────────────────────────────────────────────

interface ThemeContextValue {
  readonly theme: Theme;
  readonly setTheme: (next: Theme | ((current: Theme) => Theme)) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "bibz-theme";

export interface ThemeProviderProps {
  readonly children: ReactNode;
  /** Starting theme when nothing is stored. */
  readonly defaultTheme?: Partial<Theme>;
  /** Non-Lucide icon sets, e.g. `allIconSets` from lib/icons/icon-sets. */
  readonly iconSets?: Partial<Record<Exclude<IconSet, "lucide">, IconSetLoader>>;
  /** localStorage key; `null` to keep the theme in memory only. */
  readonly storageKey?: string | null;
}

export function ThemeProvider({ children, defaultTheme, iconSets, storageKey = STORAGE_KEY }: ThemeProviderProps) {
  if (iconSets) registerIconSets(iconSets);
  const [theme, setThemeState] = useState<Theme>(() => {
    const base = parseTheme({ ...DEFAULT_THEME, ...defaultTheme });
    if (!storageKey || typeof localStorage === "undefined") return base;
    try {
      const stored = localStorage.getItem(storageKey);
      return stored ? parseTheme({ ...base, ...JSON.parse(stored) }) : base;
    } catch {
      return base;
    }
  });

  const [runtime, setRuntime] = useState<EngineRuntime | null>(null);
  useEffect(() => {
    const engine = mountEngine(document);
    setRuntime(engine);
    return () => engine.destroy();
  }, []);
  useEffect(() => {
    applyTheme(document.documentElement, theme);
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(theme));
    if (theme.mode !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme(document.documentElement, theme);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme, storageKey]);

  // After `applyTheme`: the runtime reads what it wrote on <html>.
  useEffect(() => {
    runtime?.update(
      { id: resolveMaterial(theme.material), params: theme.material.params },
      resolveReveal(theme.material),
    );
  }, [runtime, theme]);

  // Stable across renders, so an effect may depend on it without looping.
  const setTheme = useCallback<ThemeContextValue["setTheme"]>(
    (next) => setThemeState((current) => parseTheme(typeof next === "function" ? next(current) : next)),
    [],
  );
  const value = useMemo<ThemeContextValue>(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside <ThemeProvider>");
  return value;
}
