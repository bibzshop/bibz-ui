/**
 * RenderPattern — one tone of a render as an SVG `<pattern>`, for charts.
 *
 * The marks are a single path on the page's lattice (`lib/engine/render.ts`), over
 * a faint tint of the same ink so the shape holds between them. `ramp` makes the
 * tone fall from the top of a box to its foot: a gradient by density, never by
 * opacity. Put it in `<defs>` and fill with `url(#id)`.
 */
import * as React from "react";

import { type RenderId, renderCell, texture } from "@/registry/core/lib/engine/render";
import { type FillMark, flatDensity, hasRoom, useFillInk } from "@/registry/data/lib/effect-fill";

/** A React id that is safe in `url(#…)`. */
export const svgId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");

export interface RenderPatternProps {
  id: string;
  render: Exclude<RenderId, "plain">;
  /** Any paint, best `var(--color-<key>)` or `currentColor`. */
  color?: string;
  /** 0-1 coverage; at the top of the box with `ramp`. */
  density?: number;
  /** Opacity of the ground under the marks. */
  tint?: number;
  /** The box the tone fades down through, in user units. */
  ramp?: { readonly top: number; readonly height: number };
}

export function RenderPattern({
  id,
  render,
  color = "currentColor",
  density = 0.62,
  tint = 0.12,
  ramp,
}: RenderPatternProps) {
  // The box starts anywhere; the tile starts on the lattice above it, so every pattern of the page lines up.
  const span = texture(render, { density }).width;
  const top = ramp ? Math.floor(ramp.top / span) * span : 0;
  const height = ramp ? Math.max(span, ramp.top + ramp.height - top) : span;
  const tile = ramp
    ? texture(render, {
        along: "y",
        length: height,
        density: (t) => {
          const at = (top + t * height - ramp.top) / Math.max(1, ramp.height);
          return density * (1 - Math.min(1, Math.max(0, at))) ** 1.25;
        },
      })
    : texture(render, { density: flatDensity(render, density) });
  return (
    <pattern id={id} y={top} width={tile.width} height={tile.height} patternUnits="userSpaceOnUse">
      {tint > 0 && !ramp && <rect width={tile.width} height={tile.height} fill={color} fillOpacity={tint} />}
      <path
        d={tile.d}
        fill={color}
        shapeRendering={render === "pixel" || render === "dither" ? "crispEdges" : undefined}
      />
    </pattern>
  );
}

const round = (n: number) => Math.round(n * 100) / 100;

/** The gap between two whole marks of a render. */
const gapOf = (mode: FillMark) => (mode === "pixel" ? 1 : 1.5);

/**
 * A bar too narrow for a texture, drawn as a column of whole marks instead: discs,
 * squares or strokes as wide as the bar, stacked from the foot (`y`) up. One path;
 * `undefined` when the render has no mark that size (dither, grain): draw it plain.
 * `tallest` is the height of the whole chart: in a line of text the marks shrink
 * until it holds four of them, or every bar would read the same.
 */
export function markColumn(
  mode: FillMark,
  x: number,
  y: number,
  width: number,
  height: number,
  tallest?: number,
): string | undefined {
  if (width < 3 || mode === "default" || mode === "dither" || mode === "noise") return undefined;
  const gap = gapOf(mode);
  if (mode === "lines") {
    let d = "";
    for (let at = 0; at < Math.max(1, Math.round(height / 4)); at++)
      d += `M${round(x)} ${round(y - at * 4 - 2.4)}h${round(width)}v2.2h${round(-width)}z`;
    return d;
  }
  let cols = Math.max(1, Math.round((width + gap) / (renderCell(mode) + gap)));
  if (tallest !== undefined && tallest / ((width + gap) / cols) < 4)
    cols = Math.max(cols, Math.min(Math.ceil((4 * (width + gap)) / tallest), Math.floor((width + gap) / (gap + 1.5))));
  const pitch = (width + gap) / cols;
  const size = pitch - gap;
  const rows = Math.max(1, Math.round(height / pitch));
  const r = round(size / 2);
  let d = "";
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const left = round(x + col * pitch);
      const top = round(y - row * pitch - size);
      d +=
        mode === "pixel"
          ? `M${left} ${top}h${round(size)}v${round(size)}h${round(-size)}z`
          : `M${left} ${round(top + r)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
    }
  return d;
}

/** The dashes that turn a ring's stroke into whole marks, `null` when it stays a plain line. */
function markRing(mode: FillMark, thickness: number, around: number) {
  if (thickness < 2 || mode === "default" || mode === "dither" || mode === "noise") return null;
  const round = mode === "dot" || mode === "halftone";
  const wanted = mode === "lines" ? 3.5 : thickness + Math.max(1, thickness * (round ? 0.45 : 0.3));
  const count = Math.max(6, Math.round(around / wanted));
  const pitch = around / count;
  const mark = mode === "lines" ? 1.5 : round ? 0.01 : Math.min(thickness, pitch - 1);
  return { count, cap: round ? ("round" as const) : ("butt" as const), dash: `${mark} ${pitch - mark}` };
}

const isFine = (mode: FillMark) => mode === "dither" || mode === "noise";

/** The texture of the two renders whose marks are finer than any small bar or ring. */
export function FinePattern({ id, mode, ink }: { id: string; mode: FillMark; ink: number }) {
  if (mode !== "dither" && mode !== "noise") return null;
  return (
    <defs>
      <RenderPattern id={id} render={mode} density={0.66 * ink} tint={0.18} />
    </defs>
  );
}

/**
 * A stroke that fills a circle to `ratio`. In a render it is a ring of whole marks,
 * lit up to the value: the same arc then works as a mask, so it still sweeps.
 */
export function RingArc({
  size,
  r,
  thickness,
  ratio,
  mode,
  slot,
}: {
  size: number;
  r: number;
  thickness: number;
  ratio: number;
  mode: FillMark;
  slot?: string;
}) {
  const id = `ring-${svgId(React.useId())}`;
  const around = 2 * Math.PI * r;
  const marks = markRing(mode, thickness, around);
  const ink = useFillInk();
  const circle = { cx: size / 2, cy: size / 2, r, fill: "none", strokeWidth: thickness } as const;
  // Whole marks only: a value never lights half a dot. Something never reads as nothing.
  const lit = marks ? (ratio > 0 ? Math.max(1, Math.round(ratio * marks.count)) / marks.count : 0) : ratio;
  const sweep = {
    strokeDasharray: around,
    strokeDashoffset: around * (1 - lit),
    className: "transition-[stroke-dashoffset] duration-slower ease-enter",
  };
  if (!marks) {
    const fine = isFine(mode) && hasRoom(mode, thickness);
    return (
      <>
        {fine && <FinePattern id={id} mode={mode} ink={ink} />}
        <circle
          data-slot={slot}
          {...circle}
          {...sweep}
          stroke={fine ? `url(#${id})` : "currentColor"}
          strokeLinecap={ratio > 0 ? "round" : "butt"}
        />
      </>
    );
  }
  // Half a mark back, so the first one stands whole at the top.
  const shift = marks.cap === "round" ? -around / marks.count / 2 : 0;
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={size} height={size}>
        <circle {...circle} {...sweep} strokeWidth={thickness + 2} stroke="#fff" /* style-debt-ok: a mask's white */ />
      </mask>
      <circle
        data-slot={slot}
        {...circle}
        stroke="currentColor"
        strokeLinecap={marks.cap}
        strokeDasharray={marks.dash}
        strokeDashoffset={shift}
        mask={`url(#${id})`}
      />
    </>
  );
}
