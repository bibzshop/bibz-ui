"use client";

/**
 * Dot matrix — figures and charts drawn the way a departure board or a Nothing
 * Glyph panel would: dots on a fixed grid, unlit dots faintly there. One hue
 * (`currentColor`, the accent by default) for magnitude; brightness steps in
 * five levels like the dither. No floating tooltip: a chart writes what the
 * pointer is on into a `Readout` line.
 *
 *   <DotDigits text="42%" dot={5} />          a number, or a word, in 5×7 glyphs
 *   <DotBar value={7} max={10} />              a gauge
 *   <DotColumns columns={…} onHover={…} />     a histogram
 *   <DotHeatmap weeks={dotWeeks(from, to)} valueOf={…} onHover={…} />
 *
 * SVG: no canvas, nothing to pause. The dots of a chart are a few paths, not a
 * thousand circles, and pointing at one changes CSS, not the drawing.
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
  ":": ["0", "0", "1", "0", "1", "0", "0"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "'": ["1", "1", "0", "0", "0", "0", "0"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
};

/** A disc, as a piece of a path: a thousand of them are one element. */
const disc = (cx: number, cy: number, r: number) =>
  `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`;

/** A lamp changes at the style's own pace: at once in one, with a glow in another. */
const LAMP = "transition-opacity duration-base ease-standard motion-reduced:transition-none";

/** The lamps a text lights, as `column * 7 + row`, and how many columns it takes. */
function lamps(text: string): { lit: Set<number>; cols: number } {
  const lit = new Set<number>();
  let col = 0;
  for (const ch of text.toUpperCase()) {
    const g = GLYPHS[ch];
    if (!g) continue;
    g.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) if (row[x] === "1") lit.add((col + x) * 7 + y);
    });
    col += (g[0]?.length ?? 0) + 1;
  }
  return { lit, cols: Math.max(1, col - 1) };
}

/** A number or a word in 5×7 dot-matrix glyphs (`A–Z`, digits, `, . : - + % / $ '`). `currentColor` lights the dots; a new text turns only the lamps that change. */
export const DotDigits = React.memo(function DotDigits({
  text,
  dot = 4,
  length,
  className,
  style,
}: {
  readonly text: string;
  /** Pitch of one cell in px. */
  readonly dot?: number;
  /** Columns of lamps the board always has, whatever the text. Default: as many as the text needs. */
  readonly length?: number | undefined;
  readonly className?: string;
  readonly style?: React.CSSProperties | undefined;
}) {
  // What the board showed before: the lamps are three paths (staying, coming,
  // leaving), so a turn animates two elements however many dots change.
  const [board, setBoard] = React.useState({ text, before: text });
  if (board.text !== text) setBoard({ text, before: board.text });
  const now = lamps(text);
  const before = board.before === text ? now.lit : lamps(board.before).lit;
  const cols = length ?? now.cols;
  const draw = (keep: (i: number) => boolean) => {
    let path = "";
    for (let i = 0; i < cols * 7; i++)
      if (keep(i)) path += disc((Math.floor(i / 7) + 0.5) * dot, ((i % 7) + 0.5) * dot, dot * 0.38);
    return path;
  };
  return (
    <svg
      aria-hidden
      className={cn("shrink-0", className)}
      style={style}
      width={cols * dot}
      height={7 * dot}
      viewBox={`0 0 ${cols * dot} ${7 * dot}`}
      fill="currentColor"
    >
      <path d={draw((i) => !now.lit.has(i))} opacity={0.08} />
      <path d={draw((i) => now.lit.has(i) && before.has(i))} />
      <path
        key={`on-${text}`}
        d={draw((i) => now.lit.has(i) && !before.has(i))}
        className={cn(LAMP, "starting:opacity-0")}
      />
      <path
        key={`off-${text}`}
        d={draw((i) => !now.lit.has(i) && before.has(i))}
        className={cn(LAMP, "opacity-0 starting:opacity-100")}
      />
    </svg>
  );
});

/** The line under a chart that says what the pointer is on. */
export function Readout({ children, className }: { readonly children: React.ReactNode; readonly className?: string }) {
  return (
    <p aria-live="polite" className={cn("min-h-5 truncate text-sm text-muted-foreground tabular-nums", className)}>
      {children}
    </p>
  );
}

/** A section: a quiet line, a title, then the chart. */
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
    <section
      className={cn(
        "relative min-w-0 rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow) surface-raised",
        className,
      )}
    >
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {kicker ? <p className="mb-0.5 text-xs text-muted-foreground">{kicker}</p> : null}
          <h2 className="text-lg type-display">{title}</h2>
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
          r={dot * 0.38}
          fill="currentColor"
          className={LAMP}
          // The lamps light one after the other, from the last value to the new one.
          style={{ transitionDelay: `calc(${i} * var(--motion-stagger, 30ms) * 0.4)` }}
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
export const DotColumns = React.memo(function DotColumns({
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
  return (
    <div className={cn("w-full", className)} style={{ maxWidth: columns.length * maxPitch }}>
      <svg
        role="img"
        aria-label={columns.map((c) => c.detail).join(" · ")}
        viewBox={`0 0 ${width} ${height}`}
        className="group/columns block h-auto w-full text-primary"
        onPointerLeave={() => onHover(null)}
      >
        {columns.map((c, x) => {
          const lit = c.value <= 0 ? 0 : Math.max(1, Math.round((c.value / max) * rows));
          const stack = (from: number, to: number) =>
            Array.from({ length: to - from }, (_, i) =>
              disc((x + 0.5) * pitch, (from + i + 0.5) * pitch, pitch * 0.36),
            ).join("");
          return (
            <g key={`${c.label}-${x}`} className="group/column" onPointerEnter={() => onHover(c)}>
              <rect x={x * pitch} y={0} width={pitch} height={height} fill="transparent" />
              <path d={stack(0, rows - lit)} fill="currentColor" opacity={0.08} />
              <path
                d={stack(rows - lit, rows)}
                fill="currentColor"
                className="transition-opacity duration-fast group-hover/columns:opacity-35 group-hover/column:opacity-100!"
              />
            </g>
          );
        })}
      </svg>
      {/* HTML, not SVG text: the drawing scales with the card, the labels do not. */}
      <div aria-hidden className="mt-2 flex text-2xs text-muted-foreground tabular-nums">
        {columns.map((c, x) => (
          <span key={`${c.label}-${x}`} className="flex w-0 flex-1 justify-center whitespace-nowrap">
            {x % labelEvery === 0 ? c.label : null}
          </span>
        ))}
      </div>
    </div>
  );
});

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
export const DotHeatmap = React.memo(function DotHeatmap({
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
  const ring = React.useRef<SVGCircleElement>(null);
  const on = React.useRef<string | null>(null);
  let maxCount = 0;
  for (const w of weeks) for (const d of w) if (d) maxCount = Math.max(maxCount, valueOf(d));
  const left = 16;
  const top = 16;
  const width = left + weeks.length * pitch;
  const height = top + 7 * pitch;

  // One path per level: a year is five elements, and the pointer finds its day by arithmetic.
  const levels = DOT_LEVEL_OPACITY.map(() => "");
  weeks.forEach((w, x) => {
    w.forEach((d, y) => {
      if (!d) return;
      const level = dotLevel(valueOf(d), maxCount);
      levels[level] += disc(left + (x + 0.5) * pitch, top + (y + 0.5) * pitch, pitch * LEVEL_RADIUS[level]!);
    });
  });
  const point = (day: string | null, x: number, y: number) => {
    if (day === on.current) return;
    on.current = day;
    ring.current?.setAttribute("visibility", day ? "visible" : "hidden");
    ring.current?.setAttribute("transform", `translate(${left + (x + 0.5) * pitch} ${top + (y + 0.5) * pitch})`);
    onHover(day);
  };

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
        className="block text-primary"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const x = Math.floor((event.clientX - box.left - left) / pitch);
          const y = Math.floor((event.clientY - box.top - top) / pitch);
          point(weeks[x]?.[y] ?? null, x, y);
        }}
        onPointerLeave={() => point(null, 0, 0)}
      >
        {labels.map((l) => (
          <text key={`${l.x}-${l.text}`} x={l.x} y={10} className="fill-muted-foreground text-2xs">
            {l.text}
          </text>
        ))}
        {weekdays.map((d, i) =>
          i % 2 === 0 ? (
            <text key={`wd-${i}`} x={0} y={top + i * pitch + pitch * 0.7} className="fill-muted-foreground text-2xs">
              {d}
            </text>
          ) : null,
        )}
        {levels.map((d, level) => (
          <path key={level} d={d} fill="currentColor" opacity={DOT_LEVEL_OPACITY[level]} />
        ))}
        <circle
          ref={ring}
          r={pitch * 0.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          visibility="hidden"
          className="text-foreground"
        />
      </svg>
    </div>
  );
});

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
    <span className="inline-flex items-center gap-2 text-2xs text-muted-foreground">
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
