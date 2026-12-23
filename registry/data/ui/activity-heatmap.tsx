"use client";
/**
 * ActivityHeatmap — a contribution calendar that fills its card: the cells are
 * grid tracks (`1fr`), so the calendar takes the width of its container and,
 * when the card is given a height, the height too. On a narrow card it keeps
 * the most recent weeks that fit. Cells reveal as a wave on first view, and
 * the header is the readout: hover or focus a day and it names the date, rolls
 * the count and compares it with the average active day. Intensity levels mix
 * `--chart-1` (or `color`) into the background, or draw it with more and more
 * marks when the page has a render (`mode` to choose it here).
 *
 *   <ActivityHeatmap data={days} mode="dither" onSelectDate={(d) => ...} />
 */

import * as React from "react";
import { ArrowUp, Flame } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { type FillMark, type FillMode, fillMask, useFillInk, useFillMode } from "@/registry/data/lib/effect-fill";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

export interface ActivityHeatmapDay {
  /** ISO date string (`YYYY-MM-DD`). */
  date: string;
  /** Numeric activity count for this day. */
  count: number;
  /** Optional custom description shown in the readout. */
  label?: string;
}

export interface ActivityHeatmapProps extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  /** Daily activity records. Missing dates inside the calendar window default to count 0. */
  data: readonly ActivityHeatmapDay[];
  /** Cell shape: crisp rounded square or circular dot matrix. Default `"square"`. */
  shape?: "square" | "dot";
  /** Cell fill: flat, or a render's marks. Default: the page's render. */
  mode?: FillMode;
  /** Material effect modifier (drives `mode` when `mode` is omitted). Default `"inherit"`. */
  effect?: EffectProp;
  /** CSS colour the levels are mixed from. Default `var(--chart-1)`. */
  color?: string;
  /** Minimum cell pitch, px, used to decide how many weeks fit. Default 12. */
  minCell?: number;
  /** Maximum number of weeks to render when `startDate` is omitted. Default 26. */
  weeks?: number;
  /** Explicit inclusive start date (`YYYY-MM-DD`). */
  startDate?: string;
  /** Explicit inclusive end date (`YYYY-MM-DD`). Defaults to the latest date in `data`. */
  endDate?: string;
  /** First day of week: `0` for Sunday, `1` for Monday. Default `1`. */
  weekStartsOn?: 0 | 1;
  /** BCP 47 locale tag for month, weekday, and readout date formatting. Default `"en-US"`. */
  locale?: string;
  /** Title of the readout when no day is inspected. Default `"Activity"`. */
  title?: React.ReactNode;
  /** Show the readout header (total, streaks). Default true. */
  showSummary?: boolean;
  /** Show the `Less … More` intensity legend. Default true. */
  showLegend?: boolean;
  /** Show locale-aware month labels along the top edge. Default true. */
  showMonthLabels?: boolean;
  /** Show locale-aware weekday labels along the left edge. Default true. */
  showWeekdayLabels?: boolean;
  /** Currently selected ISO date (`YYYY-MM-DD`). */
  selectedDate?: string | null;
  /** Formats a count for screen readers and the compact readout. */
  formatCount?: (count: number) => string;
  /** Labels for the legend endpoints and the streak stats. */
  legendLabels?: { less?: string; more?: string; streak?: string; best?: string; activeDays?: string };
  /** Accessible name for the calendar grid. */
  label?: string;
  onSelectDate?: (day: ActivityHeatmapDay) => void;
}

const LEVEL_MIX = [0, 24, 46, 72, 100] as const;
const LEVEL_DENSITY = [0, 0.2, 0.45, 0.72, 1] as const;
const LABEL_COL = 30;
const MONTH_ROW = 16;
const REVEAL_MS = 900;

/** The mask of each level, once on the root: a year of cells shares four images. */
function levelMasks(mode: FillMark, ink: number): React.CSSProperties | undefined {
  if (mode === "default") return undefined;
  return Object.fromEntries(
    LEVEL_DENSITY.slice(1).map((density, i) => [
      `--hm-${i + 1}`,
      fillMask(mode, { density, ink, cell: true, tint: 0.08 + i * 0.04 }),
    ]),
  ) as React.CSSProperties;
}

function levelStyle(color: string, level: number, mode: FillMark): React.CSSProperties {
  if (level === 0) {
    return { backgroundColor: "color-mix(in oklab, var(--color-muted) 70%, transparent)" };
  }
  if (mode === "default") {
    return {
      backgroundColor: `color-mix(in oklab, ${color} ${LEVEL_MIX[level]}%, var(--color-background))`,
    };
  }
  return { backgroundColor: color, mask: `var(--hm-${level})` };
}

function parseIsoUtc(iso: string): Date {
  const [y = 2025, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

function toIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysUtc(date: Date, delta: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}

interface CalendarCell {
  iso: string;
  date: Date;
  count: number;
  label?: string;
  level: 0 | 1 | 2 | 3 | 4;
  weekIndex: number;
  dayIndex: number;
  inRange: boolean;
}

function computeQuartileLevel(count: number, thresholds: readonly [number, number, number]): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= thresholds[0]) return 1;
  if (count <= thresholds[1]) return 2;
  if (count <= thresholds[2]) return 3;
  return 4;
}

function defaultFormatCount(count: number): string {
  if (count === 0) return "No activity";
  return `${count.toLocaleString("en")} ${count === 1 ? "event" : "events"}`;
}

interface HeatCellHandlers {
  register: (iso: string, el: HTMLButtonElement | null) => void;
  inspect: (iso: string | null) => void;
  focus: (iso: string | null) => void;
  keyDown: (e: React.KeyboardEvent<HTMLButtonElement>, cell: CalendarCell) => void;
  select: (cell: CalendarCell) => void;
}

const HeatCell = React.memo(function HeatCell({
  cell,
  column,
  name,
  color,
  mode,
  shape,
  tabbable,
  selected,
  lifted,
  revealed,
  delay,
  clickable,
  handlers,
}: {
  cell: CalendarCell;
  column: number;
  name: string;
  color: string;
  mode: FillMark;
  shape: NonNullable<ActivityHeatmapProps["shape"]>;
  tabbable: boolean;
  selected: boolean;
  lifted: boolean;
  revealed: boolean;
  delay: number;
  clickable: boolean;
  handlers: HeatCellHandlers;
}) {
  const ref = React.useCallback(
    (el: HTMLButtonElement | null) => handlers.register(cell.iso, el),
    [handlers, cell.iso],
  );
  return (
    <button
      ref={ref}
      type="button"
      tabIndex={tabbable ? 0 : -1}
      aria-label={name}
      aria-pressed={selected || undefined}
      data-slot="activity-heatmap-cell"
      data-date={cell.iso}
      data-level={cell.level}
      style={{ gridRow: cell.dayIndex + 2, gridColumn: column }}
      className={cn(
        "group/cell flex items-center justify-center p-[1.5px] outline-none",
        clickable && "cursor-pointer",
      )}
      onPointerEnter={() => handlers.inspect(cell.iso)}
      onFocus={() => handlers.focus(cell.iso)}
      onBlur={() => handlers.focus(null)}
      onKeyDown={(e) => handlers.keyDown(e, cell)}
      onClick={() => handlers.select(cell)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "block transition-[opacity,transform] duration-slow ease-enter motion-reduced:transition-none",
          shape === "dot"
            ? "aspect-square h-full max-h-full rounded-full"
            : "size-full rounded-[min(var(--shape-sm),3px)]",
          revealed ? "scale-100 opacity-100" : "scale-50 opacity-0",
          revealed && delay === 0 && "duration-fast",
          // The ring sits on the cell, the marks inside it: a mask would cut the ring.
          "group-focus-visible/cell:ring-2 group-focus-visible/cell:ring-ring group-focus-visible/cell:ring-offset-1 group-focus-visible/cell:ring-offset-card",
          (lifted || selected) && "ring-[1.5px] ring-foreground ring-offset-1 ring-offset-card",
        )}
        style={{ transitionDelay: `${delay}ms` }}
      >
        <span className="block size-full rounded-[inherit]" style={levelStyle(color, cell.level, mode)} />
      </span>
    </button>
  );
});

function ActivityHeatmap({
  data,
  shape = "square",
  mode: modeProp,
  color = "var(--chart-1)",
  minCell = 12,
  weeks = 26,
  startDate,
  endDate,
  weekStartsOn = 1,
  locale = "en-US",
  title = "Activity",
  showSummary = true,
  showLegend = true,
  showMonthLabels = true,
  showWeekdayLabels = true,
  selectedDate,
  formatCount = defaultFormatCount,
  legendLabels,
  label = "Activity calendar",
  onSelectDate,
  effect = "inherit",
  className,
  style,
  ...props
}: ActivityHeatmapProps) {
  const mode = useFillMode(modeProp, effect);
  const masks = levelMasks(mode, useFillInk());
  const { reduced } = useMotionPreset();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const cellRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());

  const [fit, setFit] = React.useState(Number.POSITIVE_INFINITY);
  const [inspectIso, setInspectIso] = React.useState<string | null>(null);
  const [focusedIso, setFocusedIso] = React.useState<string | null>(null);
  const [revealed, setRevealed] = React.useState(false);
  const [settled, setSettled] = React.useState(false);

  const labelCol = showWeekdayLabels ? LABEL_COL : 0;

  React.useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      if (width > 0) setFit(Math.max(4, Math.floor((width - labelCol) / minCell)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [labelCol, minCell]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      setSettled(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setRevealed(true);
        timer = setTimeout(() => setSettled(true), REVEAL_MS);
        observer.disconnect();
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [reduced]);

  // Build calendar matrix, quartile levels, month labels, and streak metrics.
  const model = React.useMemo(() => {
    const byDate = new Map<string, ActivityHeatmapDay>();
    let maxIso = "";
    for (const item of data) {
      const prev = byDate.get(item.date);
      byDate.set(item.date, {
        date: item.date,
        count: (prev?.count ?? 0) + item.count,
        label: item.label ?? prev?.label,
      });
      if (!maxIso || item.date > maxIso) maxIso = item.date;
    }

    const resolvedEnd = endDate ? parseIsoUtc(endDate) : maxIso ? parseIsoUtc(maxIso) : parseIsoUtc("2026-06-30");
    let resolvedStart = startDate ? parseIsoUtc(startDate) : addDaysUtc(resolvedEnd, -(Math.max(1, weeks) * 7 - 1));
    // Narrow containers keep the most recent weeks that fit.
    if (Number.isFinite(fit)) {
      const endWeekStart = addDaysUtc(resolvedEnd, -((resolvedEnd.getUTCDay() - weekStartsOn + 7) % 7));
      const earliest = addDaysUtc(endWeekStart, -(Math.max(1, fit) - 1) * 7);
      if (resolvedStart.getTime() < earliest.getTime()) resolvedStart = earliest;
    }

    // Align grid start back to `weekStartsOn`.
    const startDow = resolvedStart.getUTCDay();
    const offsetBack = (startDow - weekStartsOn + 7) % 7;
    const gridStart = addDaysUtc(resolvedStart, -offsetBack);

    // Align grid end forward to finish the last week.
    const endDow = resolvedEnd.getUTCDay();
    const offsetForward = (weekStartsOn + 6 - endDow + 7) % 7;
    const gridEnd = addDaysUtc(resolvedEnd, offsetForward);

    const rawDays: { iso: string; date: Date; count: number; label?: string; inRange: boolean }[] = [];
    for (let cursor = gridStart; cursor.getTime() <= gridEnd.getTime(); cursor = addDaysUtc(cursor, 1)) {
      const iso = toIsoUtc(cursor);
      const entry = byDate.get(iso);
      const inRange = cursor.getTime() >= resolvedStart.getTime() && cursor.getTime() <= resolvedEnd.getTime();
      rawDays.push({
        iso,
        date: cursor,
        count: inRange ? (entry?.count ?? 0) : 0,
        label: entry?.label,
        inRange,
      });
    }

    // Quartile thresholds across non-zero counts in range.
    const positives = rawDays
      .filter((d) => d.inRange && d.count > 0)
      .map((d) => d.count)
      .sort((a, b) => a - b);

    const thresholds: [number, number, number] = positives.length
      ? [
          positives[Math.floor((positives.length - 1) * 0.25)] ?? 1,
          positives[Math.floor((positives.length - 1) * 0.5)] ?? 2,
          positives[Math.floor((positives.length - 1) * 0.75)] ?? 3,
        ]
      : [1, 2, 3];

    const weekColumns: CalendarCell[][] = [];
    const flatCells: CalendarCell[] = [];
    const indexByIso = new Map<string, number>();

    rawDays.forEach((d, idx) => {
      const weekIndex = Math.floor(idx / 7);
      const dayIndex = idx % 7;
      if (!weekColumns[weekIndex]) weekColumns[weekIndex] = [];
      const cell: CalendarCell = {
        ...d,
        level: d.inRange ? computeQuartileLevel(d.count, thresholds) : 0,
        weekIndex,
        dayIndex,
      };
      weekColumns[weekIndex]!.push(cell);
      indexByIso.set(cell.iso, flatCells.length);
      flatCells.push(cell);
    });

    // Locale-aware month headers positioned at the first week containing a new month.
    const monthFmt = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
    const monthLabels: { weekIndex: number; label: string }[] = [];
    let lastMonth = -1;
    weekColumns.forEach((col, wIdx) => {
      const rep = col.find((c) => c.inRange && c.date.getUTCDate() <= 7) ?? col.find((c) => c.inRange);
      if (!rep) return;
      const m = rep.date.getUTCMonth();
      if (m !== lastMonth) {
        if (!monthLabels.length || wIdx - monthLabels[monthLabels.length - 1]!.weekIndex >= 3) {
          monthLabels.push({ weekIndex: wIdx, label: monthFmt.format(rep.date) });
        }
        lastMonth = m;
      }
    });

    // Locale-aware weekday labels (7 rows starting from `weekStartsOn`).
    const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
    // 2024-01-07 is a known Sunday.
    const baseSunday = Date.UTC(2024, 0, 7, 12, 0, 0);
    const weekdayLabels = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(baseSunday + ((weekStartsOn + i) % 7) * 86_400_000);
      return weekdayFmt.format(day);
    });

    // Summary stats: total, active days, longest streak, current streak.
    let total = 0;
    let activeDays = 0;
    let longestStreak = 0;
    let run = 0;
    const inRangeDays = flatCells.filter((c) => c.inRange);
    for (const c of inRangeDays) {
      total += c.count;
      if (c.count > 0) {
        activeDays += 1;
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    }
    let currentStreak = 0;
    for (let i = inRangeDays.length - 1; i >= 0; i--) {
      const c = inRangeDays[i]!;
      if (c.count > 0) {
        currentStreak += 1;
      } else if (i !== inRangeDays.length - 1) {
        // Today may still be in progress: only an earlier empty day ends the streak.
        break;
      }
    }

    const fullDateFmt = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });

    return {
      weekColumns,
      flatCells,
      indexByIso,
      monthLabels,
      weekdayLabels,
      total,
      activeDays,
      longestStreak,
      currentStreak,
      fullDateFmt,
      byIso: new Map(flatCells.map((c) => [c.iso, c])),
      defaultFocusIso: inRangeDays[inRangeDays.length - 1]?.iso ?? flatCells[0]?.iso ?? null,
    };
  }, [data, startDate, endDate, weeks, weekStartsOn, locale, fit]);

  const activeIso = inspectIso ?? focusedIso;
  const inspected = activeIso ? (model.byIso.get(activeIso) ?? null) : null;
  const rovingIso = focusedIso ?? selectedDate ?? model.defaultFocusIso;
  const cols = model.weekColumns.length;
  const average = model.activeDays > 0 ? model.total / model.activeDays : 0;

  const moveFocus = (fromCell: CalendarCell, deltaDays: number) => {
    const idx = model.indexByIso.get(fromCell.iso);
    if (idx === undefined) return;
    let nextIdx = Math.max(0, Math.min(model.flatCells.length - 1, idx + deltaDays));
    while (nextIdx > 0 && nextIdx < model.flatCells.length - 1 && !model.flatCells[nextIdx]?.inRange) {
      nextIdx += deltaDays > 0 ? 1 : -1;
    }
    const target = model.flatCells[nextIdx];
    if (!target?.inRange) return;
    setFocusedIso(target.iso);
    cellRefs.current.get(target.iso)?.focus();
  };

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, cell: CalendarCell) => {
    const moves: Record<string, number> = {
      ArrowRight: 7,
      ArrowLeft: -7,
      ArrowDown: 1,
      ArrowUp: -1,
      Home: -cell.dayIndex,
      End: 6 - cell.dayIndex,
    };
    const delta = moves[e.key];
    if (delta !== undefined) {
      e.preventDefault();
      moveFocus(cell, delta);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectDate?.({ date: cell.iso, count: cell.count, label: cell.label });
    } else if (e.key === "Escape") {
      setInspectIso(null);
    }
  };

  // One stable object, so inspecting a day re-renders two cells and not the whole year.
  const live = React.useRef({ handleCellKeyDown, onSelectDate });
  React.useLayoutEffect(() => {
    live.current = { handleCellKeyDown, onSelectDate };
  });
  const [handlers] = React.useState<HeatCellHandlers>(() => ({
    register: (iso, el) => {
      if (el) cellRefs.current.set(iso, el);
      else cellRefs.current.delete(iso);
    },
    inspect: setInspectIso,
    focus: setFocusedIso,
    keyDown: (e, cell) => live.current.handleCellKeyDown(e, cell),
    select: (cell) => live.current.onSelectDate?.({ date: cell.iso, count: cell.count, label: cell.label }),
  }));

  const delta = inspected && average > 0 ? Math.round(((inspected.count - average) / average) * 100) : null;
  const up = delta === null || delta >= 0;
  const readoutValue = inspected ? inspected.count : model.total;

  const stat = (name: string, value: number, icon?: React.ReactNode) => (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
        {icon}
        {name}
      </span>
      <span className="text-sm font-medium tracking-[-0.01em] text-foreground tabular-nums">
        <NumberRoll
          value={value}
          locale={locale}
          suffix={<span className="ml-px text-2xs font-normal text-muted-foreground">d</span>}
          duration={700}
        />
      </span>
    </div>
  );

  return (
    <div
      ref={rootRef}
      data-slot="activity-heatmap"
      data-shape={shape}
      data-mode={mode}
      className={cn(
        "@container flex w-full flex-col gap-4 rounded-(--card-radius) border bg-card p-4 text-card-foreground shadow-(--card-shadow) @md:p-5 surface-card",
        className,
      )}
      style={{ ...masks, ...style }}
      {...props}
    >
      {showSummary && (
        <div data-slot="activity-heatmap-header" className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="truncate text-[13px] text-muted-foreground">
              {inspected ? model.fullDateFmt.format(inspected.date) : title}
            </p>
            <div className="mt-1 flex items-center gap-2.5">
              <span className="text-[22px] leading-none font-medium tracking-[-0.03em] text-foreground @md:text-[26px]">
                <NumberRoll value={readoutValue} locale={locale} from={0} duration={420} />
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums transition-colors",
                  inspected
                    ? delta === null
                      ? "bg-muted text-muted-foreground"
                      : up
                        ? "bg-success/10 text-success"
                        : "bg-destructive/10 text-destructive"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {inspected && delta !== null ? (
                  <>
                    <ArrowUp
                      className={cn("size-3 transition-transform duration-slow", !up && "rotate-180")}
                      aria-hidden="true"
                    />
                    {Math.abs(delta)}%
                  </>
                ) : (
                  <span>{inspected ? "–" : `${model.activeDays} ${legendLabels?.activeDays ?? "active days"}`}</span>
                )}
              </span>
            </div>
            <p className="mt-1.5 min-h-4 truncate text-xs text-muted-foreground">
              {inspected
                ? (inspected.label ?? `Level ${inspected.level} of 4`)
                : `Average ${average.toLocaleString(locale, { maximumFractionDigits: 1 })} per active day`}
            </p>
          </div>
          <div className="flex gap-6">
            {stat(
              legendLabels?.streak ?? "Streak",
              model.currentStreak,
              <Flame className="size-3" aria-hidden="true" />,
            )}
            {stat(legendLabels?.best ?? "Best", model.longestStreak)}
          </div>
        </div>
      )}

      <span className="sr-only" aria-live="polite">
        {inspected ? `${model.fullDateFmt.format(inspected.date)}: ${formatCount(inspected.count)}` : ""}
      </span>

      <div ref={bodyRef} className="@container flex min-h-0 flex-1 flex-col">
        <div
          data-slot="activity-heatmap-canvas"
          className="grid flex-1"
          style={
            {
              "--hm-row": `clamp(${minCell - 2}px, calc((100cqw - ${labelCol}px) / ${cols}), 26px)`,
              gridTemplateColumns: `${labelCol ? `${labelCol}px ` : ""}repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `${showMonthLabels ? MONTH_ROW : 0}px repeat(7, minmax(0, 1fr))`,
              minHeight: `calc(7 * var(--hm-row) + ${showMonthLabels ? MONTH_ROW : 0}px)`,
            } as React.CSSProperties
          }
          onPointerLeave={() => setInspectIso(null)}
        >
          {showMonthLabels &&
            model.monthLabels.map((m) => (
              <span
                key={`${m.weekIndex}-${m.label}`}
                aria-hidden="true"
                className="self-start text-2xs leading-4 whitespace-nowrap text-muted-foreground"
                style={{ gridRow: 1, gridColumn: m.weekIndex + 1 + (labelCol ? 1 : 0) }}
              >
                {m.label}
              </span>
            ))}
          {showWeekdayLabels &&
            model.weekdayLabels.map((dayName, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="flex items-center pr-2 text-2xs leading-none text-muted-foreground"
                style={{ gridRow: i + 2, gridColumn: 1 }}
              >
                {i % 2 === 0 ? dayName.slice(0, 3) : ""}
              </span>
            ))}

          <div role="group" aria-label={label} data-slot="activity-heatmap-grid" className="contents">
            {model.weekColumns.flatMap((week, wIdx) =>
              week.map((cell) =>
                cell.inRange ? (
                  <HeatCell
                    key={cell.iso}
                    cell={cell}
                    column={wIdx + 1 + (labelCol ? 1 : 0)}
                    name={`${model.fullDateFmt.format(cell.date)}: ${formatCount(cell.count)}`}
                    color={color}
                    mode={mode}
                    shape={shape}
                    tabbable={rovingIso === cell.iso}
                    selected={selectedDate === cell.iso}
                    lifted={activeIso === cell.iso && settled}
                    revealed={revealed}
                    delay={settled || reduced ? 0 : wIdx * 10 + cell.dayIndex * 6}
                    clickable={!!onSelectDate}
                    handlers={handlers}
                  />
                ) : null,
              ),
            )}
          </div>
        </div>
      </div>

      {showLegend && (
        <div
          data-slot="activity-heatmap-legend"
          className="flex items-center justify-between gap-2 text-2xs text-muted-foreground"
        >
          <span className="hidden truncate @sm:block">
            {showSummary
              ? "Arrow keys inspect days"
              : inspected
                ? `${model.fullDateFmt.format(inspected.date)}: ${formatCount(inspected.count)}`
                : "Arrow keys inspect days"}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <span>{legendLabels?.less ?? "Less"}</span>
            <div className="flex items-center gap-1">
              {LEVEL_MIX.map((_, lvl) => (
                <span
                  key={lvl}
                  aria-hidden="true"
                  className={cn("inline-block size-3", shape === "dot" ? "rounded-full" : "rounded-[2px]")}
                  style={levelStyle(color, lvl, mode)}
                />
              ))}
            </div>
            <span>{legendLabels?.more ?? "More"}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export { ActivityHeatmap };
