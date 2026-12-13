"use client";

/**
 * DotMeter — an animated dot-matrix quota and multi-goal meter where dots pour
 * in like grains with staggered spring/opacity timing.
 *
 *   // Single value
 *   <DotMeter value={72} max={100} label="Compute quota" tone="auto" />
 *
 *   // Multi-goal stack
 *   <DotMeter items={goals} columns={24} />
 *
 *   // Composable
 *   <DotMeter value={64} max={100} label="Storage">
 *     <DotMeterHeader />
 *     <DotMeterGrid />
 *     <DotMeterReadout />
 *   </DotMeter>
 *
 * Uses `motion/react` with `useMotionPreset()` and pure theme tokens.
 */
import * as React from "react";
import { motion } from "motion/react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export type DotMeterTone =
  | "auto"
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";

export type DotMeterSize = "sm" | "default" | "lg";

export interface DotMeterItem {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly tone?: DotMeterTone | undefined;
  readonly detail?: string | undefined;
}

export interface DotMeterHoverState {
  readonly item: DotMeterItem;
  readonly col: number;
  readonly columns: number;
  readonly percent: number;
}

const TONE_COLOR: Record<Exclude<DotMeterTone, "auto">, string> = {
  primary: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  destructive: "var(--destructive)",
  "chart-1": "var(--chart-1)",
  "chart-2": "var(--chart-2)",
  "chart-3": "var(--chart-3)",
  "chart-4": "var(--chart-4)",
  "chart-5": "var(--chart-5)",
};

const SIZE_SPECS: Record<DotMeterSize, { readonly dot: number; readonly gap: number }> = {
  sm: { dot: 5, gap: 3 },
  default: { dot: 7, gap: 4 },
  lg: { dot: 9, gap: 5 },
};

function clamp01(n: number): number {
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
}

function resolveTone(tone: DotMeterTone | undefined, ratio: number): Exclude<DotMeterTone, "auto"> {
  if (!tone || tone === "auto") {
    if (ratio >= 0.9) return "destructive";
    if (ratio >= 0.72) return "warning";
    return "success";
  }
  return tone;
}

interface DotMeterContextValue {
  readonly items: readonly DotMeterItem[];
  readonly isMulti: boolean;
  readonly label: string | undefined;
  readonly columns: number;
  readonly rows: number;
  readonly size: DotMeterSize;
  readonly animated: boolean;
  readonly hovered: DotMeterHoverState | null;
  readonly setHovered: React.Dispatch<React.SetStateAction<DotMeterHoverState | null>>;
}

const DotMeterContext = React.createContext<DotMeterContextValue | null>(null);

function useDotMeter(): DotMeterContextValue {
  const ctx = React.useContext(DotMeterContext);
  if (!ctx) {
    throw new Error("DotMeter sub-components must be used within <DotMeter>.");
  }
  return ctx;
}

export interface DotMeterHeaderProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** Override the header label. */
  readonly title?: React.ReactNode;
  /** Optional trailing element (defaults to aggregate percentage / fraction). */
  readonly aside?: React.ReactNode;
}

export function DotMeterHeader({ title, aside, className, children, ...props }: DotMeterHeaderProps) {
  const { items, isMulti, label } = useDotMeter();
  const primary = items[0];

  const defaultTitle = title ?? label ?? (isMulti ? `${items.length} goals` : (primary?.label ?? "Quota"));
  const defaultAside = React.useMemo(() => {
    if (aside !== undefined) return aside;
    if (!isMulti && primary) {
      const pct = Math.round(clamp01(primary.max > 0 ? primary.value / primary.max : 0) * 100);
      return (
        <span className="font-mono text-xs font-medium text-foreground tabular-nums">
          {pct}%
          <span className="ml-1.5 text-muted-foreground">
            ({primary.value}/{primary.max})
          </span>
        </span>
      );
    }
    if (isMulti && items.length > 0) {
      const avg = Math.round(
        (items.reduce((acc, it) => acc + clamp01(it.max > 0 ? it.value / it.max : 0), 0) / items.length) * 100,
      );
      return <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">{avg}% avg</span>;
    }
    return null;
  }, [aside, isMulti, primary, items]);

  return (
    <div data-slot="dot-meter-header" className={cn("flex items-baseline justify-between gap-3", className)} {...props}>
      {children ?? (
        <>
          <span className="truncate text-sm font-medium text-foreground">{defaultTitle}</span>
          {defaultAside}
        </>
      )}
    </div>
  );
}

interface DotBandProps {
  readonly item: DotMeterItem;
  readonly columns: number;
  readonly rows: number;
  readonly size: DotMeterSize;
  readonly animated: boolean;
  readonly bandIndex: number;
  readonly showLabel: boolean;
  readonly isActiveBand: boolean;
  readonly hoveredCol: number | null;
  readonly onHover: (state: DotMeterHoverState | null) => void;
}

function DotBand({
  item,
  columns,
  rows,
  size,
  animated,
  bandIndex,
  showLabel,
  isActiveBand,
  hoveredCol,
  onHover,
}: DotBandProps) {
  const preset = useMotionPreset();
  const ratio = clamp01(item.max > 0 ? item.value / item.max : 0);
  const resolvedTone = resolveTone(item.tone, ratio);
  const toneColor = TONE_COLOR[resolvedTone];
  const totalCells = columns * rows;
  const litCount = Math.round(ratio * totalCells);
  const percent = Math.round(ratio * 100);
  const { dot, gap } = SIZE_SPECS[size];
  const shouldAnimate = animated && !preset.reduced;

  // Spread grain-pour stagger evenly across lit cells, capped at ~0.55s per band.
  const maxDelay = Math.min(0.55, Math.max(0.18, litCount * 0.008));
  const bandOffset = bandIndex * 0.08;

  return (
    <div
      data-slot="dot-meter-band"
      data-tone={resolvedTone}
      data-active={isActiveBand ? "true" : "false"}
      className="flex flex-col gap-1.5"
      onPointerLeave={() => onHover(null)}
    >
      {showLabel ? (
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
            <span
              aria-hidden
              className="inline-block size-2 shrink-0 rounded-full"
              style={{ backgroundColor: toneColor }}
            />
            <span className="truncate">{item.label}</span>
          </span>
          <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
            {item.value}/{item.max} · {percent}%
          </span>
        </div>
      ) : null}

      <div
        role="meter"
        aria-label={item.label}
        aria-valuemin={0}
        aria-valuemax={item.max}
        aria-valuenow={item.value}
        className="grid w-full"
        style={{
          maxWidth: columns * dot + (columns - 1) * gap,
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gap: `${gap}px`,
        }}
      >
        {Array.from({ length: rows }, (_, row) =>
          Array.from({ length: columns }, (__, col) => {
            // Fill left-to-right, settling bottom-to-top within each column like poured grains.
            const fillIndex = col * rows + (rows - 1 - row);
            const lit = fillIndex < litCount;
            const isFrontier = lit && fillIndex >= Math.max(0, litCount - rows);
            const isColHovered = hoveredCol === col;
            const delay = lit && litCount > 0 ? bandOffset + (fillIndex / Math.max(1, litCount)) * maxDelay : 0;

            return (
              <motion.span
                key={`${row}-${col}`}
                data-lit={lit ? "true" : "false"}
                initial={shouldAnimate && lit ? { opacity: 0.12, scale: 0.35, y: -3 } : false}
                animate={{
                  opacity: lit ? (isFrontier ? 1 : 0.88) : isColHovered ? 0.35 : 0.16,
                  scale: isColHovered ? 1.24 : 1,
                  y: 0,
                }}
                transition={
                  shouldAnimate && lit
                    ? {
                        ...preset.spring.snappy,
                        delay,
                      }
                    : preset.transition.fast
                }
                onPointerEnter={() => onHover({ item, col, columns, percent })}
                className="block aspect-square w-full rounded-full"
                style={{
                  maxWidth: dot,
                  maxHeight: dot,
                  backgroundColor: lit ? toneColor : "var(--foreground)",
                  boxShadow:
                    lit && (isFrontier || isColHovered)
                      ? `0 0 ${dot * 1.4}px color-mix(in oklab, ${toneColor} 55%, transparent)`
                      : undefined,
                }}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}

export interface DotMeterGridProps extends React.ComponentProps<"div"> {}

export function DotMeterGrid({ className, ...props }: DotMeterGridProps) {
  const { items, isMulti, columns, rows, size, animated, hovered, setHovered } = useDotMeter();

  return (
    <div
      data-slot="dot-meter-grid"
      className={cn("flex flex-col", isMulti ? "gap-3.5" : "gap-2", className)}
      {...props}
    >
      {items.map((item, idx) => (
        <DotBand
          key={item.id}
          item={item}
          columns={columns}
          rows={rows}
          size={size}
          animated={animated}
          bandIndex={idx}
          showLabel={isMulti}
          isActiveBand={hovered?.item.id === item.id}
          hoveredCol={hovered?.item.id === item.id ? hovered.col : null}
          onHover={setHovered}
        />
      ))}
    </div>
  );
}

export interface DotMeterReadoutProps extends Omit<React.ComponentProps<"p">, "children"> {
  readonly children?: React.ReactNode | ((hovered: DotMeterHoverState | null) => React.ReactNode);
  /** Fallback text shown when no dot is hovered. */
  readonly idleText?: React.ReactNode;
}

export function DotMeterReadout({ children, idleText, className, ...props }: DotMeterReadoutProps) {
  const { hovered, items, isMulti } = useDotMeter();

  const renderContent = () => {
    if (typeof children === "function") return children(hovered);
    if (children !== undefined) return children;
    if (hovered) {
      const colPct = Math.round(((hovered.col + 1) / hovered.columns) * 100);
      return (
        <>
          <span className="font-medium text-foreground">{hovered.item.label}</span>
          <span>
            {" "}
            · {hovered.item.value}/{hovered.item.max} ({hovered.percent}%)
          </span>
          {hovered.item.detail ? <span> · {hovered.item.detail}</span> : <span> · col {colPct}%</span>}
        </>
      );
    }
    if (idleText !== undefined) return idleText;
    if (!isMulti && items[0]?.detail) return items[0].detail;
    return "Hover the matrix to inspect";
  };

  return (
    <p
      data-slot="dot-meter-readout"
      aria-live="polite"
      className={cn("min-h-4 truncate font-mono text-xs text-muted-foreground tabular-nums", className)}
      {...props}
    >
      {renderContent()}
    </p>
  );
}

const COMPOSABLE_PARTS = new Set<unknown>([DotMeterHeader, DotMeterGrid, DotMeterReadout]);

function hasComposablePart(children: React.ReactNode, depth = 0): boolean {
  if (depth > 3) return false;
  let found = false;
  React.Children.forEach(children, (child) => {
    if (found || !React.isValidElement(child)) return;
    if (COMPOSABLE_PARTS.has(child.type)) {
      found = true;
      return;
    }
    const nested = (child.props as { children?: React.ReactNode } | null)?.children;
    if (nested && hasComposablePart(nested, depth + 1)) {
      found = true;
    }
  });
  return found;
}

export interface DotMeterProps extends React.ComponentProps<"div"> {
  /** Single-meter value (ignored when `items` is provided). */
  readonly value?: number | undefined;
  /** Single-meter maximum (ignored when `items` is provided). Default `100`. */
  readonly max?: number | undefined;
  /** Single-meter tone or `"auto"` for threshold coloring. Default `"primary"`. */
  readonly tone?: DotMeterTone | undefined;
  /** Optional header label. */
  readonly label?: string | undefined;
  /** Optional idle detail text for single-meter mode. */
  readonly detail?: string | undefined;
  /** Multi-goal stack: each item renders its own labeled dot-matrix band. */
  readonly items?: readonly DotMeterItem[] | undefined;
  /** Number of dot columns per band. Default `24`. */
  readonly columns?: number | undefined;
  /** Number of dot rows per band. Default `4` (single) or `2` (multi-goal). */
  readonly rows?: number | undefined;
  /** Dot scale preset. Default `"default"`. */
  readonly size?: DotMeterSize | undefined;
  /** Pour-in grain stagger animation. Default `true`. */
  readonly animated?: boolean | undefined;
}

export function DotMeter({
  value = 0,
  max = 100,
  tone = "primary",
  label,
  detail,
  items: itemsProp,
  columns = 24,
  rows: rowsProp,
  size = "default",
  animated = true,
  className,
  children,
  ...props
}: DotMeterProps) {
  const [hovered, setHovered] = React.useState<DotMeterHoverState | null>(null);
  const isMulti = Array.isArray(itemsProp) && itemsProp.length > 0;
  const rows = rowsProp ?? (isMulti ? 2 : 4);

  const items = React.useMemo<readonly DotMeterItem[]>(() => {
    if (isMulti && itemsProp) return itemsProp;
    return [
      {
        id: "default",
        label: label ?? "Quota",
        value,
        max,
        tone,
        detail,
      },
    ];
  }, [isMulti, itemsProp, label, value, max, tone, detail]);

  const composable = hasComposablePart(children);

  const ctx = React.useMemo<DotMeterContextValue>(
    () => ({
      items,
      isMulti,
      label,
      columns: Math.max(4, Math.min(64, Math.round(columns))),
      rows: Math.max(1, Math.min(12, Math.round(rows))),
      size,
      animated,
      hovered,
      setHovered,
    }),
    [items, isMulti, label, columns, rows, size, animated, hovered],
  );

  return (
    <DotMeterContext.Provider value={ctx}>
      <div
        data-slot="dot-meter"
        data-size={size}
        data-mode={isMulti ? "multi" : "single"}
        className={cn(
          "flex flex-col gap-3 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-4 shadow-(--card-shadow)",
          className,
        )}
        {...props}
      >
        {composable ? (
          children
        ) : (
          <>
            <DotMeterHeader />
            <DotMeterGrid />
            <DotMeterReadout />
          </>
        )}
      </div>
    </DotMeterContext.Provider>
  );
}
