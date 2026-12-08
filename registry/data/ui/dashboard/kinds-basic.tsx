"use client";

/**
 * The four "glance" kinds: stat, list, progress, chart. Each is a
 * pure function of its payload — no fetching, no app knowledge — so one renderer serves
 * every app, and the style's roles do the rest.
 *
 * v2: they arrive alive — numbers count up, lines draw themselves, bars and
 * rings fill — and they fill whatever tile the user resized them into, shedding detail
 * when it is small (a stat drops its sparkline, a chart its axis, a list its tail).
 */
import * as React from "react";
import { DashboardLink as Link } from "./link";
import { ChevronRightIcon } from "@/registry/core/lib/icons";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis } from "recharts";
import type { ChartData, ListData, ProgressData, ProgressItem, StatData } from "./types";

import { cn } from "@/registry/core/lib/utils";
import { useMotionPreset } from "@/registry/core/lib/motion";
import type { EffectPattern } from "@/registry/core/lib/roles";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/registry/data/ui/chart";

import { TONE_FILL, TONE_TEXT, formatValue, relativeTime } from "./format";
import { CountUp, useElementSize, useSvgId } from "./motion-bits";
import { TrameBar, useTrame, type TramePart } from "./trame";
import { DashDeltaChip, DashDonut, DashRings, DashSparkline } from "./viz";

type Served<T> = T;

/** An internal link when there is an href, a plain block otherwise. */
function MaybeLink({
  href,
  className,
  style,
  children,
}: {
  readonly href?: string | undefined;
  readonly className?: string | undefined;
  readonly style?: React.CSSProperties | undefined;
  readonly children: React.ReactNode;
}) {
  if (!href) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <Link
      href={href}
      style={style}
      className={cn(
        "press rounded-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        className,
      )}
    >
      {children}
    </Link>
  );
}

const stagger = (i: number) => ({ "--stagger": i }) as React.CSSProperties;

/* ── stat ──────────────────────────────────────────────────────────────── */

export function StatWidget({ data }: { readonly data: Served<StatData> }) {
  const [trameRef, pattern] = useTrame<HTMLDivElement>();
  const [sizeRef, size] = useElementSize<HTMLDivElement>();
  const one = data.items.length === 1;
  // Unmeasured (0) means "assume room": SSR, tests, and the first paint.
  const roomy = size.height === 0 || size.height >= (one ? 112 : 168);
  const wide = size.width === 0 || size.width >= 260;
  return (
    <div ref={trameRef} className="flex min-h-0 flex-1 flex-col">
      <div
        ref={sizeRef}
        className={cn("grid min-h-0 flex-1 gap-x-5 gap-y-4", one || !wide ? "grid-cols-1" : "grid-cols-2")}
      >
        {data.items.map((item, i) => (
          <MaybeLink
            key={i}
            href={item.href}
            style={stagger(i)}
            className="-m-1 flex min-w-0 animate-enter flex-col p-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-muted-foreground">{item.label}</span>
              {item.delta !== undefined ? <DashDeltaChip delta={item.delta} tone={item.tone} /> : null}
            </div>
            <CountUp
              value={item.value}
              format={(v) => formatValue(v, item.format, item.currency)}
              className={cn(
                "type-display block truncate leading-none tabular-nums",
                one ? "mt-2 text-5xl" : "mt-1 text-3xl",
                TONE_TEXT[item.tone ?? "default"],
              )}
            />
            {item.hint ? <div className="mt-1.5 truncate text-xs text-subtle-foreground">{item.hint}</div> : null}
            {item.trend && item.trend.length > 1 && roomy ? (
              <DashSparkline
                values={item.trend}
                pattern={pattern}
                ink={item.tone && item.tone !== "default" ? TONE_TEXT[item.tone] : "text-chart-1"}
                className={cn("mt-auto pt-2", one ? "h-14" : "h-9")}
              />
            ) : null}
          </MaybeLink>
        ))}
      </div>
    </div>
  );
}

/* ── list ──────────────────────────────────────────────────────────────── */

/** A tone that wants attention gets a breathing halo on its dot. */
const URGENT = new Set(["destructive", "warning"]);

export function ListWidget({ data, now }: { readonly data: Served<ListData>; readonly now?: Date | undefined }) {
  const [ref, size] = useElementSize<HTMLUListElement>();
  const [clipped, setClipped] = React.useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: size and item count are the re-measure triggers
  React.useEffect(() => {
    const el = ref.current;
    if (el) setClipped(el.scrollHeight > el.clientHeight + 1);
  }, [ref, size.height, data.items.length]);

  const more = data.total !== undefined && data.total > data.items.length ? data.total - data.items.length : 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ul
        ref={ref}
        className={cn(
          "-mx-2 flex min-h-0 flex-1 flex-col overflow-hidden",
          // A resized-small tile shows what fits and fades the rest, never a scrollbar.
          clipped && "mask-b-from-70%",
        )}
      >
        {data.items.map((item, i) => {
          const tone = item.tone ?? "default";
          return (
            <li key={item.id} className="animate-enter" style={stagger(i)}>
              <MaybeLink
                href={item.href}
                className="group/row flex items-center gap-3 px-2 py-1.5 transition-[translate,background-color] duration-fast ease-standard hover:translate-x-0.5"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    className="aspect-[2/3] w-8 shrink-0 rounded-sm bg-muted object-cover shadow-raised transition-transform duration-base ease-enter group-hover/row:scale-105"
                  />
                ) : (
                  <span aria-hidden className="relative size-2 shrink-0">
                    {URGENT.has(tone) ? (
                      <span
                        className={cn(
                          "dash-live absolute inset-0 animate-ping rounded-full opacity-50",
                          TONE_FILL[tone],
                        )}
                      />
                    ) : null}
                    <span className={cn("absolute inset-0 rounded-full", TONE_FILL[tone])} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm", TONE_TEXT[tone])}>{item.title}</span>
                  {item.subtitle ? (
                    <span className="block truncate text-xs text-muted-foreground">{item.subtitle}</span>
                  ) : null}
                </span>
                {item.meta || item.at ? (
                  <span className="shrink-0 rounded-pill bg-muted px-1.5 py-0.5 text-[0.7rem] text-muted-foreground tabular-nums">
                    {item.meta ?? (item.at ? relativeTime(item.at, now) : null)}
                  </span>
                ) : null}
              </MaybeLink>
            </li>
          );
        })}
      </ul>
      {more > 0 ? (
        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          and {more} more
          <ChevronRightIcon className="size-3" aria-hidden />
        </div>
      ) : null}
    </div>
  );
}

/* ── progress ──────────────────────────────────────────────────────────── */

/** A part without a tone: the accent first, then the sequential ramp (`--chart-2…5`). */
const PART_FILL = ["bg-[color:var(--dash-accent,var(--primary))]", "bg-chart-2", "bg-chart-3", "bg-chart-4"] as const;

/**
 * A split bar's stretches (`segments`), each its share of the track — over the item's
 * `max`, or over its `value` once past it, so the split still reads when the bar is full.
 */
function partsOf(item: ProgressItem): {
  readonly parts: readonly TramePart[];
  readonly key: readonly { readonly label: string; readonly value: number; readonly ink: string }[];
} | null {
  if (!item.segments || item.segments.length === 0) return null;
  const whole = Math.max(item.max, item.value);
  const key = item.segments.map((s, i) => ({
    label: s.label,
    value: s.value,
    ink: s.tone ? TONE_FILL[s.tone] : (PART_FILL[i] ?? PART_FILL[0]),
  }));
  return { parts: key.map((k) => ({ ratio: k.value / whole, ink: k.ink })), key };
}

export function ProgressWidget({ data }: { readonly data: Served<ProgressData> }) {
  const [ref, pattern] = useTrame<HTMLDivElement>();
  return (
    <div ref={ref} className="flex min-h-0 flex-1 flex-col">
      {data.display === "ring" ? (
        <ProgressRings data={data} pattern={pattern} />
      ) : (
        <div className="flex flex-col gap-4">
          {data.items.map((item, i) => {
            const tone = item.tone ?? "default";
            const split = partsOf(item);
            return (
              <div key={i} className="flex animate-enter flex-col gap-1.5" style={stagger(i)}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm">{item.label}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    <CountUp
                      value={item.value}
                      format={(v) => formatValue(v, item.format, item.currency)}
                      className={cn("type-display text-lg", TONE_TEXT[tone])}
                    />{" "}
                    / {formatValue(item.max, item.format, item.currency)}
                  </span>
                </div>
                <TrameBar
                  ratio={item.value / item.max}
                  pattern={pattern}
                  ink={TONE_FILL[tone]}
                  label={item.label}
                  parts={split?.parts}
                />
                {split ? (
                  <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {split.key.map((k) => (
                      <span key={k.label} className="flex items-center gap-1.5">
                        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", k.ink)} />
                        {k.label}{" "}
                        <span className="text-foreground tabular-nums">
                          {formatValue(k.value, item.format, item.currency)}
                        </span>
                      </span>
                    ))}
                  </span>
                ) : item.hint ? (
                  <span className="text-xs text-subtle-foreground">{item.hint}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
      {data.legend && data.legend.length > 0 ? (
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 text-xs text-muted-foreground">
          {data.legend.map((l, i) => (
            <span key={l} className="animate-enter" style={stagger(i + data.items.length)}>
              {l}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ProgressRings({ data, pattern }: { readonly data: Served<ProgressData>; readonly pattern: EffectPattern }) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const items: readonly ProgressItem[] = data.items;
  const lead = items[0];
  if (!lead) return null;
  const leadPct = Math.round((lead.value / lead.max) * 100);
  // Side by side when the tile is wide enough, the legend under the rings otherwise.
  const side = size.width === 0 || size.width >= 280;
  return (
    <div ref={ref} className={cn("flex min-h-0 flex-1 items-center gap-5", side ? "flex-row" : "flex-col")}>
      <DashRings
        pattern={pattern}
        className="w-32 max-w-full shrink-0"
        items={items.map((it) => ({
          label: it.label,
          ratio: it.value / it.max,
          tone: it.tone,
        }))}
      >
        <CountUp
          value={leadPct}
          format={(v) => `${Math.round(v)} %`}
          className={cn("type-display text-2xl leading-none tabular-nums", TONE_TEXT[lead.tone ?? "default"])}
        />
      </DashRings>
      <ul className="flex min-w-0 flex-1 flex-col justify-center gap-2 self-stretch">
        {items.slice(0, 3).map((it, i) => (
          <li
            key={i}
            role="progressbar"
            aria-label={it.label}
            aria-valuenow={Math.round(Math.min(1, it.value / it.max) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="flex animate-enter flex-col"
            style={stagger(i + 1)}
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", TONE_FILL[it.tone ?? "default"])} />
              <span className="truncate">{it.label}</span>
            </span>
            <span className="text-sm tabular-nums">
              <span className={cn("type-display", TONE_TEXT[it.tone ?? "default"])}>
                {formatValue(it.value, it.format, it.currency)}
              </span>
              <span className="text-subtle-foreground"> / {formatValue(it.max, it.format, it.currency)}</span>
            </span>
            {it.hint ? <span className="truncate text-xs text-subtle-foreground">{it.hint}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── chart ─────────────────────────────────────────────────────────────── */

/** Sequential series walk `--chart-1…5`; categorical ones `--cat-1…8` (fixed order). */
const seriesColor = (i: number, palette: ChartData["palette"]): string =>
  palette === "categorical" ? `var(--cat-${(i % 8) + 1})` : `var(--chart-${(i % 5) + 1})`;

/** The dither cell an area is filled with, in the active trame (ASCII falls back to dots). */
function TramePattern({
  id,
  color,
  pattern,
}: {
  readonly id: string;
  readonly color: string;
  readonly pattern: EffectPattern;
}) {
  if (pattern === "block") {
    return (
      <pattern id={id} width={4} height={4} patternUnits="userSpaceOnUse">
        <rect width={3} height={3} fill={color} />
      </pattern>
    );
  }
  const [pitch, r] = pattern === "led" ? [5.5, 1.5] : [4, 1.15];
  return (
    <pattern id={id} width={pitch} height={pitch} patternUnits="userSpaceOnUse">
      <circle cx={pitch / 2} cy={pitch / 2} r={r} fill={color} />
    </pattern>
  );
}

export function ChartWidget({ data }: { readonly data: Served<ChartData> }) {
  if (data.type === "donut") return <DonutChart data={data} />;
  return <CartesianChart data={data} />;
}

function CartesianChart({ data }: { readonly data: Served<ChartData> }) {
  const preset = useMotionPreset();
  const [trameRef, pattern] = useTrame<HTMLDivElement>();
  const [sizeRef, size] = useElementSize<HTMLDivElement>();
  const fillId = useSvgId("dash-area");

  const config: ChartConfig = Object.fromEntries(
    data.series.map((s, i) => [`s${i}`, { label: s.label, color: seriesColor(i, data.palette) }]),
  );
  const rows = data.x.map((x, xi) => ({
    x,
    ...Object.fromEntries(data.series.map((s, si) => [`s${si}`, s.values[xi]])),
  }));
  const fmt = (v: unknown) => (typeof v === "number" ? formatValue(v, data.format, data.currency) : String(v));
  // A narrow or short tile keeps the shape and drops the words.
  const axis = size.width === 0 || (size.width >= 220 && size.height >= 110);
  const anim = {
    isAnimationActive: !preset.reduced,
    animationDuration: Math.round(preset.duration.slower * 3000),
    animationEasing: "ease-out" as const,
  };
  const margin = { left: 4, right: 4, top: 8, bottom: axis ? 0 : 4 };

  return (
    <div ref={trameRef} className="flex min-h-0 flex-1 flex-col gap-2">
      <div ref={sizeRef} className="min-h-32 flex-1">
        <ChartContainer config={config} className="aspect-auto size-full">
          {data.type === "line" ? (
            <LineChart data={rows} margin={margin}>
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              {axis ? <XAxis dataKey="x" tickLine={false} axisLine={false} tickMargin={6} minTickGap={8} /> : null}
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmt(v)} />} />
              {data.series.map((_, i) => (
                <Line
                  key={i}
                  dataKey={`s${i}`}
                  type="monotone"
                  stroke={`var(--color-s${i})`}
                  strokeWidth={2.25}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  {...anim}
                />
              ))}
            </LineChart>
          ) : data.type === "area" ? (
            <AreaChart data={rows} margin={margin}>
              <defs>
                {data.series.map((_, i) => (
                  <TramePattern key={i} id={`${fillId}-${i}`} color={`var(--color-s${i})`} pattern={pattern} />
                ))}
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              {axis ? <XAxis dataKey="x" tickLine={false} axisLine={false} tickMargin={6} minTickGap={8} /> : null}
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmt(v)} />} />
              {data.series.map((_, i) => (
                <Area
                  key={i}
                  dataKey={`s${i}`}
                  type="monotone"
                  stroke={`var(--color-s${i})`}
                  strokeWidth={2.25}
                  fill={`url(#${fillId}-${i})`}
                  fillOpacity={0.9}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  {...anim}
                />
              ))}
            </AreaChart>
          ) : (
            <BarChart data={rows} margin={margin} barCategoryGap="18%">
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              {axis ? <XAxis dataKey="x" tickLine={false} axisLine={false} tickMargin={6} minTickGap={8} /> : null}
              <ChartTooltip
                cursor={{ className: "fill-accent" }}
                content={<ChartTooltipContent formatter={(v) => fmt(v)} />}
              />
              {data.series.map((_, i) => (
                <Bar
                  key={i}
                  dataKey={`s${i}`}
                  fill={`var(--color-s${i})`}
                  radius={3}
                  {...anim}
                  animationBegin={Math.round(preset.stagger * 2000 * i)}
                />
              ))}
            </BarChart>
          )}
        </ChartContainer>
      </div>
      {data.series.length > 1 ? <SeriesLegend data={data} /> : null}
    </div>
  );
}

/** Direct labels, not a hover-only legend (globals.css chart rules). */
function SeriesLegend({ data }: { readonly data: Served<ChartData> }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {data.series.map((s, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-xs" style={{ background: seriesColor(i, data.palette) }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/** A donut of `series[0]` across the `x` labels, with labels beside it. */
function DonutChart({ data }: { readonly data: Served<ChartData> }) {
  const [active, setActive] = React.useState<number | null>(null);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const values = data.series[0]?.values ?? [];
  // A donut is categorical by nature: one colour per slice.
  const slices = data.x.map((label, i) => ({
    label,
    value: values[i] ?? 0,
    color: `var(--cat-${(i % 8) + 1})`,
  }));
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0);
  const fmt = (v: number) => formatValue(v, data.format, data.currency);
  const focus = active !== null ? slices[active] : undefined;
  const side = size.width === 0 || size.width >= 260;
  return (
    <div ref={ref} className={cn("flex min-h-0 flex-1 items-center gap-4", side ? "flex-row" : "flex-col")}>
      <DashDonut slices={slices} active={active} onActive={setActive} className="w-32 max-w-full shrink-0">
        <span className="type-display text-lg leading-none tabular-nums">{fmt(focus ? focus.value : total)}</span>
        <span className="mt-0.5 max-w-[70%] truncate text-[0.65rem] text-muted-foreground">
          {focus ? focus.label : (data.series[0]?.label ?? "Total")}
        </span>
      </DashDonut>
      <ul className="flex min-w-0 flex-1 flex-col justify-center gap-1 self-stretch text-xs">
        {slices.map((s, i) => (
          <li
            key={s.label}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className={cn(
              "flex animate-enter items-center gap-2 rounded-sm px-1 py-0.5 transition-colors duration-fast",
              active === i && "bg-accent",
            )}
            style={stagger(i)}
          >
            <span aria-hidden className="size-2 shrink-0 rounded-xs" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {total > 0 ? Math.round((Math.max(0, s.value) / total) * 100) : 0} %
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
