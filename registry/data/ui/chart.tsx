"use client";
/**
 * Chart — shadcn's chart kit on Recharts 3: `ChartContainer` (sizes the chart, maps
 * a `ChartConfig` of series to `--color-<key>` per theme), `ChartBar`, `ChartArea`,
 * `ChartPatternDefs`, `chartFill`, `chartWash`, `ChartTooltip` / `ChartTooltipContent`
 * and `ChartLegend` / `ChartLegendContent`.
 *
 * **Render.** A chart is drawn in the page's render (`data-render`: dots, pixels,
 * dither, halftone, lines, grain), or in its own `mode`. Bars, slices and areas
 * filled with `var(--color-<key>)` or `chartFill(key, mode)` become marks by
 * themselves, always inside a solid contour; the axes, the grid and the labels stay
 * plain. Under a line, `chartWash(key, mode)` with `<ChartPatternDefs />` fades by
 * density. Patterns are scoped to their chart and only the active mode is drawn.
 *
 * **Style.** The line (`stroke` = `var(--color-<key>)`, width 2), its cap and halo,
 * the grid's dash, a bar's corner and outline come from the `--chart-*` roles;
 * `useChartCurve()` gives the curve, which SVG cannot read from CSS.
 *
 * `reveal="wipe" | "rise"` draws the chart in the first time it scrolls into view;
 * `useChartMotion()` gives the Recharts props that tween data changes. The card,
 * readout, switch, key and gliding cursor live in `chart-parts.tsx`.
 *
 *   <ChartContainer config={config}>
 *     <BarChart data={rows}>
 *       <Bar dataKey="visits" fill="var(--color-visits)" shape={<ChartBar />} />
 *     </BarChart>
 *   </ChartContainer>
 */

import * as React from "react";
import type { TooltipValueType } from "recharts";
import * as RechartsPrimitive from "recharts";

import { renderCell } from "@/registry/core/lib/engine/render";
import { useThemeRole } from "@/registry/core/lib/live-theme";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  type FillMark,
  type FillMode,
  hasRoom,
  seriesDensity,
  useFillInk,
  useFillMode,
} from "@/registry/data/lib/effect-fill";
import { markColumn, RenderPattern } from "@/registry/data/lib/render-pattern";

/** The chart family's two curves: `out` lands, `throw` overshoots a hair (an arrow that turns). */
export const CHART_EASE = {
  out: "cubic-bezier(0.16,1,0.3,1)",
  throw: "cubic-bezier(0.34,1.36,0.64,1)",
} as const;

/** Milliseconds: first draw, data tween, cursor glide. */
export const CHART_TIMING = { reveal: 720, tween: 420, cursor: 140 } as const;

/** Recharts animation props for a series: tween data changes, none under reduced motion. */
function useChartMotion(duration: number = CHART_TIMING.tween) {
  const { reduced } = useMotionPreset();
  return {
    isAnimationActive: !reduced,
    animationDuration: duration,
    animationEasing: CHART_EASE.out,
  } as const;
}

/** The point under the cursor: a dot ringed in the card's surface so it lifts off the line. */
export const chartActiveDot = { r: 4, strokeWidth: 2, stroke: "var(--color-surface-raised)" } as const;

export type ChartReveal = "wipe" | "rise" | false;

const CLOSED = { wipe: "inset(0 100% 0 0)", rise: "inset(100% 0 0 0)" } as const;

/**
 * Hides the plot behind a clip until it is first in view, then opens the clip
 * (left to right for `wipe`, up from the baseline for `rise`) and drops it, so
 * tooltips can leave the box. Written on the element: the chart never renders for it.
 * Marks on a coarse lattice come in by whole columns, like a screen being drawn.
 */
function useReveal(reveal: ChartReveal, mode: FillMark) {
  const { reduced } = useMotionPreset();
  const box = React.useRef<HTMLDivElement>(null);
  const plot = React.useRef<HTMLDivElement>(null);
  // The first render hides the plot (on the server too); after that the style is ours.
  const [initial] = React.useState<React.CSSProperties | undefined>(() =>
    reveal ? { clipPath: CLOSED[reveal] } : undefined,
  );
  const live = React.useRef({ reveal, mode });
  live.current = { reveal, mode };
  React.useEffect(() => {
    const el = plot.current;
    const { reveal: how } = live.current;
    if (!el?.style.clipPath || !how) return;
    if (reduced || !box.current || typeof IntersectionObserver === "undefined" || !el.animate) {
      el.style.clipPath = "";
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const coarse = live.current.mode === "pixel" || live.current.mode === "dot";
        el.style.clipPath = "";
        el.animate([{ clipPath: CLOSED[how] }, { clipPath: "inset(0 0 0 0)" }], {
          duration: CHART_TIMING.reveal,
          easing: coarse ? "steps(24, end)" : CHART_EASE.out,
        });
      },
      { threshold: 0.2 },
    );
    io.observe(box.current);
    return () => io.disconnect();
  }, [reduced]);
  return [box, plot, initial] as const;
}

// Format: { THEME_NAME: CSS_SELECTOR }
const THEMES = { light: "", dark: ".dark" } as const;

const INITIAL_DIMENSION = { width: 320, height: 200 } as const;
type TooltipNameType = number | string;

/** A render of the page's list (`dot`, `pixel`, `dither`, `halftone`, `lines`, `noise`), or `default` = plain. */
export type ChartMode = FillMode;

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    icon?: React.ComponentType;
  } & ({ color?: string; theme?: never } | { color?: never; theme: Record<keyof typeof THEMES, string> })
>;

type ChartContextProps = {
  config: ChartConfig;
  mode: FillMark;
  /** Prefix of this chart's pattern ids. */
  uid: string;
  /** Share of ink left to the marks (dark mode takes less). */
  ink: number;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }

  return context;
}

const isPlain = (mode: ChartMode) => mode === "default" || mode === "plain";

/**
 * The fill of a series: its colour, or its marks when `mode` is a render. The
 * marks are looked up in the chart around it (`--chart-fill-<key>`), so two charts
 * with the same keys never share a pattern.
 */
function chartFill(key: string, mode: ChartMode = "default"): string {
  return isPlain(mode) ? `var(--color-${key})` : `var(--chart-fill-${key}, var(--color-${key}))`;
}

/**
 * The fill under a line, fading from the top of the plot to its foot: a wash of
 * colour (`--chart-wash`), or fewer and fewer marks. Needs `<ChartPatternDefs />`.
 */
function chartWash(key: string, _mode?: ChartMode): string {
  return `var(--chart-wash-${key}, transparent)`;
}

/** The solid colour behind a fill, so a CSS swatch never tries to paint a pattern. */
function resolveIndicatorColor(rawColor: string | undefined, key: string, config: ChartConfig): string | undefined {
  const series = rawColor ? /^var\(--chart-(?:fill|wash)-([^,)]+)/.exec(rawColor)?.[1] : undefined;
  if (series) return `var(--color-${series})`;
  if (rawColor && !rawColor.startsWith("url(")) return rawColor;
  return key in config ? `var(--color-${key})` : rawColor;
}

/** The mode a chart draws in: `mode` when given, else an effect that is a render, else the page's render. */
function useChartMode(mode?: ChartMode, effect?: EffectProp): FillMark {
  return useFillMode(mode, effect);
}

const CURVES = ["monotone", "linear", "step", "natural"] as const;
export type ChartCurve = (typeof CURVES)[number];

/** The style's curve (`--chart-curve`), for the `type` of a Line or an Area. */
function useChartCurve(): ChartCurve {
  const role = useThemeRole("--chart-curve", "monotone");
  return CURVES.find((c) => c === role) ?? "monotone";
}

/** Where each series finds its patterns; the colour after `url()` is SVG's own fallback. */
function paintsOf(config: ChartConfig, uid: string, mode: FillMark): React.CSSProperties {
  const vars: Record<string, string> = {};
  for (const key of Object.keys(config)) {
    vars[`--chart-wash-${key}`] = `url(#${uid}-wash-${key}) transparent`;
    if (mode === "default") continue;
    vars[`--chart-fill-${key}`] = `url(#${uid}-fill-${key}) var(--color-${key})`;
    vars[`--chart-quiet-${key}`] = `url(#${uid}-quiet-${key}) var(--color-${key})`;
  }
  return vars as React.CSSProperties;
}

/** The flat tones of a chart, one per series. Outside the plot: any mark of the chart can use them. */
const ChartFills = React.memo(function ChartFills({
  config,
  uid,
  mode,
  ink,
}: Pick<ChartContextProps, "config" | "uid" | "ink"> & { mode: Exclude<FillMark, "default"> }) {
  const keys = Object.keys(config);
  return (
    <svg aria-hidden data-slot="chart-fills" className="pointer-events-none absolute size-0">
      <defs>
        {keys.map((key, i) => {
          const density = seriesDensity(i, keys.length) * ink;
          const paint = { render: mode, color: `var(--color-${key})` };
          return (
            <React.Fragment key={key}>
              <RenderPattern id={`${uid}-fill-${key}`} density={density} {...paint} />
              <RenderPattern id={`${uid}-quiet-${key}`} density={density * 0.5} tint={0.07} {...paint} />
            </React.Fragment>
          );
        })}
      </defs>
    </svg>
  );
});

function ChartContainer({
  id,
  className,
  children,
  config,
  mode: modeProp,
  effect = "inherit",
  reveal = false,
  initialDimension = INITIAL_DIMENSION,
  style,
  onKeyDown,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  mode?: ChartMode;
  /** Material effect modifier (also resolves `dot`/`dither` mode when `mode` is omitted). Default `"inherit"`. */
  effect?: EffectProp;
  /** Draw the chart in on first view: `wipe` left to right, `rise` from the baseline. Default off. */
  reveal?: ChartReveal;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
  initialDimension?: {
    width: number;
    height: number;
  };
}) {
  const uid = `chart${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const chartId = id ? `chart-${id}` : uid;
  const mode = useChartMode(modeProp, effect);
  const ink = useFillInk();
  // A halo costs a filter on every line: only the styles that ask for one pay it.
  const glow = Number.parseFloat(useThemeRole("--chart-glow", "0px")) > 0;
  const [boxRef, plotRef, revealStyle] = useReveal(reveal, mode);
  const context = React.useMemo(() => ({ config, mode, uid, ink }), [config, mode, uid, ink]);

  return (
    <ChartContext.Provider value={context}>
      <div
        ref={boxRef}
        data-slot="chart"
        data-chart={chartId}
        data-chart-mode={mode}
        data-glow={glow || undefined}
        style={{ ...paintsOf(config, uid, mode), ...style }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          // Escape leaves the plot: Recharts drops the active point on blur.
          if (event.key === "Escape" && (event.target instanceof HTMLElement || event.target instanceof SVGElement)) {
            event.target.blur();
          }
        }}
        className={cn(
          // Recharts lays out left to right: in a right-to-left page, `text-anchor` would flip the labels onto the marks.
          "flex aspect-video touch-pan-y justify-center text-2xs [&_.recharts-surface]:[direction:ltr] [&_.recharts-text[fill='#666']]:fill-muted-foreground! [&_.recharts-text]:tabular-nums [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-line-subtle [&_.recharts-curve.recharts-tooltip-cursor]:stroke-line [&_.recharts-surface:focus-visible]:rounded-sm [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-4 [&_.recharts-surface:focus-visible]:outline-ring/50 [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden", // style-debt-ok: selectors match recharts' own default stroke attributes, not a colour we paint
          // The style's hand: 2 is the kit's own line width, any other is the caller's and stays.
          "[&_.recharts-cartesian-grid_line]:[stroke-dasharray:var(--chart-grid)] [&_.recharts-curve[stroke-width='2']]:[stroke-width:var(--chart-line-width)] [&_.recharts-curve:not([stroke-linecap])]:[stroke-linecap:var(--chart-line-cap)] [&_.recharts-curve]:[stroke-linejoin:round]",
          glow &&
            "[&_.recharts-curve:is(.recharts-line-curve,.recharts-area-curve):not([stroke-dasharray])]:[filter:drop-shadow(0_0_var(--chart-glow)_currentcolor)]",
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        {mode !== "default" && <ChartFills config={config} uid={uid} mode={mode} ink={ink} />}
        {/* The clip sits on an inner box: an observed element clipped to nothing never "intersects". */}
        <div ref={plotRef} data-slot="chart-plot" className="flex size-full min-w-0 justify-center" style={revealStyle}>
          <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>
            {children}
          </RechartsPrimitive.ResponsiveContainer>
        </div>
      </div>
    </ChartContext.Provider>
  );
}

const SOLIDS = ":is(.recharts-rectangle,.recharts-sector,.recharts-trapezoid,.recharts-area-area)";

/**
 * What a series' marks look like, whoever wrote them: a line gives its colour to its
 * halo (`currentcolor`); in a render, a solid fill becomes marks inside its outline.
 */
const inkRules = (id: string, key: string) => {
  const chart = `[data-chart=${id}]`;
  const marked = `${chart}:not([data-chart-mode="default"])`;
  const ink = `var(--color-${key})`;
  return `
${chart} .recharts-curve[stroke="${ink}"] { color: ${ink}; }
${chart} [fill^="var(--chart-wash-${key},"] { fill-opacity: 1; }
${marked} ${SOLIDS}[fill="${ink}"] { fill: var(--chart-fill-${key}); fill-opacity: 1; }
${marked} ${SOLIDS}:not(.recharts-area-area):is([fill="${ink}"], [fill^="var(--chart-fill-${key},"]) { stroke: ${ink}; stroke-width: 1px; }`;
};

const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
  const colorConfig = Object.entries(config).filter(([, config]) => config.theme ?? config.color);

  if (!colorConfig.length) {
    return null;
  }

  return (
    <style
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the CSS is built from the developer's own chart config
      dangerouslySetInnerHTML={{
        __html: Object.entries(THEMES)
          .map(
            ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
  .map(([key, itemConfig]) => {
    const color = itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ?? itemConfig.color;
    return color ? `  --color-${key}: ${color};` : null;
  })
  .join("\n")}
}
`,
          )
          .concat(colorConfig.map(([key]) => inkRules(id, key)))
          .join("\n"),
      }}
    />
  );
};

export interface ChartPatternDefsProps {
  /** Override the config from `ChartContainer`. */
  config?: ChartConfig;
  /** @deprecated Marks sit on the page's lattice (`lib/engine/render.ts`): no effect. */
  dotRadius?: number;
  /** @deprecated No effect. */
  dotSpacing?: number;
  /** @deprecated No effect. */
  ditherPixel?: number;
  /** @deprecated The style's `--chart-wash`: no effect. */
  washOpacity?: number;
}

/**
 * What `chartWash` paints with, one per series: a gradient of colour, or marks that
 * thin out down the height of the plot. Put it first inside the Recharts chart.
 */
function ChartPatternDefs({ config: configProp }: ChartPatternDefsProps) {
  const chart = React.useContext(ChartContext);
  const plot = RechartsPrimitive.usePlotArea();
  const wash = Number.parseFloat(useThemeRole("--chart-wash", "0.18"));
  const config = configProp ?? chart?.config;
  if (!config || !chart) return null;
  const { uid, mode, ink } = chart;
  const top = Math.round(plot?.y ?? 0);
  const height = Math.round(plot?.height ?? 200);
  return (
    <defs>
      {Object.keys(config).map((key) => {
        const id = `${uid}-wash-${key}`;
        const color = `var(--color-${key})`;
        return mode === "default" ? (
          <linearGradient key={key} id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} style={{ stopOpacity: "var(--chart-wash)" }} />
            <stop offset="0.55" stopColor={color} style={{ stopOpacity: "calc(var(--chart-wash) * 0.32)" }} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        ) : (
          <RenderPattern
            key={key}
            id={id}
            render={mode}
            color={color}
            density={Math.min(0.72, wash * 3.6) * ink}
            ramp={{ top, height }}
          />
        );
      })}
    </defs>
  );
}

export interface ChartBarProps {
  /** The bar that stands out at rest (the current month); the others step back. */
  lead?: number;
  /** Bars that grow sideways (`layout="vertical"`): the value is at the right end. */
  horizontal?: boolean;
  /** Solid colour. Default: the bar's `fill`. */
  color?: string;
  /** The rest comes from Recharts. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  index?: number;
  dataKey?: unknown;
}

/** Rounded on the value's side only; `r` never exceeds what the bar can hold. */
function barPath(w: number, h: number, r: number, horizontal: boolean): string {
  const c = Math.max(0, Math.min(r, horizontal ? h / 2 : w / 2, horizontal ? w : h));
  return horizontal
    ? `M0 0H${w - c}Q${w} 0 ${w} ${c}V${h - c}Q${w} ${h} ${w - c} ${h}H0Z`
    : `M0 0V${c - h}Q0 ${-h} ${c} ${-h}H${w - c}Q${w} ${-h} ${w} ${c - h}V0Z`;
}

/**
 * The bar of the kit, for a Bar's `shape`. It wears the style's corner and outline;
 * in a render it is drawn from its own foot on whole cells, under a solid cap, so
 * the value stays exact and no mark is cut in half. Under the cursor its neighbours
 * step back, without a render of the chart.
 */
function ChartBar({
  lead,
  horizontal = false,
  color,
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill,
  index,
  dataKey,
}: ChartBarProps) {
  const chart = React.useContext(ChartContext);
  const role = Number.parseFloat(useThemeRole("--chart-bar-radius", "4px"));
  if (![x, y, width, height].every(Number.isFinite) || width === 0 || height === 0) return null;

  const key = typeof dataKey === "string" || typeof dataKey === "number" ? String(dataKey) : "";
  const solid = color ?? resolveIndicatorColor(fill, key, chart?.config ?? {}) ?? "var(--primary)";
  const series = /^var\(--color-(.+)\)$/.exec(solid)?.[1];
  const mode = chart?.mode ?? "default";
  const across = Math.abs(horizontal ? height : width);
  const along = Math.abs(horizontal ? width : height);
  const known = mode !== "default" && series !== undefined && series in (chart?.config ?? {});
  // An ordered pixel tone needs two of its periods across to read as a tone: below, whole pixels.
  const scatter = mode === "pixel" && !horizontal && across < 40;
  const marks = known && !scatter && hasRoom(mode, across) && along > 4;
  // Too narrow for a texture: a column of whole marks, or plain where the render has none that size.
  const column = known && !marks && !horizontal ? markColumn(mode, 0, 0, across, along) : undefined;

  // Whole cells across, centred on the bar's own axis; a pixel's trailing gap is dropped.
  const cell = marks ? renderCell(mode) : 1;
  const wide = marks ? Math.round(across / cell) * cell - (mode === "pixel" ? 1 : 0) : across;
  const shift = (across - wide) / 2;
  const down = !horizontal && height < 0;
  const ox = horizontal ? Math.min(x, x + width) : Math.min(x, x + width) + shift;
  const oy = horizontal ? Math.min(y, y + height) + shift : down ? y : y + height;
  const at = marks ? `translate(${Math.round(ox)} ${Math.round(oy)})` : `translate(${ox} ${oy})`;
  const shape =
    column ??
    barPath(horizontal ? along : wide, horizontal ? wide : along, marks ? Math.min(role, 2) : role, horizontal);
  return (
    <g
      data-slot="chart-bar"
      data-index={index}
      data-quiet={(lead !== undefined && index !== lead) || undefined}
      transform={down ? `${at} scale(1 -1)` : at}
      style={
        {
          "--bar-dense": marks ? `var(--chart-fill-${series})` : solid,
          "--bar-quiet": marks ? `var(--chart-quiet-${series})` : `color-mix(in oklab, ${solid} 38%, transparent)`,
        } as React.CSSProperties
      }
    >
      <path data-slot="chart-bar-fill" d={shape} />
      {marks &&
        (horizontal ? (
          <rect x={along - 2} width={2} height={wide} fill={solid} />
        ) : (
          <rect y={-along} width={wide} height={2} fill={solid} />
        ))}
    </g>
  );
}

export interface DotBarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
  dataKey?: unknown;
  background?: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  };
  /** Solid dot color override. Falls back to `fill` / `var(--color-<dataKey>)`. */
  color?: string;
  /** Dot diameter in px. Default 4. */
  dotSize?: number;
  /** Gap between adjacent dots in px. Default 2.5. */
  dotGap?: number;
  /** Render unlit ghost dots across the remaining column height. Default true. */
  showGhost?: boolean;
  /** Opacity of unlit ghost dots. Default 0.16. */
  ghostOpacity?: number;
  /** Dot cell geometry. Defaults to `"square"` in the `dither` and `pixel` modes, else `"circle"`. */
  shape?: "circle" | "square";
}

/**
 * An LED column, for a Bar's `shape` whatever the render: lit dots up to the value,
 * unlit ones above it. Two paths per bar. For a bar that follows the page, use `ChartBar`.
 */
function DotBarShape({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill,
  stroke,
  dataKey,
  background,
  color,
  dotSize = 4,
  dotGap = 2.5,
  showGhost = true,
  ghostOpacity = 0.16,
  shape,
}: DotBarShapeProps) {
  const chart = React.useContext(ChartContext);
  const square = shape ? shape === "square" : chart?.mode === "dither" || chart?.mode === "pixel";
  if (![x, y, width, height].every(Number.isFinite) || width <= 0) return null;

  const top = Math.min(y, y + height);
  const foot = Math.max(y, y + height);
  const ground = showGhost && Number.isFinite(background?.y) && Number.isFinite(background?.height);
  const from = ground ? Math.min(background?.y ?? top, top) : top;
  const to = ground ? Math.max((background?.y ?? 0) + (background?.height ?? 0), foot) : foot;

  const pitch = dotSize + dotGap;
  const cols = Math.max(1, Math.floor((width + dotGap) / pitch));
  const rows = Math.max(0, Math.floor((to - from + dotGap) / pitch));
  if (rows === 0) return null;
  const left = x + (width - (cols * pitch - dotGap)) / 2;
  const r = dotSize / 2;

  let lit = "";
  let unlit = "";
  for (let row = 0; row < rows; row++) {
    const cy = to - row * pitch - r;
    let line = "";
    for (let col = 0; col < cols; col++) {
      const cx = left + col * pitch;
      line += square
        ? `M${cx} ${cy - r}h${dotSize}v${dotSize}h${-dotSize}z`
        : `M${cx} ${cy}a${r} ${r} 0 1 0 ${dotSize} 0a${r} ${r} 0 1 0 ${-dotSize} 0`;
    }
    if (foot > top && cy >= top - 0.5 && cy <= foot + 0.5) lit += line;
    else unlit += line;
  }
  const key = typeof dataKey === "string" || typeof dataKey === "number" ? String(dataKey) : "";
  const ink = color ?? resolveIndicatorColor(fill, key, chart?.config ?? {}) ?? stroke ?? "var(--primary)";
  return (
    <g data-slot="chart-dot-bar">
      {ground && unlit && <path d={unlit} fill="var(--muted-foreground)" fillOpacity={ghostOpacity} />}
      <path d={lit} fill={ink} />
    </g>
  );
}

export type ChartAreaProps = React.ComponentPropsWithoutRef<typeof RechartsPrimitive.Area> & {
  /** Override the mode of the chart. */
  mode?: ChartMode;
};

/**
 * An Area in the style's hand: its curve, its line, an even tone under it (22 % of
 * the colour, or marks). For stacked series; under a single line, prefer `chartWash`.
 */
function ChartArea({ mode: modeProp, dataKey, fill, fillOpacity, ...props }: ChartAreaProps) {
  const chart = React.useContext(ChartContext);
  const curve = useChartCurve();
  const mode = modeProp ?? chart?.mode ?? "default";
  const key = typeof dataKey === "string" || typeof dataKey === "number" ? String(dataKey) : "";
  return (
    <RechartsPrimitive.Area
      dataKey={dataKey}
      type={curve}
      stroke={key ? `var(--color-${key})` : undefined}
      strokeWidth={2}
      fill={fill ?? (key ? chartFill(key, mode) : undefined)}
      fillOpacity={fillOpacity ?? (isPlain(mode) ? 0.22 : 1)}
      dot={false}
      activeDot={chartActiveDot}
      {...props}
    />
  );
}

/** The former name of `ChartArea`. */
const DotArea = ChartArea;
export type DotAreaProps = ChartAreaProps;

/** Recharts' tooltip, following the hand: a short glide instead of its 400 ms. */
function ChartTooltip(props: React.ComponentProps<typeof RechartsPrimitive.Tooltip>) {
  return <RechartsPrimitive.Tooltip animationDuration={CHART_TIMING.cursor} animationEasing="ease-out" {...props} />;
}

function ChartTooltipContent({
  active,
  payload,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  labelClassName,
  formatter,
  color,
  nameKey,
  labelKey,
  locale,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
  React.ComponentProps<"div"> & {
    /** Locale of the values. Default: the browser's. */
    locale?: string;
    hideLabel?: boolean;
    hideIndicator?: boolean;
    indicator?: "line" | "dot" | "dashed";
    nameKey?: string;
    labelKey?: string;
  } & Omit<RechartsPrimitive.DefaultTooltipContentProps<TooltipValueType, TooltipNameType>, "accessibilityLayer">) {
  const { config } = useChart();

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) {
      return null;
    }

    const [item] = payload;
    const itemDataKey =
      typeof item?.dataKey === "string" || typeof item?.dataKey === "number" ? String(item.dataKey) : undefined;
    const itemName = typeof item?.name === "string" || typeof item?.name === "number" ? String(item.name) : undefined;
    const key = `${labelKey ?? itemDataKey ?? itemName ?? "value"}`;
    const itemConfig = getPayloadConfigFromPayload(config, item, key);
    const value = !labelKey && typeof label === "string" ? (config[label]?.label ?? label) : itemConfig?.label;

    if (labelFormatter) {
      return <div className={cn("font-medium", labelClassName)}>{labelFormatter(value, payload)}</div>;
    }

    if (!value) {
      return null;
    }

    return <div className={cn("font-medium", labelClassName)}>{value}</div>;
  }, [label, labelFormatter, payload, hideLabel, labelClassName, config, labelKey]);

  if (!active || !payload?.length) {
    return null;
  }

  const nestLabel = payload.length === 1 && indicator !== "dot";

  return (
    <div
      className={cn(
        "grid min-w-[8rem] items-start gap-1.5 rounded-[min(var(--overlay-radius),0.75rem)] border bg-popover px-2.5 py-2 text-xs text-popover-foreground shadow-(--overlay-shadow) surface-overlay",
        className,
      )}
    >
      {!nestLabel ? tooltipLabel : null}
      <div className="grid gap-1.5">
        {payload
          .filter((item) => item.type !== "none")
          .map((item, index) => {
            const itemDataKey =
              typeof item.dataKey === "string" || typeof item.dataKey === "number" ? String(item.dataKey) : undefined;
            const itemName =
              typeof item.name === "string" || typeof item.name === "number" ? String(item.name) : undefined;
            const key = `${nameKey ?? itemName ?? itemDataKey ?? "value"}`;
            const itemConfig = getPayloadConfigFromPayload(config, item, key);
            const rawPayload = item.payload as Record<string, unknown> | null | undefined;
            const payloadFill = rawPayload && typeof rawPayload.fill === "string" ? rawPayload.fill : undefined;
            const indicatorColor = resolveIndicatorColor(color ?? payloadFill ?? item.color, key, config);

            return (
              <div
                key={index}
                className={cn(
                  "flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground",
                  indicator === "dot" && "items-center",
                )}
              >
                {formatter && item?.value !== undefined && item.name ? (
                  formatter(item.value, item.name, item, index, payload)
                ) : (
                  <>
                    {itemConfig?.icon ? (
                      <itemConfig.icon />
                    ) : (
                      !hideIndicator && (
                        <div
                          className={cn("shrink-0 rounded-xs border-(--color-border) bg-(--color-bg)", {
                            "h-2.5 w-2.5": indicator === "dot",
                            "w-1": indicator === "line",
                            "w-0 border-[1.5px] border-dashed bg-transparent": indicator === "dashed",
                            "my-0.5": nestLabel && indicator === "dashed",
                          })}
                          style={
                            {
                              "--color-bg": indicatorColor,
                              "--color-border": indicatorColor,
                            } as React.CSSProperties
                          }
                        />
                      )
                    )}
                    <div
                      className={cn(
                        "flex flex-1 justify-between leading-none",
                        nestLabel ? "items-end" : "items-center",
                      )}
                    >
                      <div className="grid gap-1.5">
                        {nestLabel ? tooltipLabel : null}
                        <span className="text-muted-foreground">{itemConfig?.label ?? item.name}</span>
                      </div>
                      {item.value != null && (
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          {typeof item.value === "number" ? item.value.toLocaleString(locale) : String(item.value)}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

const ChartLegend = RechartsPrimitive.Legend;

function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
}: React.ComponentProps<"div"> & {
  hideIcon?: boolean;
  nameKey?: string;
} & RechartsPrimitive.DefaultLegendContentProps) {
  const { config } = useChart();

  if (!payload?.length) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className,
      )}
    >
      {payload
        .filter((item) => item.type !== "none")
        .map((item, index) => {
          const itemDataKey =
            typeof item.dataKey === "string" || typeof item.dataKey === "number" ? String(item.dataKey) : undefined;
          const key = `${nameKey ?? itemDataKey ?? "value"}`;
          const itemConfig = getPayloadConfigFromPayload(config, item, key);
          const swatchColor = resolveIndicatorColor(item.color, key, config);

          return (
            <div
              key={index}
              className={cn("flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground")}
            >
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <div
                  className="h-2 w-2 shrink-0 rounded-xs"
                  style={{
                    backgroundColor: swatchColor,
                  }}
                />
              )}
              {itemConfig?.label}
            </div>
          );
        })}
    </div>
  );
}

// Helper to extract item config from a payload.
function getPayloadConfigFromPayload(config: ChartConfig, payload: unknown, key: string) {
  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }

  const payloadPayload =
    "payload" in payload && typeof payload.payload === "object" && payload.payload !== null
      ? payload.payload
      : undefined;

  let configLabelKey: string = key;

  if (key in payload && typeof payload[key as keyof typeof payload] === "string") {
    configLabelKey = payload[key as keyof typeof payload];
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === "string"
  ) {
    configLabelKey = payloadPayload[key as keyof typeof payloadPayload];
  }

  return configLabelKey in config ? config[configLabelKey] : config[key];
}

export {
  ChartArea,
  ChartBar,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartPatternDefs,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  chartFill,
  chartWash,
  DotArea,
  DotBarShape,
  useChart,
  useChartCurve,
  useChartMode,
  useChartMotion,
};
