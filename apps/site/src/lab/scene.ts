/** What the lab shows, and how a link says it. Everything a scene needs is in the address. */
import { isNerves, isRender } from "@/registry/core/lib/engine";
import { DEFAULT_THEME, EFFECT_STYLES, type Theme, type ThemeEffect, withStyle } from "@/registry/core/lib/theme";
import { PALETTES, type PaletteId, SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import type { EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";
import { COMPONENTS, type Entry, entry, PRIMITIVES, type PrimitivesId } from "../catalog";
import { decodeTheme, encodeTheme, same, withNerves, withRender } from "../studio/theme-ops";

export const LAB_ITEMS: readonly Entry[] = COMPONENTS.filter((e) => e.hasDemo);

export type LabView = "bench" | "states" | "audit";
export interface Scene {
  readonly item: string;
  readonly view: LabView;
  /** Width of the screen in pixels; 0 fills the canvas. */
  readonly w: number;
  /** 1 is life size; 0 fits the screen in the canvas. */
  readonly zoom: number;
  /** What stands beside: nothing, the same theme in the other mode, or another style. */
  readonly split: "" | "mode" | SkinId;
  readonly rtl: boolean;
  readonly backdrop: EffectSurfaceKind;
  /** Audit only: one shelf of the registry. */
  readonly shelf: string;
}

export const WIDTH = { min: 240, max: 2560 } as const;
export const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export const BACKDROPS: readonly { readonly value: EffectSurfaceKind; readonly label: string }[] = [
  { value: "none", label: "None" },
  { value: "dither", label: "Dither" },
  { value: "grainient", label: "Grainient" },
  { value: "afterglow", label: "Afterglow" },
  { value: "mesh-gradient", label: "Mesh gradient" },
  { value: "liquid-glass", label: "Liquid glass" },
  { value: "ascii", label: "ASCII" },
];

const FIRST = ["dashboard-analytics", "command-center", "button"].find((n) => entry(n)?.hasDemo) ?? "button";
export const isSkin = (id: string | null | undefined): id is SkinId => SKINS.some((s) => s.id === id);

const number = (raw: string | null, min: number, max: number) => {
  const n = Number(raw);
  return raw && Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : 0;
};

export function readScene(p: URLSearchParams): Scene {
  const view = p.get("view");
  const split = p.get("split");
  const item = p.get("item") ?? p.get("example");
  return {
    item: item && entry(item)?.hasDemo ? item : FIRST,
    view:
      p.has("shelf") || view === "audit" || view === "primitives"
        ? "audit"
        : p.get("show") === "states"
          ? "states"
          : "bench",
    w: Math.round(number(p.get("w"), WIDTH.min, WIDTH.max)),
    zoom: number(p.get("zoom"), 0.25, 3),
    split: split === "mode" || isSkin(split) ? split : "",
    rtl: p.get("dir") === "rtl",
    backdrop: BACKDROPS.find((b) => b.value === p.get("backdrop"))?.value ?? "none",
    shelf: p.get("shelf") ?? "",
  };
}

/** The primitive library a link asks for, if it asks for one. */
export const readLib = (p: URLSearchParams): PrimitivesId | undefined =>
  PRIMITIVES.find((x) => x.id === p.get("lib"))?.id;

/** The theme a link asks for: whole (`t`), or a style with an axis or two over the current one. */
export function readTheme(p: URLSearchParams, current: Theme): Theme {
  const whole = decodeTheme(p.get("t"));
  if (whole) return whole;
  const [skin, palette, mode, effect, nerves, render] = ["skin", "palette", "mode", "effect", "nerves", "render"].map(
    (k) => p.get(k),
  );
  let next = isSkin(skin) ? withStyle(DEFAULT_THEME, skin) : current;
  if (isSkin(skin)) next = { ...next, name: current.name, mode: current.mode };
  if (PALETTES.some((x) => x.id === palette)) next = { ...next, palette: palette as PaletteId };
  if (EFFECT_STYLES.some((x) => x.id === effect)) next = { ...next, effect: effect as ThemeEffect };
  if (isNerves(nerves)) next = withNerves(next, nerves);
  if (isRender(render)) next = withRender(next, render);
  if (mode === "light" || mode === "dark" || mode === "system") next = { ...next, mode };
  return next;
}

/** The faces the site opens with are the ones Flat is drawn in: saying so would only make a link longer. */
const OWN_FACES = { body: "geist", display: "geist", code: "geist-mono" };

/** `worn` is the theme with its mode settled: "system" would show something else to somebody else. */
export function writeScene(s: Scene, worn: Theme, lib: PrimitivesId): URLSearchParams {
  const theme = worn.skin === "flat" && same(worn.fonts, OWN_FACES) ? { ...worn, fonts: DEFAULT_THEME.fonts } : worn;
  const p = new URLSearchParams();
  if (s.view !== "audit") p.set("item", s.item);
  if (s.view === "states") p.set("show", "states");
  // `view` is the audit's: the site frame reads it to tell a page that scrolls from an app that does not.
  if (s.view === "audit") p.set("view", "audit");
  if (s.view === "audit" && s.shelf) p.set("shelf", s.shelf);
  const { nerves, render } = theme;
  const own = { ...withStyle(DEFAULT_THEME, theme.skin), palette: theme.palette, effect: theme.effect, nerves };
  const plain = render === "auto" ? own : withRender(own, render);
  if (same({ ...plain, name: "", mode: "light" }, { ...theme, name: "", mode: "light" })) {
    p.set("skin", theme.skin);
    p.set("palette", theme.palette);
    p.set("mode", theme.mode);
    if (theme.effect !== "auto") p.set("effect", theme.effect);
    if (nerves !== "auto") p.set("nerves", nerves);
    if (render !== "auto") p.set("render", render);
  } else p.set("t", encodeTheme(theme));
  if (s.w) p.set("w", String(s.w));
  if (s.zoom) p.set("zoom", String(s.zoom));
  if (s.split) p.set("split", s.split);
  if (s.rtl) p.set("dir", "rtl");
  if (s.backdrop !== "none") p.set("backdrop", s.backdrop);
  if (lib !== "radix") p.set("lib", lib);
  return p;
}

const other = (dark: boolean) => (dark ? "light" : "dark");
export const nameOf = (skin: SkinId) => SKINS.find((s) => s.id === skin)?.name ?? skin;

export interface Look {
  readonly key: string;
  readonly label: string;
  readonly theme: Theme;
}
/** The theme of each pane, with a mode of its own: an iframe has no say in it. */
export function looksOf(theme: Theme, split: Scene["split"], dark: boolean): readonly Look[] {
  const mode = dark ? "dark" : "light";
  const first: Look = { key: "a", label: `${nameOf(theme.skin)}, ${mode}`, theme: { ...theme, mode } };
  if (!split) return [first];
  const second =
    split === "mode"
      ? { ...theme, mode: other(dark) as Theme["mode"] }
      : { ...withStyle(DEFAULT_THEME, split), mode: mode as Theme["mode"] };
  return [first, { key: "b", label: `${nameOf(second.skin)}, ${second.mode}`, theme: second }];
}
