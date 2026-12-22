"use client";

/**
 * Dot matrix — figures and charts drawn the way a departure board or a Nothing
 * Glyph panel would: dots on a fixed grid, unlit dots faintly there. One hue
 * (`currentColor`, the accent by default) for magnitude; brightness steps in
 * five levels like the dither. No floating tooltip: a chart writes what the
 * pointer is on into a `Readout` line. Copied from Myne
 * (`components/visual/dot-matrix.tsx`).
 *
 *   <DotDigits text="42%" dot={5} />          a number in 5×7 glyphs
 *   <DotBar value={7} max={10} />              a gauge
 *   <DotColumns columns={…} onHover={…} />     a histogram
 *   <DotHeatmap weeks={dotWeeks(from, to)} valueOf={…} onHover={…} />
 *
 * Static SVG: no canvas, nothing to pause.
 */
import * as React from "react";

import { useScrollFocus } from "@/registry/base/lib/scroll-focus";
import { cn } from "@/registry/core/lib/utils";

/** Unlit dot, then the four lit levels. */
export const DOT_LEVEL_OPACITY = [0.1, 0.35, 0.55, 0.78, 1] as const;
const LEVEL_RADIUS = [0.22, 0.3, 0.34, 0.38, 0.42] as const;

/** 0–4 — a dot's brightness, quantised like the dither's levels. */
export const dotLevel = (count: number, maxCount: number): number =>
  count <= 0 ? 0 : maxCount <= 1 ? 4 : Math.min(4, 1 + Math.floor((3 * (count - 1)) / (maxCount - 1) + 0.0001));

const GLYPHS: Record<string, readonly string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ",": ["00", "00", "00", "00", "00", "01", "10"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
};

/** A number in 5×7 dot-matrix glyphs. `currentColor` lights the dots. */
export function DotDigits({
  text,
  dot = 4,
  className,
  style,
}: {
  readonly text: string;
  /** Pitch of one cell in px. */
  readonly dot?: number;
  readonly className?: string;
  readonly style?: React.CSSProperties | undefined;
}) {
  const cells: { x: number; y: number; on: boolean }[] = [];
  let col = 0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) continue;
    const w = g[0]!.length;
    for (let y = 0; y < 7; y += 1) for (let x = 0; x < w; x += 1) cells.push({ x: col + x, y, on: g[y]![x] === "1" });
    col += w + 1;
  }
  const cols = Math.max(1, col - 1);
  return (
    <svg
      aria-hidden
      className={cn("shrink-0", className)}
      style={style}
      width={cols * dot}
      height={7 * dot}
      viewBox={`0 0 ${cols * dot} ${7 * dot}`}
    >
      {cells.map((c) => (
        <circle
          key={`${c.x}-${c.y}`}
          cx={c.x * dot + dot / 2}
          cy={c.y * dot + dot / 2}
          r={dot * 0.36}
          fill="currentColor"
          opacity={c.on ? 1 : 0.08}
        />
      ))}
    </svg>
  );
}

/** The line under a chart that says what the pointer is on. */
export function Readout({ children, className }: { readonly children: React.ReactNode; readonly className?: string }) {
  return (
    <p
      aria-live="polite"
      className={cn("min-h-5 truncate font-mono text-xs tracking-tight text-muted-foreground tabular-nums", className)}
    >
      {children}
    </p>
  );
}

/** A section: a small caps kicker, a title, then the chart. */
export function StatCard({
  kicker,
  title,
  aside,
  className,
  children,
}: {
  readonly kicker?: string;
  readonly title: React.ReactNode;
  readonly aside?: React.ReactNode;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className={cn("relative min-w-0 rounded-xl border bg-card/40 surface-card p-4 md:p-5", className)}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {kicker ? <p className="text-primary font-mono text-2xs tracking-[0.18em] uppercase">{kicker}</p> : null}
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** A horizontal gauge of `cells` dots, lit in proportion. */
export function DotBar({
  value,
  max,
  cells = 24,
  dot = 8,
  className,
}: {
  readonly value: number;
  readonly max: number;
  readonly cells?: number;
  readonly dot?: number;
  readonly className?: string;
}) {
  const lit = max <= 0 ? 0 : Math.max(value > 0 ? 1 : 0, Math.round((value / max) * cells));
  return (
    <svg
      aria-hidden
      width={cells * dot}
      height={dot}
      viewBox={`0 0 ${cells * dot} ${dot}`}
      preserveAspectRatio="xMinYMid meet"
      className={cn("text-primary block max-w-full", className)}
    >
      {Array.from({ length: cells }, (_, i) => (
        <circle
          key={i}
          cx={i * dot + dot / 2}
          cy={dot / 2}
          r={dot * 0.36}
          fill="currentColor"
          opacity={i < lit ? 1 : 0.1}
        />
      ))}
    </svg>
  );
}

export interface DotColumn {
  readonly label: string;
  readonly value: number;
  /** What the readout says when this column is hovered. */
  readonly detail: string;
}

/**
 * Vertical stacks of dots — a histogram on the dot grid. The tallest column
 * fills `rows`; the others light their share, bottom-up. Stretches to width.
 */
export function DotColumns({
  columns,
  rows = 10,
  onHover,
  labelEvery = 1,
  maxPitch = 22,
  className,
}: {
  readonly columns: readonly DotColumn[];
  readonly rows?: number;
  readonly onHover: (c: DotColumn | null) => void;
  /** Label one column in N (many buckets would collide). */
  readonly labelEvery?: number;
  /**
   * Largest on-screen column pitch, in px. The chart stretches to its width,
   * so without a cap three columns would blow each dot up to a third of the
   * card.
   */
  readonly maxPitch?: number;
  readonly className?: string;
}) {
  const max = Math.max(1, ...columns.map((c) => c.value));
  const pitch = 10;
  const width = columns.length * pitch;
  const height = rows * pitch;
  const [hover, setHover] = React.useState<number | null>(null);
  return (
    <div className={cn("w-full", className)} style={{ maxWidth: columns.length * maxPitch }}>
      <svg
        role="img"
        aria-label={columns.map((c) => c.detail).join(" · ")}
        viewBox={`0 0 ${width} ${height}`}
        className="text-primary block h-auto w-full"
        onPointerLeave={() => {
          setHover(null);
          onHover(null);
        }}
      >
        {columns.map((c, x) => {
          const lit = c.value <= 0 ? 0 : Math.max(1, Math.round((c.value / max) * rows));
          return (
            <g
              key={`${c.label}-${x}`}
              onPointerEnter={() => {
                setHover(x);
                onHover(c);
              }}
            >
              <rect x={x * pitch} y={0} width={pitch} height={height} fill="transparent" />
              {Array.from({ length: rows }, (_, y) => {
                const on = rows - y <= lit;
                return (
                  <circle
                    key={y}
                    cx={x * pitch + pitch / 2}
                    cy={y * pitch + pitch / 2}
                    r={pitch * 0.34}
                    fill="currentColor"
                    opacity={on ? (hover === null || hover === x ? 1 : 0.45) : 0.08}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      {/* HTML, not SVG text: the drawing scales with the card, the labels do not. */}
      <div aria-hidden className="mt-1 flex font-mono text-2xs text-muted-foreground tabular-nums">
        {columns.map((c, x) => (
          <span
            key={`${c.label}-${x}`}
            className={cn("flex w-0 flex-1 justify-center whitespace-nowrap", hover === x && "text-foreground")}
          >
            {x % labelEvery === 0 ? c.label : null}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Short month names (Jan…) and narrow weekday letters (Monday first) for `locale`. */
function calendarNames(locale: string) {
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  return {
    months: Array.from({ length: 12 }, (_, m) => month.format(Date.UTC(2024, m, 15))),
    // 2024-01-01 was a Monday.
    weekdays: Array.from({ length: 7 }, (_, d) => weekday.format(Date.UTC(2024, 0, 1 + d))),
  };
}

/**
 * A calendar: one dot per day (ISO `YYYY-MM-DD`), a column per week, Monday on
 * top. A dot grows and brightens with `valueOf(day)`.
 */
export function DotHeatmap({
  weeks,
  // biome-ignore lint/suspicious/noShadowRestrictedNames: the prop's public name.
  valueOf,
  onHover,
  pitch = 13,
  label = "Calendar",
  locale = "en",
}: {
  readonly weeks: readonly (readonly (string | null)[])[];
  readonly valueOf: (date: string) => number;
  readonly onHover: (date: string | null) => void;
  /** Cell size in px. */
  readonly pitch?: number;
  readonly label?: string;
  /** BCP 47 locale of the month and weekday labels. */
  readonly locale?: string;
}) {
  const { months, weekdays } = React.useMemo(() => calendarNames(locale), [locale]);
  const scroller = useScrollFocus<HTMLDivElement>();
  const maxCount = React.useMemo(() => {
    let m = 0;
    for (const w of weeks) for (const d of w) if (d) m = Math.max(m, valueOf(d));
    return m;
  }, [weeks, valueOf]);
  const left = 16;
  const top = 16;
  const width = left + weeks.length * pitch;
  const height = top + 7 * pitch;

  const labels: { x: number; text: string }[] = [];
  weeks.forEach((w, i) => {
    const first = w.find((d) => d?.endsWith("-01"));
    if (first)
      labels.push({
        x: left + i * pitch,
        text: months[Number(first.slice(5, 7)) - 1]!,
      });
  });

  return (
    <div
      ref={scroller}
      className="-mx-1 overflow-x-auto rounded-sm px-1 pb-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <svg
        role="img"
        aria-label={label}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="text-primary block"
        onPointerLeave={() => onHover(null)}
      >
        {labels.map((l) => (
          <text key={`${l.x}-${l.text}`} x={l.x} y={10} className="fill-muted-foreground font-mono text-2xs">
            {l.text}
          </text>
        ))}
        {weekdays.map((d, i) =>
          i % 2 === 0 ? (
            <text
              key={`wd-${i}`}
              x={0}
              y={top + i * pitch + pitch * 0.7}
              className="fill-muted-foreground font-mono text-2xs"
            >
              {d}
            </text>
          ) : null,
        )}
        {weeks.map((w, x) =>
          w.map((d, y) => {
            if (!d) return null;
            const lv = dotLevel(valueOf(d), maxCount);
            const cx = left + x * pitch + pitch / 2;
            const cy = top + y * pitch + pitch / 2;
            return (
              <g key={d} onPointerEnter={() => onHover(d)}>
                <rect x={cx - pitch / 2} y={cy - pitch / 2} width={pitch} height={pitch} fill="transparent" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={pitch * LEVEL_RADIUS[lv]!}
                  fill="currentColor"
                  opacity={DOT_LEVEL_OPACITY[lv]}
                />
              </g>
            );
          }),
        )}
      </svg>
    </div>
  );
}

/** A heatmap's key: less → more, in the same dots. */
export function DotLegend({
  pitch = 11,
  less = "Less",
  more = "More",
}: {
  readonly pitch?: number;
  readonly less?: string;
  readonly more?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-2xs text-muted-foreground">
      {less}
      <svg aria-hidden width={5 * pitch} height={pitch} className="text-primary">
        {DOT_LEVEL_OPACITY.map((o, i) => (
          <circle
            key={i}
            cx={i * pitch + pitch / 2}
            cy={pitch / 2}
            r={pitch * LEVEL_RADIUS[i]!}
            fill="currentColor"
            opacity={o}
          />
        ))}
      </svg>
      {more}
    </span>
  );
}

/**
 * Monday-first weeks covering `[from, to]` (ISO days), padded with `null`
 * outside the range — the grid `DotHeatmap` draws.
 */
export function dotWeeks(from: string, to: string): (string | null)[][] {
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const start = day(from);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  const end = day(to);
  const weeks: (string | null)[][] = [];
  for (const d = start; d <= end; ) {
    const week: (string | null)[] = [];
    for (let i = 0; i < 7; i += 1) {
      const s = iso(d);
      week.push(s < from || s > to ? null : s);
      d.setUTCDate(d.getUTCDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}
