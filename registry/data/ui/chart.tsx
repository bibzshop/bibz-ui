"use client";
/**
 * Chart — shadcn's chart kit on Recharts 3: `ChartContainer` (sizes the chart,
 * maps a `ChartConfig` of series to `--color-<key>` variables per theme, and
 * supports `mode="default" | "dot" | "dither"`), `ChartPatternDefs`,
 * `chartFill`, `DotBarShape`, `DotArea`, `ChartTooltip` / `ChartTooltipContent`
 * and `ChartLegend` / `ChartLegendContent`.
 *
 *   <ChartContainer config={config} mode="dot">
 *     <AreaChart data={rows}>
 *       <ChartPatternDefs />
 *       <DotArea dataKey="visits" />
 *     </AreaChart>
 *   </ChartContainer>
 */

import * as React from "react";
import * as RechartsPrimitive from "recharts";
import type { TooltipValueType } from "recharts";

import { cn, useActiveEffect } from "@/registry/core/lib/utils";

// Format: { THEME_NAME: CSS_SELECTOR }
const THEMES = { light: "", dark: ".dark" } as const;

const INITIAL_DIMENSION = { width: 320, height: 200 } as const;
type TooltipNameType = number | string;

export type ChartMode = "default" | "dot" | "dither";

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    icon?: React.ComponentType;
  } & ({ color?: string; theme?: never } | { color?: never; theme: Record<keyof typeof THEMES, string> })
>;

type ChartContextProps = {
  config: ChartConfig;
  mode: ChartMode;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }

  return context;
}

/**
 * Returns the SVG fill string for a series key under the given chart mode:
 * - `"dot"` -> `url(#chart-dot-<key>)`
 * - `"dither"` -> `url(#chart-dither-<key>)`
 * - `"default"` -> `var(--color-<key>)`
 */
function chartFill(key: string, mode: ChartMode = "default"): string {
  if (mode === "dot") return `url(#chart-dot-${key})`;
  if (mode === "dither") return `url(#chart-dither-${key})`;
  return `var(--color-${key})`;
}

/**
 * Resolves a series indicator color when the Recharts item carries an SVG
 * pattern reference (`url(#chart-dot-<key>)`) so CSS swatches still paint solid.
 */
function resolveIndicatorColor(rawColor: string | undefined, key: string, config: ChartConfig): string | undefined {
  if (rawColor && !rawColor.startsWith("url(")) {
    return rawColor;
  }
  if (key in config) {
    return `var(--color-${key})`;
  }
  const patternMatch = rawColor ? /^url\(#chart-(?:dot|dither)-([^)]+)\)$/.exec(rawColor) : null;
  if (patternMatch?.[1]) {
    return `var(--color-${patternMatch[1]})`;
  }
  return rawColor;
}

function ChartContainer({
  id,
  className,
  children,
  config,
  mode: modeProp,
  initialDimension = INITIAL_DIMENSION,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  mode?: ChartMode;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
  initialDimension?: {
    width: number;
    height: number;
  };
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;
  const activeEffect = useActiveEffect();
  const mode: ChartMode =
    modeProp ?? (activeEffect === "dot" ? "dot" : activeEffect === "dither" ? "dither" : "default");

  return (
    <ChartContext.Provider value={{ config, mode }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        data-chart-mode={mode}
        className={cn(
          "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden", // style-debt-ok: selectors match recharts' own default stroke attributes, not a colour we paint
          mode === "dot" &&
            "[&_.recharts-cartesian-grid_line]:[stroke-dasharray:1_4] [&_.recharts-polar-grid_line]:[stroke-dasharray:1_3] [&_.recharts-polar-grid_path]:[stroke-dasharray:1_3] [&_.recharts-line-curve]:[stroke-linecap:round]",
          mode === "dither" &&
            "[&_.recharts-cartesian-grid_line]:[stroke-dasharray:2_2] [&_.recharts-bar-rectangle_path]:[shape-rendering:crispEdges] [&_.recharts-sector]:[shape-rendering:crispEdges]",
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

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
          .join("\n"),
      }}
    />
  );
};

export interface ChartPatternDefsProps {
  /** Override the config from `ChartContainer`. */
  config?: ChartConfig;
  /** Dot radius in SVG user units for `dot` mode. Default 1.5. */
  dotRadius?: number;
  /** Spacing between dot centers in SVG user units. Default 6. */
  dotSpacing?: number;
  /** Ordered Bayer tile size (4x4 grid scaled by pixelSize). Default 1.5. */
  ditherPixel?: number;
  /** Subtle tint behind pattern dots/dither so filled regions hold crisp silhouettes. Default 0.08. */
  washOpacity?: number;
}

/**
 * Renders SVG `<defs>` patterns (`chart-dot-<key>` and `chart-dither-<key>`)
 * for every series in `ChartConfig`, painted strictly with `var(--color-<key>)`.
 */
function ChartPatternDefs({
  config: configProp,
  dotRadius = 1.5,
  dotSpacing = 6,
  ditherPixel = 1.5,
  washOpacity = 0.08,
}: ChartPatternDefsProps) {
  const ctx = React.useContext(ChartContext);
  const config = configProp ?? ctx?.config;

  if (!config) {
    return null;
  }

  const keys = Object.keys(config);
  if (!keys.length) {
    return null;
  }

  const bayerTile = ditherPixel * 4;
  // 4x4 ordered Bayer screen coordinates: [col, row, opacity]
  const bayerCells: ReadonlyArray<readonly [number, number, number]> = [
    [0, 0, 0.95],
    [2, 0, 0.5],
    [1, 1, 0.78],
    [3, 1, 0.22],
    [0, 2, 0.5],
    [2, 2, 0.95],
    [1, 3, 0.22],
    [3, 3, 0.78],
  ];

  return (
    <defs>
      {keys.map((key) => {
        const seriesColor = `var(--color-${key})`;
        return (
          <React.Fragment key={key}>
            <pattern id={`chart-dot-${key}`} width={dotSpacing} height={dotSpacing} patternUnits="userSpaceOnUse">
              {washOpacity > 0 && (
                <rect width={dotSpacing} height={dotSpacing} fill={seriesColor} fillOpacity={washOpacity} />
              )}
              <circle cx={dotSpacing / 2} cy={dotSpacing / 2} r={dotRadius} fill={seriesColor} />
            </pattern>
            <pattern id={`chart-dither-${key}`} width={bayerTile} height={bayerTile} patternUnits="userSpaceOnUse">
              {washOpacity > 0 && (
                <rect width={bayerTile} height={bayerTile} fill={seriesColor} fillOpacity={washOpacity * 0.75} />
              )}
              {bayerCells.map(([cx, cy, opacity], i) => (
                <rect
                  key={i}
                  x={cx * ditherPixel}
                  y={cy * ditherPixel}
                  width={ditherPixel}
                  height={ditherPixel}
                  fill={seriesColor}
                  fillOpacity={opacity}
                  shapeRendering="crispEdges"
                />
              ))}
            </pattern>
          </React.Fragment>
        );
      })}
    </defs>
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
  /** Dot cell geometry. Defaults to `"square"` when chart mode is `"dither"`, else `"circle"`. */
  shape?: "circle" | "square";
}

/**
 * Custom Recharts `<Bar shape={<DotBarShape />} />` renderer that draws each
 * bar as a stacked matrix of discrete dots with unlit ghost dots behind it.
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
  const ctx = React.useContext(ChartContext);
  const resolvedShape = shape ?? (ctx?.mode === "dither" ? "square" : "circle");

  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0) {
    return null;
  }

  const barBottom = height >= 0 ? y + height : y;
  const barTop = height >= 0 ? y : y + height;
  const absHeight = Math.abs(height);

  const bgTop =
    showGhost && background && typeof background.y === "number" && Number.isFinite(background.y)
      ? Math.min(background.y, barTop)
      : barTop;
  const bgBottom =
    showGhost &&
    background &&
    typeof background.y === "number" &&
    typeof background.height === "number" &&
    Number.isFinite(background.y + background.height)
      ? Math.max(background.y + background.height, barBottom)
      : barBottom;

  const pitch = dotSize + dotGap;
  const cols = Math.max(1, Math.floor((width + dotGap) / pitch));
  const gridWidth = cols * dotSize + (cols - 1) * dotGap;
  const startX = x + (width - gridWidth) / 2;

  const totalSpan = Math.max(0, bgBottom - bgTop);
  const rows = Math.max(0, Math.floor((totalSpan + dotGap) / pitch));

  if (rows === 0) {
    return null;
  }

  const keyStr = typeof dataKey === "string" || typeof dataKey === "number" ? String(dataKey) : "";
  const litFill = color ?? resolveIndicatorColor(fill, keyStr, ctx?.config ?? {}) ?? stroke ?? "var(--primary)";
  const radius = dotSize / 2;

  const dots: React.ReactNode[] = [];
  for (let row = 0; row < rows; row++) {
    const cy = bgBottom - row * pitch - radius;
    const isLit = absHeight > 0 && cy >= barTop - 0.5 && cy <= barBottom + 0.5;
    if (!isLit && !showGhost) continue;

    for (let col = 0; col < cols; col++) {
      const cx = startX + col * pitch + radius;
      const key = `${row}-${col}`;
      if (resolvedShape === "square") {
        dots.push(
          <rect
            key={key}
            x={cx - radius}
            y={cy - radius}
            width={dotSize}
            height={dotSize}
            rx={0.5}
            fill={isLit ? litFill : "var(--muted-foreground)"}
            fillOpacity={isLit ? 1 : ghostOpacity}
          />,
        );
      } else {
        dots.push(
          <circle
            key={key}
            cx={cx}
            cy={cy}
            r={radius}
            fill={isLit ? litFill : "var(--muted-foreground)"}
            fillOpacity={isLit ? 1 : ghostOpacity}
          />,
        );
      }
    }
  }

  return <g data-slot="chart-dot-bar">{dots}</g>;
}

export type DotAreaProps = React.ComponentPropsWithoutRef<typeof RechartsPrimitive.Area> & {
  /** Override the `mode` from `ChartContainer`. */
  mode?: ChartMode;
};

/**
 * Mode-aware Recharts `<Area />` companion: automatically switches fill between
 * solid/tinted (`default`), dot-matrix (`dot`), and Bayer dither (`dither`).
 */
function DotArea({ mode: modeProp, dataKey, fill, stroke, fillOpacity, dot, activeDot, ...props }: DotAreaProps) {
  const ctx = React.useContext(ChartContext);
  const mode = modeProp ?? ctx?.mode ?? "default";
  const keyStr = typeof dataKey === "string" || typeof dataKey === "number" ? String(dataKey) : "";
  const seriesStroke = stroke ?? (keyStr ? `var(--color-${keyStr})` : undefined);
  const seriesFill = fill ?? (keyStr ? chartFill(keyStr, mode) : undefined);
  const resolvedOpacity = fillOpacity ?? (mode === "default" ? 0.2 : mode === "dot" ? 0.95 : 0.9);
  const resolvedDot =
    dot !== undefined ? dot : mode === "dot" && seriesStroke ? { r: 2.5, fill: seriesStroke, strokeWidth: 0 } : false;
  const resolvedActiveDot = activeDot !== undefined ? activeDot : { r: 4 };

  return (
    <RechartsPrimitive.Area
      dataKey={dataKey}
      fill={seriesFill}
      stroke={seriesStroke}
      fillOpacity={resolvedOpacity}
      dot={resolvedDot}
      activeDot={resolvedActiveDot}
      {...props}
    />
  );
}

const ChartTooltip = RechartsPrimitive.Tooltip;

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
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
  React.ComponentProps<"div"> & {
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
        "grid min-w-[8rem] items-start gap-1.5 rounded-(--overlay-radius) border border-border/50 bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-(--overlay-shadow) surface-overlay",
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
                          {typeof item.value === "number" ? item.value.toLocaleString() : String(item.value)}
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
    <div className={cn("flex items-center justify-center gap-4", verticalAlign === "top" ? "pb-3" : "pt-3", className)}>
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
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartPatternDefs,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  DotArea,
  DotBarShape,
  chartFill,
  useChart,
};
