/**
 * Procedural textures as CSS images (SVG data URLs): film grain, paper fibre
 * and an ordered dither. Shared by materials and atmosphere shaders.
 */

const svg = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`,
  )}")`;

/** Grey turbulence. `alpha` 0-1; `frequency` high = fine grain, low = paper fibre. */
export function noiseImage(frequency: number, octaves: number, alpha: number, size = 220): string {
  const a = Math.max(0, Math.min(1, alpha)).toFixed(3);
  return svg(
    `<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='${octaves}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 ${a} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/>`,
    size,
    size,
  );
}

/** A 2×2 checker of `cell` px squares in `color` (a CSS colour without var()). */
export function ditherImage(cell: number, color: string): string {
  const c = Math.max(1, Math.round(cell));
  return svg(
    `<g fill='${color}' shape-rendering='crispEdges'><rect width='${c}' height='${c}'/><rect x='${c}' y='${c}' width='${c}' height='${c}'/></g>`,
    c * 2,
    c * 2,
  );
}

/** Halftone dots on a `step` px grid. */
export function halftoneImage(step: number, color: string): string {
  return svg(`<circle cx='${step / 2}' cy='${step / 2}' r='${step * 0.18}' fill='${color}'/>`, step, step);
}
