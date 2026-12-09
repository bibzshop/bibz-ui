"use client";
/**
 * ActivityHeatmap — interactive contribution/activity calendar with quartile
 * intensity levels (0..4) painted via `--primary` opacity steps, `square` or
 * `dot` cell geometry, gliding readout tooltip, roving keyboard navigation,
 * streak & total summary header, and locale-aware month/weekday labels.
 *
 *   <ActivityHeatmap data={days} shape="dot" onSelectDate={(d) => ...} />
 */

import * as React from "react";
import { Activity, Calendar, Flame } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface ActivityHeatmapDay {
  /** ISO date string (`YYYY-MM-DD`). */
  date: string;
  /** Numeric activity count for this day. */
  count: number;
  /** Optional custom description shown in the tooltip. */
  label?: string;
}

export interface ActivityHeatmapProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Daily activity records. Missing dates inside the calendar window default to count 0. */
  data: readonly ActivityHeatmapDay[];
  /** Cell shape: crisp rounded square or circular dot matrix. Default `"square"`. */
  shape?: "square" | "dot";
  /** Cell size preset. Default `"md"`. */
  size?: "sm" | "md" | "lg";
  /** Number of weeks to render when `startDate` is omitted. Default 26. */
  weeks?: number;
  /** Explicit inclusive start date (`YYYY-MM-DD`). */
  startDate?: string;
  /** Explicit inclusive end date (`YYYY-MM-DD`). Defaults to the latest date in `data`. */
  endDate?: string;
  /** First day of week: `0` for Sunday, `1` for Monday. Default `1`. */
  weekStartsOn?: 0 | 1;
  /** BCP 47 locale tag for month, weekday, and tooltip date formatting. Default `"en-US"`. */
  locale?: string;
  /** Show total activity, current streak, and longest streak header. Default true. */
  showSummary?: boolean;
  /** Show the `Less … More` intensity legend. Default true. */
  showLegend?: boolean;
  /** Show locale-aware month labels along the top edge. Default true. */
  showMonthLabels?: boolean;
  /** Show locale-aware weekday labels along the left edge. Default true. */
  showWeekdayLabels?: boolean;
  /** Currently selected ISO date (`YYYY-MM-DD`). */
  selectedDate?: string | null;
  /** Formats a count for tooltips and screen readers. */
  formatCount?: (count: number) => string;
  /** Labels for the legend endpoints. */
  legendLabels?: { less?: string; more?: string };
  /** Accessible name for the calendar grid. */
  label?: string;
  onSelectDate?: (day: ActivityHeatmapDay) => void;
}

const CELL_METRICS = {
  sm: { cell: 10, gap: 2 },
  md: { cell: 12, gap: 3 },
  lg: { cell: 15, gap: 3 },
} as const;

const LEVEL_CLASSES = [
  "bg-muted/75 border border-line/50",
  "bg-primary/20 border border-primary/15",
  "bg-primary/45 border border-primary/25",
  "bg-primary/72 border border-primary/35",
  "bg-primary border border-primary/50",
] as const;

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

function ActivityHeatmap({
  data,
  shape = "square",
  size = "md",
  weeks = 26,
  startDate,
  endDate,
  weekStartsOn = 1,
  locale = "en-US",
  showSummary = true,
  showLegend = true,
  showMonthLabels = true,
  showWeekdayLabels = true,
  selectedDate,
  formatCount = defaultFormatCount,
  legendLabels,
  label = "Activity calendar",
  onSelectDate,
  className,
  ...props
}: ActivityHeatmapProps) {
  const metrics = CELL_METRICS[size];
  const pitch = metrics.cell + metrics.gap;
  const gridContainerRef = React.useRef<HTMLDivElement>(null);
  const cellRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());

  const [hovered, setHovered] = React.useState<{
    cell: CalendarCell;
    x: number;
    y: number;
  } | null>(null);
  const [focusedIso, setFocusedIso] = React.useState<string | null>(null);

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
    const resolvedStart = startDate ? parseIsoUtc(startDate) : addDaysUtc(resolvedEnd, -(Math.max(1, weeks) * 7 - 1));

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
      } else if (i === inRangeDays.length - 1) {
        // Allow today to still be in progress without breaking yesterday's streak.
        continue;
      } else {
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
      defaultFocusIso: inRangeDays[inRangeDays.length - 1]?.iso ?? flatCells[0]?.iso ?? null,
    };
  }, [data, startDate, endDate, weeks, weekStartsOn, locale]);

  const rovingIso = focusedIso ?? selectedDate ?? model.defaultFocusIso;

  const activateCellTooltip = React.useCallback(
    (cell: CalendarCell, el: HTMLElement | null) => {
      const container = gridContainerRef.current;
      if (!container || !el) {
        setHovered({
          cell,
          x: cell.weekIndex * pitch + metrics.cell / 2,
          y: cell.dayIndex * pitch,
        });
        return;
      }
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      if (cRect.width > 0 && eRect.width > 0) {
        setHovered({
          cell,
          x: eRect.left - cRect.left + eRect.width / 2,
          y: eRect.top - cRect.top,
        });
      } else {
        setHovered({
          cell,
          x: cell.weekIndex * pitch + metrics.cell / 2 + (showWeekdayLabels ? 32 : 0),
          y: cell.dayIndex * pitch + (showMonthLabels ? 18 : 0),
        });
      }
    },
    [metrics.cell, pitch, showMonthLabels, showWeekdayLabels],
  );

  const moveFocus = (fromCell: CalendarCell, deltaDays: number) => {
    const idx = model.indexByIso.get(fromCell.iso);
    if (idx === undefined) return;
    let nextIdx = Math.max(0, Math.min(model.flatCells.length - 1, idx + deltaDays));
    while (nextIdx > 0 && nextIdx < model.flatCells.length - 1 && !model.flatCells[nextIdx]?.inRange) {
      nextIdx += deltaDays > 0 ? 1 : -1;
    }
    const target = model.flatCells[nextIdx];
    if (!target || !target.inRange) return;
    setFocusedIso(target.iso);
    const el = cellRefs.current.get(target.iso) ?? null;
    el?.focus();
    activateCellTooltip(target, el);
  };

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, cell: CalendarCell) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      moveFocus(cell, 7);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveFocus(cell, -7);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      moveFocus(cell, 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveFocus(cell, -1);
    } else if (e.key === "Home") {
      e.preventDefault();
      moveFocus(cell, -cell.dayIndex);
    } else if (e.key === "End") {
      e.preventDefault();
      moveFocus(cell, 6 - cell.dayIndex);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectDate?.({ date: cell.iso, count: cell.count, label: cell.label });
    } else if (e.key === "Escape") {
      setHovered(null);
    }
  };

  const gridWidth = model.weekColumns.length * pitch - metrics.gap;
  const maxTooltipX = Math.max(120, gridWidth + (showWeekdayLabels ? 36 : 0) - 176);
  const tooltipX = hovered ? Math.max(4, Math.min(maxTooltipX, hovered.x - 84)) : 0;
  const tooltipY = hovered ? Math.max(0, hovered.y - 54) : 0;

  return (
    <div
      data-slot="activity-heatmap"
      data-shape={shape}
      className={cn(
        "flex w-full flex-col gap-3 rounded-(--card-radius) border border-line bg-card p-4 text-card-foreground surface-card",
        className,
      )}
      {...props}
    >
      {showSummary && (
        <div
          data-slot="activity-heatmap-header"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-3"
        >
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-primary" />
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {model.total.toLocaleString(locale)}
            </span>
            <span className="text-xs text-muted-foreground">total across {model.activeDays} active days</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="size-3.5 text-primary" />
              <span>
                Streak{" "}
                <strong className="font-mono font-medium text-foreground tabular-nums">{model.currentStreak}d</strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5 text-muted-foreground" />
              <span>
                Best{" "}
                <strong className="font-mono font-medium text-foreground tabular-nums">{model.longestStreak}d</strong>
              </span>
            </span>
          </div>
        </div>
      )}

      {/* Scrollable calendar canvas with gliding readout */}
      <div ref={gridContainerRef} className="relative overflow-x-auto pt-12 pb-1" onMouseLeave={() => setHovered(null)}>
        {/* Gliding tooltip */}
        <div
          data-slot="activity-heatmap-tooltip"
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute top-0 left-0 z-10 w-44 rounded-(--overlay-radius) border border-line bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-(--overlay-shadow) surface-overlay transition-[transform,opacity] duration-150 ease-out motion-reduced:transition-none",
            hovered ? "opacity-100" : "opacity-0",
          )}
          style={{
            transform: `translate3d(${tooltipX}px, ${tooltipY}px, 0)`,
          }}
        >
          {hovered && (
            <div className="flex flex-col gap-0.5">
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {formatCount(hovered.cell.count)}
              </span>
              <span className="text-[11px] text-muted-foreground">{model.fullDateFmt.format(hovered.cell.date)}</span>
              {hovered.cell.label && <span className="truncate text-[11px] text-primary">{hovered.cell.label}</span>}
            </div>
          )}
        </div>

        <div className="inline-flex flex-col gap-1.5">
          {showMonthLabels && (
            <div
              className="relative h-4 text-[10px] font-medium text-muted-foreground"
              style={{ marginLeft: showWeekdayLabels ? 34 : 0, width: gridWidth }}
            >
              {model.monthLabels.map((m) => (
                <span
                  key={`${m.weekIndex}-${m.label}`}
                  className="absolute top-0 whitespace-nowrap"
                  style={{ left: m.weekIndex * pitch }}
                >
                  {m.label}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2">
            {showWeekdayLabels && (
              <div
                aria-hidden="true"
                className="flex w-[26px] shrink-0 flex-col text-right text-[10px] leading-none text-muted-foreground"
                style={{ gap: metrics.gap }}
              >
                {model.weekdayLabels.map((dayName, i) => (
                  <span key={i} className="flex items-center justify-end" style={{ height: metrics.cell }}>
                    {i % 2 === 0 ? dayName.slice(0, 3) : ""}
                  </span>
                ))}
              </div>
            )}

            <div
              role="group"
              aria-label={label}
              data-slot="activity-heatmap-grid"
              className="flex"
              style={{ gap: metrics.gap }}
            >
              {model.weekColumns.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col" style={{ gap: metrics.gap }}>
                  {week.map((cell) => {
                    if (!cell.inRange) {
                      return (
                        <span key={cell.iso} aria-hidden="true" style={{ width: metrics.cell, height: metrics.cell }} />
                      );
                    }
                    const isSelected = selectedDate === cell.iso;
                    const isActive = hovered?.cell.iso === cell.iso;
                    const isTabTarget = rovingIso === cell.iso;

                    return (
                      <button
                        key={cell.iso}
                        ref={(el) => {
                          if (el) cellRefs.current.set(cell.iso, el);
                          else cellRefs.current.delete(cell.iso);
                        }}
                        type="button"
                        role="gridcell"
                        tabIndex={isTabTarget ? 0 : -1}
                        aria-label={`${model.fullDateFmt.format(cell.date)}: ${formatCount(cell.count)}`}
                        aria-selected={isSelected || undefined}
                        data-slot="activity-heatmap-cell"
                        data-date={cell.iso}
                        data-level={cell.level}
                        style={{ width: metrics.cell, height: metrics.cell }}
                        className={cn(
                          "block shrink-0 outline-none transition-transform duration-100 motion-reduced:transition-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                          shape === "dot" ? "rounded-full" : "rounded-[2px]",
                          LEVEL_CLASSES[cell.level],
                          isActive && "scale-125",
                          isSelected && "ring-2 ring-foreground ring-offset-1 ring-offset-card",
                          onSelectDate && "cursor-pointer",
                        )}
                        onMouseEnter={(e) => activateCellTooltip(cell, e.currentTarget)}
                        onFocus={(e) => {
                          setFocusedIso(cell.iso);
                          activateCellTooltip(cell, e.currentTarget);
                        }}
                        onKeyDown={(e) => handleCellKeyDown(e, cell)}
                        onClick={() => onSelectDate?.({ date: cell.iso, count: cell.count, label: cell.label })}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showLegend && (
        <div
          data-slot="activity-heatmap-legend"
          className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground"
        >
          <span>Use arrow keys to inspect days</span>
          <div className="flex items-center gap-1.5">
            <span>{legendLabels?.less ?? "Less"}</span>
            <div className="flex items-center gap-1">
              {LEVEL_CLASSES.map((cls, lvl) => (
                <span
                  key={lvl}
                  aria-hidden="true"
                  className={cn("inline-block size-2.5", shape === "dot" ? "rounded-full" : "rounded-[2px]", cls)}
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
