/**
 * Pure operations on the axes of a theme: what a lock keeps, what picking a style changes, a
 * behaviour, a render, an effect of light. Small on purpose: the home page needs it, not the Studio.
 */
import { NERVES, type NervesChoice, RENDERS } from "@/registry/core/lib/engine";
import { DEFAULT_THEME, resolveThemeRender, type Theme, type ThemeRender, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";

export const skinName = (id: string) => SKINS.find((s) => s.id === id)?.name ?? id;
export const nervesOf = (id: string) => NERVES.find((n) => n.id === id);
export const renderOf = (id: string) => RENDERS.find((r) => r.id === id);

/* ── locks ───────────────────────────────────────────────────────────────── */

/** From what a style is to what goes over it. The ids are in links and in storage: a name may change, they do not. */
export const PARTS = [
  { id: "shape", name: "Style" },
  { id: "motion", name: "Behaviour" },
  { id: "surface", name: "Render" },
  { id: "colour", name: "Colour" },
  { id: "type", name: "Type" },
] as const;
export type Part = (typeof PARTS)[number]["id"];

/** `next`, with the locked parts of `current` put back. */
export function keepLocked(current: Theme, next: Theme, locks: readonly Part[]): Theme {
  if (locks.length === 0) return next;
  const has = (p: Part) => locks.includes(p);
  const colour = has("colour") ? current.tweaks : next.tweaks;
  const shape = has("shape") ? current.tweaks : next.tweaks;
  return {
    ...next,
    ...(has("colour") && {
      mode: current.mode,
      palette: current.palette,
      hue: current.hue,
      chroma: current.chroma,
    }),
    ...(has("shape") && { skin: current.skin }),
    ...(has("type") && { fonts: current.fonts, icons: current.icons }),
    ...(has("motion") && { nerves: current.nerves, animation: current.animation, motion: current.motion }),
    ...(has("surface") && {
      material: current.material,
      atmosphere: current.atmosphere,
      render: current.render,
      effect: current.effect,
      texture: current.texture,
    }),
    tweaks: { radius: shape.radius, shadow: shape.shadow, colors: colour.colors, dark: colour.dark },
  };
}

/**
 * Another style, as it was designed: its colours, its faces, its behaviour and its render, minus
 * what is locked. The name and the mode stay the visitor's.
 */
export function pickStyle(theme: Theme, skin: SkinId, locks: readonly Part[] = []): Theme {
  const own: Theme = { ...withStyle(DEFAULT_THEME, skin), name: theme.name, mode: theme.mode, motion: theme.motion };
  return keepLocked(
    theme,
    own,
    locks.filter((part) => part !== "shape"),
  );
}

/* ── behaviour and render ────────────────────────────────────────────────── */

/** Effects that were renders before renders had an axis of their own: old themes and links still say so. */
export const isRenderEffect = (effect: Theme["effect"]): boolean =>
  effect === "dot" || effect === "dither" || effect === "none";

/** The render a theme asks for, whichever axis says it (an effect speaks for the render too); `auto` = the style's. */
export const renderChoice = (theme: Theme): ThemeRender =>
  theme.render === "auto" && theme.effect !== "auto" ? resolveThemeRender(theme) : theme.render;

/**
 * The theme drawn in `render`. A style that keeps its textures at zero would show nothing of it:
 * they come back up. An effect of light stays, with the style's render written out beside it.
 */
export function withRender(theme: Theme, render: ThemeRender): Theme {
  const effect = isRenderEffect(theme.effect) ? "auto" : theme.effect;
  return {
    ...theme,
    effect,
    render: render === "auto" && effect !== "auto" ? resolveThemeRender({ ...theme, effect: "auto", render }) : render,
    texture: render !== "auto" && render !== "plain" && theme.texture === 0 ? 1 : theme.texture,
  };
}

/** An effect of light, without losing the render the page is drawn in. */
export const withEffect = (theme: Theme, effect: Theme["effect"]): Theme => ({
  ...theme,
  effect,
  render: effect === "auto" ? theme.render : resolveThemeRender(theme),
});

export const withNerves = (theme: Theme, nerves: NervesChoice): Theme => ({ ...theme, nerves });
