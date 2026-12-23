/**
 * effect-fill — which marks a data fill is drawn with, for the whole data family.
 *
 * `useFillMode(mode, effect)` answers in this order: the component's own `mode`,
 * an effect that IS a render (`dot`, `dither`), else the page's render
 * (`data-render`). `"default"` is flat colour.
 *
 * HTML surfaces (a bar, a cell, a swatch) are then masked: the element keeps its
 * own background colour and `fillMask()` cuts it into marks over a faint tint, on
 * the same lattice as the charts. SVG uses `RenderPattern` instead. One or the
 * other, never both on the same element.
 *
 *   const mode = useFillMode(modeProp, effect);
 *   <div className="bg-chart-1" style={{ mask: fillMask(mode, { cap: "right" }) }} />
 */
import { type RenderId, renderCell, texture, textureUrl } from "@/registry/core/lib/engine/render";
import { useRender, useThemeRole } from "@/registry/core/lib/live-theme";
import { type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";

/** What a caller may ask for: a render of the page's list, `"default"` = plain. */
export type FillMode = "default" | RenderId;
/** What is drawn once resolved. */
export type FillMark = "default" | Exclude<RenderId, "plain">;

/** An explicit mode wins, then an effect that is a render, then the page. */
export function useFillMode(explicit?: FillMode, effect?: EffectProp): FillMark {
  const active = useActiveEffect(effect);
  const page = useRender();
  const mode = explicit ?? (active === "dot" || active === "dither" ? active : page);
  return mode === "plain" ? "default" : mode;
}

/** The share of ink left to a texture: light marks on a dark ground look larger, so dark takes a third less. */
export function useFillInk(): number {
  return Number.parseFloat(useThemeRole("--render-ink", "1")) || 1;
}

/** Fewer than three cells across is a scrap of texture, not a texture: draw it plain. */
export const hasRoom = (mode: FillMark, px: number): boolean =>
  // A pixel tone is ordered over four cells: on fewer it is a scatter, not a tone.
  mode !== "default" && Math.round(px / renderCell(mode)) >= (mode === "pixel" ? 4 : 3);

/** A flat hatch covers more than its number says (its strokes lie at 45°): ask for less. */
export const flatDensity = (mode: FillMark, density: number): number =>
  mode === "lines" ? density * Math.SQRT1_2 : density;

/** Densities of `count` series drawn side by side: far enough apart to tell them without colour. */
export function seriesDensity(index: number, count: number): number {
  if (count <= 1) return 0.62;
  const step = Math.min(0.2, 0.5 / (count - 1));
  return 0.74 - step * (index % count);
}

export interface FillMaskOptions {
  /** 0-1 coverage. Default 0.62. */
  readonly density?: number;
  /** The solid end that says where the value stops. */
  readonly cap?: "top" | "right" | "none";
  /** The faint solid ground under the marks, 0-1. Default 0.22. */
  readonly tint?: number;
  /** From `useFillInk()`. */
  readonly ink?: number;
  /** The thin side of the fill, px. Under three cells it becomes one row of whole marks. */
  readonly across?: number;
  /** A square cell: its tone is one figure drawn to its size, not a crop of the page's lattice. */
  readonly cell?: boolean;
}

/** Whole marks along a thin bar, in as many rows as it holds: an LED strip. */
function strip(mode: Exclude<FillMark, "default">, across: number): string {
  if (mode === "lines") return "linear-gradient(90deg, #000 2px, transparent 0) left / 4px 100%";
  const rows = Math.max(1, Math.floor(across / renderCell(mode)));
  const pitch = across / rows;
  const r = (pitch - 1) / 2;
  const d =
    mode === "dot" || mode === "halftone"
      ? `M0.5 ${pitch / 2}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
      : `M0 ${rows > 1 ? 0.5 : 0}h${pitch - 1}v${rows > 1 ? pitch - 1 : pitch}h${1 - pitch}z`;
  return `${textureUrl({ width: pitch, height: pitch, d })} left top`;
}

/** The mask that turns a flat fill into marks; `undefined` in the default mode. */
export function fillMask(
  mode: FillMark,
  { density = 0.62, cap = "none", tint = 0.22, ink = 1, across, cell }: FillMaskOptions = {},
): string | undefined {
  if (mode === "default") return undefined;
  const thin = across !== undefined && !hasRoom(mode, across);
  const solid = (alpha: number) => `linear-gradient(rgb(0 0 0 / ${alpha}), rgb(0 0 0 / ${alpha}))`;
  const side = `${Math.round(94 * Math.sqrt(density))}%`;
  const marks = thin
    ? strip(mode, across)
    : cell && mode === "dot"
      ? `radial-gradient(closest-side, #000 calc(100% - 0.5px), transparent) center / ${side} ${side} no-repeat`
      : cell && mode === "pixel"
        ? `${solid(1)} center / ${side} ${side} no-repeat`
        : `${textureUrl(texture(mode, { density: flatDensity(mode, density) * ink }))} left bottom`;
  return [
    cap === "top" && `${solid(1)} top / 100% 2px no-repeat`,
    cap === "right" && `${solid(1)} right / 2px 100% no-repeat`,
    tint > 0 && solid(tint),
    marks,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * The mask of an upright bar whose width is not known: whole marks stacked from its
 * foot, as many across as fit (`round`). `narrow` bars hold one: a pixel then takes
 * the full width, its side gap is the gap between two bars.
 */
export function columnMask(mode: FillMark, narrow: boolean, tint = 0.22): string | undefined {
  if (mode === "default") return undefined;
  const ground = `linear-gradient(rgb(0 0 0 / ${tint}), rgb(0 0 0 / ${tint}))`;
  if (mode === "dither" || mode === "noise")
    return `${ground}, ${textureUrl(texture(mode, { density: 0.66 }))} left bottom`;
  if (mode === "lines") return `${ground}, linear-gradient(#000 2px, transparent 0) left bottom / 100% 4px`;
  const cell = renderCell(mode);
  if (mode === "pixel")
    return narrow
      ? `${ground}, linear-gradient(#000 ${cell - 1}px, transparent 0) left bottom / 100% ${cell}px`
      : `${ground}, conic-gradient(from 90deg at 1px 1px, #000 90deg, transparent 0) left bottom / ${cell}px ${cell}px round repeat`;
  return `${ground}, radial-gradient(circle, #000 ${cell / 2 - 0.75}px, transparent ${cell / 2 - 0.25}px) left bottom / ${cell}px ${cell}px round repeat`;
}
