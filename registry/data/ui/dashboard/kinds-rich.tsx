"use client";

/**
 * The three "rich" kinds: heatmap, timeline, spotlight — where the
 * dither stops being decoration and becomes the material. A heatmap day is a cell of the
 * style's trame (halftone dot, Bayer block, LED, glyph); a timeline's free time is
 * hatched in the same trame; a spotlight's image sits under the `hero` effect.
 *
 * v2: the year washes in as a diagonal wave and today breathes; the timeline's
 * "now" glows and the event under it lights up; the spotlight tilts toward the pointer.
 * All of it settles to its final frame under reduced motion.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { useMotionPreset } from "@/registry/core/lib/motion";

import { cn } from "@/registry/core/lib/utils";
import { clockHour, clockTime, shortDay, TONE_FILL, TONE_TINT } from "./format";
import { DashboardLink as Link } from "./link";
import { useElementSize } from "./motion-bits";
import { TrameCell, useTrame } from "./trame";
import type { HeatmapData, SpotlightData, TimelineData } from "./types";

type Served<T> = T;

/* ── heatmap ───────────────────────────────────────────────────────────── */

/** Quantise values into trame levels 1…4 by quartile of the non-zero days (0 stays 0). */
export function heatLevels(values: readonly number[]): (v: number) => number {
  const nz = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (nz.length === 0) return () => 0;
  const q = (p: number) => nz[Math.min(nz.length - 1, Math.floor(p * nz.length))]!;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  return (v) => {
    if (v <= 0) return 0;
    if (v <= cuts[0]!) return 1;
    if (v <= cuts[1]!) return 2;
    if (v <= cuts[2]!) return 3;
    return 4;
  };
}

/** Monday-first weekday of a `YYYY-MM-DD` (0 = lundi). */
const weekday = (date: string): number => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;

/** Smallest readable cell + its gap, px — what decides how many weeks fit the tile. */
const CELL_MIN = 9;
const CELL_GAP = 2;

/**
 * The most recent days that fit `width` as whole weeks of `cell`-px squares (the newest
 * week is kept whole even when partial). 0 = unmeasured ⇒ everything.
 */
export function fitDays<T extends { readonly date: string }>(
  sorted: readonly T[],
  width: number,
  cell: number = CELL_MIN,
): T[] {
  if (width <= 0 || sorted.length === 0) return [...sorted];
  const weeks = Math.max(4, Math.floor((width + CELL_GAP) / (Math.max(CELL_MIN, cell) + CELL_GAP)));
  const lead = weekday(sorted[0]!.date);
  const totalWeeks = Math.ceil((lead + sorted.length) / 7);
  if (totalWeeks <= weeks) return [...sorted];
  const tail = (lead + sorted.length) % 7 || 7; // days in the newest week
  return sorted.slice(sorted.length - (tail + (weeks - 1) * 7));
}

export function HeatmapWidget({ data }: { readonly data: Served<HeatmapData> }) {
  const [ref, pattern] = useTrame<HTMLDivElement>();
  const [sizeRef, size] = useElementSize<HTMLDivElement>();
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const [hover, setHover] = React.useState<{
    date: string;
    value: number;
    x: number;
    y: number;
  } | null>(null);

  const all = [...data.days].sort((a, b) => a.date.localeCompare(b.date));
  const level = heatLevels(all.map((d) => d.value));
  // Square cells as tall as seven rows allow, never under the readable minimum.
  const byHeight = area.height > 0 ? Math.max(CELL_MIN, Math.floor((area.height - 6 * CELL_GAP) / 7)) : 0;
  const days = fitDays(all, size.width, byHeight || CELL_MIN);
  const lead = days.length > 0 ? weekday(days[0]!.date) : 0;
  const weeks = Math.ceil((lead + days.length) / 7);
  const byWidth = size.width > 0 ? (size.width - (weeks - 1) * CELL_GAP) / weeks : 0;
  const cellPx = byHeight && byWidth ? Math.min(byHeight, byWidth) : 0;
  const total = days.reduce((s, d) => s + d.value, 0);
  const today = all[all.length - 1]?.date;

  return (
    <div ref={ref} className="flex min-h-0 flex-1 flex-col gap-3">
      <div ref={areaRef} className="min-h-0 flex-1">
        <div ref={sizeRef} className="relative" onMouseLeave={() => setHover(null)}>
          <div
            role="img"
            aria-label={`${total} ${data.unit} over ${days.length} days`}
            className="grid grid-flow-col grid-rows-7 gap-0.5"
            style={{
              gridTemplateColumns: cellPx ? `repeat(${weeks}, ${cellPx}px)` : `repeat(${weeks}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: lead }, (_, i) => (
              <span key={`pad-${i}`} />
            ))}
            {days.map((d, i) => {
              const cell = lead + i;
              const col = Math.floor(cell / 7);
              const row = cell % 7;
              const isToday = d.date === today;
              return (
                <span
                  key={d.date}
                  className="relative animate-cell-in"
                  // The diagonal wave: one stagger step per ~3 cells of distance.
                  style={{ "--wave": (col + row) / 3 } as React.CSSProperties}
                  onMouseEnter={(e) => {
                    const box = e.currentTarget.getBoundingClientRect();
                    const host = e.currentTarget.offsetParent?.getBoundingClientRect();
                    setHover({
                      date: d.date,
                      value: d.value,
                      x: box.left - (host?.left ?? 0) + box.width / 2,
                      y: box.top - (host?.top ?? 0),
                    });
                  }}
                  title={`${shortDay(d.date)} — ${d.value} ${data.unit}`}
                >
                  {isToday ? (
                    <span
                      aria-hidden
                      className="dash-live absolute -inset-0.5 animate-ping rounded-xs bg-[color-mix(in_oklab,var(--dash-accent,var(--primary))_16%,transparent)]"
                    />
                  ) : null}
                  <TrameCell
                    level={level(d.value)}
                    pattern={pattern}
                    ink="bg-[color:var(--dash-accent,var(--primary))]"
                    className={cn(
                      "transition-transform duration-fast ease-standard hover:scale-150",
                      isToday &&
                        "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--dash-accent,var(--primary))_28%,transparent)] rounded-xs",
                    )}
                  />
                </span>
              );
            })}
          </div>
          {hover ? (
            <div
              role="tooltip"
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full animate-enter rounded-md border border-line-subtle bg-popover px-2 py-1 text-[0.7rem] whitespace-nowrap text-popover-foreground shadow-raised surface-overlay"
              style={{ left: hover.x, top: hover.y - 4 }}
            >
              <span className="font-medium">{shortDay(hover.date)}</span>
              <span className="text-muted-foreground">
                {" "}
                · {hover.value} {data.unit}
              </span>
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {(data.legend ?? []).map((l, i) => (
            <span key={l} className="animate-enter" style={{ "--stagger": i + 4 } as React.CSSProperties}>
              {l}
            </span>
          ))}
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="w-2.5">
              <TrameCell level={l} pattern={pattern} ink="bg-[color:var(--dash-accent,var(--primary))]" />
            </span>
          ))}
          more
        </span>
      </div>
    </div>
  );
}

/* ── timeline ──────────────────────────────────────────────────────────── */

interface Placed {
  readonly id: string;
  readonly left: number;
  readonly width: number;
  readonly lane: number;
  readonly block: TimelineData["blocks"][number];
}

/** Blocks as % of the strip, overlapping ones pushed onto lanes (≤ 3, then they stack). */
export function placeBlocks(data: TimelineData): Placed[] {
  const from = Date.parse(data.from);
  const span = Date.parse(data.to) - from;
  const laneEnds: number[] = [];
  return [...data.blocks]
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .map((block) => {
      const s = Math.max(0, Date.parse(block.start) - from);
      const e = Math.min(span, Date.parse(block.end) - from);
      let lane = laneEnds.findIndex((end) => end <= s);
      if (lane === -1) lane = Math.min(laneEnds.length, 2);
      laneEnds[lane] = Math.max(laneEnds[lane] ?? 0, e);
      return {
        id: block.id,
        left: (s / span) * 100,
        width: Math.max(0.8, ((e - s) / span) * 100),
        lane,
        block,
      };
    });
}

export function TimelineWidget({ data }: { readonly data: Served<TimelineData> }) {
  const [ref, pattern] = useTrame<HTMLDivElement>();
  const placed = placeBlocks(data);
  const lanes = Math.max(1, ...placed.map((p) => p.lane + 1));
  const from = Date.parse(data.from);
  const span = Date.parse(data.to) - from;
  const now = data.now !== undefined ? Date.parse(data.now) : undefined;
  const nowPct = now !== undefined ? ((now - from) / span) * 100 : undefined;
  const ticks = hourTicks(data.from, data.to);
  const current = placed.find(
    (p) => now !== undefined && Date.parse(p.block.start) <= now && now < Date.parse(p.block.end),
  );

  return (
    <div ref={ref} className="flex flex-1 flex-col gap-2">
      {current ? (
        <p className="animate-enter text-xs">
          <span className="text-muted-foreground">Now · </span>
          <span className="font-medium">{current.block.title}</span>
          <span className="text-subtle-foreground"> until {clockTime(current.block.end)}</span>
        </p>
      ) : null}
      <div
        className="relative rounded-md surface-sunken bg-surface-sunken shadow-sunken"
        style={{ height: `${lanes * 1.75 + 0.5}rem` }}
      >
        {/* Free time: the hatch shows wherever no block covers it. */}
        {data.gaps ? (
          <div
            aria-hidden
            className={cn(
              "absolute inset-0 rounded-md bg-muted-foreground/25",
              pattern === "ascii" ? "trame-dot" : `trame-${pattern}`,
            )}
          />
        ) : null}
        {/* The part of the day already gone is quieter. */}
        {nowPct !== undefined && nowPct > 0 ? (
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-l-md bg-background/40"
            style={{ width: `${Math.min(100, nowPct)}%` }}
          />
        ) : null}
        {placed.map(({ id, left, width, lane, block }, i) => {
          const tone = block.tone ?? "default";
          const live = current?.id === id;
          const inner = (
            <span
              key={id}
              className={cn(
                "absolute flex h-6 animate-enter items-center overflow-hidden rounded-sm surface-card bg-card text-xs whitespace-nowrap transition-transform duration-fast ease-standard hover:-translate-y-px",
                live && "z-10 font-medium ring-2 ring-primary",
              )}
              style={
                {
                  left: `${left}%`,
                  width: `${width}%`,
                  top: `${lane * 1.75 + 0.25}rem`,
                  "--stagger": i,
                } as React.CSSProperties
              }
              title={`${clockTime(block.start)}–${clockTime(block.end)} · ${block.title}`}
            >
              <span aria-hidden className={cn("absolute inset-0", TONE_TINT[tone])} />
              <span aria-hidden className={cn("absolute inset-y-0 left-0 w-0.5", TONE_FILL[tone])} />
              <span className="relative truncate px-1.5">{block.title}</span>
            </span>
          );
          return block.href ? (
            <Link key={id} href={block.href} className="contents">
              {inner}
            </Link>
          ) : (
            <React.Fragment key={id}>{inner}</React.Fragment>
          );
        })}
        {nowPct !== undefined && nowPct >= 0 && nowPct <= 100 ? (
          <span
            role="img"
            aria-label={`Now, ${clockTime(data.now!)}`}
            className="absolute -inset-y-1 z-20 w-0.5 rounded-full bg-primary"
            style={{ left: `${nowPct}%` }}
          >
            <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2">
              <span className="dash-live absolute -inset-1 animate-glow rounded-full bg-primary" />
              <span className="absolute inset-0 rounded-full bg-primary" />
            </span>
          </span>
        ) : null}
      </div>
      <div className="relative h-4 text-[0.65rem] text-subtle-foreground tabular-nums">
        {ticks.map((t) => (
          <span
            key={t.iso}
            className="absolute -translate-x-1/2"
            style={{ left: `${((Date.parse(t.iso) - from) / span) * 100}%` }}
          >
            {t.label}
          </span>
        ))}
      </div>
      {data.kicker ? <p className="mt-auto text-xs text-muted-foreground">{data.kicker}</p> : null}
    </div>
  );
}

/** Full hours between from and to, every 3 h — enough to read, never crowded. */
function hourTicks(fromIso: string, toIso: string): { iso: string; label: string }[] {
  const from = new Date(fromIso);
  const to = Date.parse(toIso);
  const t = new Date(from);
  t.setMinutes(0, 0, 0);
  if (t.getTime() < from.getTime()) t.setHours(t.getHours() + 1);
  const out: { iso: string; label: string }[] = [];
  while (t.getTime() <= to) {
    if (t.getHours() % 3 === 0) out.push({ iso: t.toISOString(), label: clockHour(t) });
    t.setHours(t.getHours() + 1);
  }
  return out;
}

/* ── spotlight ─────────────────────────────────────────────────────────── */

/** Max tilt toward the pointer, degrees — a hint of depth, not a card trick. */
const TILT = 6;

export function SpotlightWidget({ data }: { readonly data: Served<SpotlightData> }) {
  const { reduced } = useMotionPreset();
  const [tilt, setTilt] = React.useState({ x: 0, y: 0 });
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({
      x: ((e.clientX - r.left) / r.width - 0.5) * 2,
      y: ((e.clientY - r.top) / r.height - 0.5) * 2,
    });
  };
  const title = <h3 className="type-display text-xl leading-tight text-balance @md:text-2xl">{data.title}</h3>;
  return (
    <div className="flex flex-1 gap-4 @container" onPointerMove={onMove} onPointerLeave={() => setTilt({ x: 0, y: 0 })}>
      {data.image ? (
        <div
          className="relative aspect-[2/3] w-24 shrink-0 animate-enter self-start overflow-hidden rounded-md bg-muted shadow-raised transition-transform duration-base ease-enter @md:w-32"
          style={{
            transform: `perspective(600px) rotateY(${tilt.x * TILT}deg) rotateX(${-tilt.y * TILT}deg)`,
          }}
        >
          <img
            src={data.image}
            alt=""
            loading="lazy"
            className="absolute -inset-2 size-[calc(100%+1rem)] object-cover transition-transform duration-base ease-enter"
            style={{ transform: `translate(${-tilt.x * 4}px, ${-tilt.y * 4}px)` }}
          />
        </div>
      ) : null}
      <div className="relative flex min-w-0 flex-1 flex-col gap-2">
        {data.kicker ? (
          <span
            className="w-fit animate-enter rounded-pill px-2 py-0.5 text-[0.7rem] font-medium tracking-wide uppercase bg-[color-mix(in_oklab,var(--dash-accent,var(--primary))_10%,transparent)] text-[color:var(--dash-accent,var(--primary))]"
            style={{ "--stagger": 1 } as React.CSSProperties}
          >
            {data.kicker}
          </span>
        ) : null}
        <div className="animate-enter" style={{ "--stagger": 2 } as React.CSSProperties}>
          {data.href ? (
            <Link href={data.href} className="underline-offset-4 hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </div>
        {data.body ? (
          data.quote ? (
            <blockquote
              className="relative animate-enter pt-3 pl-7 text-sm text-muted-foreground italic"
              style={{ "--stagger": 3 } as React.CSSProperties}
            >
              <span
                aria-hidden
                className="type-display absolute -top-1 left-0 text-5xl leading-none not-italic text-[color:var(--dash-accent,var(--primary))]"
              >
                “
              </span>
              {data.body}
            </blockquote>
          ) : (
            <p
              className="animate-enter text-sm text-muted-foreground"
              style={{ "--stagger": 3 } as React.CSSProperties}
            >
              {data.body}
            </p>
          )
        ) : null}
        {data.actions && data.actions.length > 0 ? (
          <div
            className="mt-auto flex animate-enter flex-wrap gap-2 pt-1"
            style={{ "--stagger": 4 } as React.CSSProperties}
          >
            {data.actions.map((a, i) => (
              <Button key={a.href} asChild size="sm" variant={i === 0 ? "default" : "outline"}>
                <Link href={a.href}>{a.label}</Link>
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
