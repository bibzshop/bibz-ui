/**
 * Colour helpers shared by the engines.
 *
 * The hue a CSS engine paints with, as a value resolved where it is USED (the
 * engine's own element), so a preview tile's palette and an app's tinted
 * subtree both apply.
 *
 * Same precedence as `DitherCanvas`: an explicit hue (a persona's), else
 * `--app-h` — which every palette and every app-tinted subtree sets — else the
 * default accent's own hue, which is what the default palette's `--primary` is.
 */
export const DEFAULT_HUE = 58.318;

export function hueOf(hue: number | undefined): string {
  return hue !== undefined && Number.isFinite(hue) ? String(hue) : `var(--app-h, ${DEFAULT_HUE})`;
}

/**
 * One accent step: `rotate` turns the hue (a mesh's secondary pools fan around
 * the accent the way the palettes' chart ramps do), `alpha` fades it out.
 * Lightness/chroma match Myne's `.app-accent-*` classes.
 */
export function accentColor(hue: number | undefined, rotate = 0, alpha = 1): string {
  return `oklch(0.66 0.16 calc(${hueOf(hue)} + ${rotate}) / ${alpha})`;
}
