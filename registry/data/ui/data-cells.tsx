"use client";
import * as React from "react";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Check, ExternalLink, Minus, Star } from "@/registry/core/lib/icons";
/**
 * Data cells — small renderers for one table cell, usable in a `data-table`
 * (`overrides.cell`), a plain `table`, a list or a card: progress, sparkline,
 * bars, delta, badge (tone map), user, avatar stack, rating, money, number,
 * date, relative time, boolean, link, image, tags and ring.
 *
 * Each takes the RAW value (a number, an ISO date, an array) and only formats
 * it, so a table keeps sorting and filtering on the value itself: keep the
 * column's accessor on the raw field and render it with a cell.
 *
 *   overrides={{ cell: { progress: (r) => <ProgressCell value={r.progress} thresholds={{ danger: 90 }} /> } }}
 *   <TableCell><MoneyCell value={1290.5} currency="EUR" /></TableCell>
 *
 * Texts are English; pass `locale` for numbers and dates, `labels` where a cell writes words.
 */
import { Slot } from "@/registry/core/lib/slot";
import { cn, useActiveEffect } from "@/registry/core/lib/utils";
import { effectFill, type FillMode, resolveFillMode } from "@/registry/data/lib/effect-fill";
import {
  DeltaChip,
  type DeltaChipProps,
  type MeterThresholds,
  MICRO_TONE,
  type MicroTone,
  ProgressRing,
  SparkBars,
  Sparkline,
  thresholdTone,
} from "@/registry/data/ui/micro-chart";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

/* ── shared ────────────────────────────────────────────────────────────── */

/** The quiet dash of an empty cell, never a gap a reader mistakes for a bug. */
function EmptyCell({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span data-slot="data-cell-empty" className={cn("text-subtle-foreground", className)} {...props}>
      <span aria-hidden>—</span>
      <span className="sr-only">empty</span>
    </span>
  );
}

const isBlank = (v: unknown) => v == null || v === "" || (typeof v === "number" && Number.isNaN(v));

const toDate = (v: string | number | Date): Date => (v instanceof Date ? v : new Date(v));

/** `12.3K`, `4.5M` — short numbers for tight columns. */
export function formatCompact(value: number, locale = "en"): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatMoney(
  value: number,
  { currency = "EUR", locale = "en", compact = false }: { currency?: string; locale?: string; compact?: boolean } = {},
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...(compact
      ? { notation: "compact", maximumFractionDigits: 1 }
      : { maximumFractionDigits: Math.abs(value) >= 1000 || Number.isInteger(value) ? 0 : 2 }),
  }).format(value);
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** "3 hours ago", "in 2 days"; under a minute, "now". */
export function formatRelative(value: string | number | Date, now: Date = new Date(), locale = "en"): string {
  const secs = (toDate(value).getTime() - now.getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
  }
  return rtf.format(0, "second");
}

/* ── tones (badges, tags) ──────────────────────────────────────────────── */

export type CellTone =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";

/**
 * Status tones tint the badge; the chart tones keep a neutral badge and colour
 * its dot (their inks are not text colours on every palette).
 */
const TONE_BADGE: Record<CellTone, { badge: string; dot: string }> = {
  neutral: { badge: "bg-muted text-muted-foreground", dot: "bg-subtle-foreground" },
  primary: { badge: "bg-primary/12 text-primary", dot: "bg-primary" },
  success: { badge: "bg-success/12 text-success", dot: "bg-success" },
  warning: { badge: "bg-warning/18 text-warning-ink", dot: "bg-warning" },
  destructive: { badge: "bg-destructive/12 text-destructive", dot: "bg-destructive" },
  info: { badge: "bg-info/12 text-info", dot: "bg-info" },
  "chart-1": { badge: "bg-muted text-foreground", dot: "bg-chart-1" },
  "chart-2": { badge: "bg-muted text-foreground", dot: "bg-chart-2" },
  "chart-3": { badge: "bg-muted text-foreground", dot: "bg-chart-3" },
  "chart-4": { badge: "bg-muted text-foreground", dot: "bg-chart-4" },
  "chart-5": { badge: "bg-muted text-foreground", dot: "bg-chart-5" },
};

export const cellToneClasses = (tone: CellTone) => TONE_BADGE[tone];

/* ── progress ──────────────────────────────────────────────────────────── */

/** The progress bar: grows in on mount, flat, dot or dither fill (`mode`). */
function CellMeter({
  value,
  max,
  tone,
  thresholds,
  mode,
  label = "Progress",
  className,
}: {
  value: number;
  max: number;
  label?: string;
  tone: MicroTone;
  thresholds: MeterThresholds | undefined;
  mode: FillMode;
  className?: string;
}) {
  const [grown, setGrown] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const ratio = Math.min(1, Math.max(0, value / (max || 1)));
  const ink = thresholdTone(value, thresholds, tone);
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      data-slot="data-cell-meter"
      data-tone={ink}
      className={cn(
        "relative block h-1.5 w-full overflow-hidden rounded-full",
        mode !== "default" && "h-2",
        MICRO_TONE[ink] || "text-primary",
        className,
      )}
    >
      <span aria-hidden className="absolute inset-0 bg-current opacity-15" />
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 rounded-full transition-[width] duration-slow ease-enter motion-reduced:transition-none",
          mode === "default" && "bg-current",
        )}
        style={{
          width: grown ? `${ratio * 100}%` : "0%",
          ...(mode === "default" ? null : effectFill("currentColor", mode)),
        }}
      />
    </span>
  );
}

export interface ProgressCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number | null | undefined;
  max?: number;
  tone?: MicroTone;
  /** Warning / destructive ink past these values (in the value's unit). */
  thresholds?: MeterThresholds;
  /** The figure next to the bar: default the percentage; `false` hides it; a function formats it. */
  showValue?: boolean | ((value: number, max: number) => React.ReactNode);
  /** "below" puts the figure under the bar, for wider columns. */
  layout?: "inline" | "below";
  /** Bar fill: flat, dot matrix or dither. Follows the active effect when omitted. */
  mode?: FillMode;
  /** Roll the percentage as an odometer when it changes. Default false (a table can hold many cells). */
  roll?: boolean;
  /** Accessible name of the bar. Default "Progress". */
  label?: string;
}

function ProgressCell({
  value,
  max = 100,
  tone = "primary",
  thresholds,
  showValue = true,
  layout = "inline",
  mode: modeProp,
  roll = false,
  label,
  className,
  ...props
}: ProgressCellProps) {
  const mode = resolveFillMode(modeProp, useActiveEffect());
  if (isBlank(value)) return <EmptyCell />;
  const v = value as number;
  const percent = Math.round((v / (max || 1)) * 100);
  const text =
    showValue === false ? null : typeof showValue === "function" ? (
      showValue(v, max)
    ) : roll ? (
      <NumberRoll value={percent} suffix="%" duration={500} />
    ) : (
      `${percent}%`
    );
  return (
    <span
      data-slot="data-cell-progress"
      className={cn(
        "flex min-w-24 items-center gap-2",
        layout === "below" && "flex-col items-stretch gap-1",
        className,
      )}
      {...props}
    >
      <CellMeter label={label} value={v} max={max} tone={tone} thresholds={thresholds} mode={mode} className="flex-1" />
      {text != null && (
        <span
          data-slot="data-cell-progress-value"
          className={cn("shrink-0 text-xs tabular-nums text-muted-foreground", layout === "inline" && "w-9 text-right")}
        >
          {text}
        </span>
      )}
    </span>
  );
}

/* ── ring ──────────────────────────────────────────────────────────────── */

export interface RingCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number | null | undefined;
  max?: number;
  tone?: MicroTone;
  thresholds?: MeterThresholds;
  size?: number;
  /** Write the percentage beside the ring. Default true. */
  showValue?: boolean;
}

function RingCell({
  value,
  max = 100,
  tone = "primary",
  thresholds,
  size = 20,
  showValue = true,
  className,
  ...props
}: RingCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const v = value as number;
  return (
    <span data-slot="data-cell-ring" className={cn("inline-flex items-center gap-1.5", className)} {...props}>
      <ProgressRing value={v} max={max} size={size} thickness={3} tone={tone} thresholds={thresholds} />
      {showValue && <span className="text-xs tabular-nums">{Math.round((v / (max || 1)) * 100)}%</span>}
    </span>
  );
}

/* ── sparkline, bars, delta ────────────────────────────────────────────── */

function SparklineCell({ values, className, ...props }: React.ComponentProps<typeof Sparkline>) {
  if (!values || values.length < 2) return <EmptyCell />;
  return <Sparkline data-slot="data-cell-sparkline" values={values} className={cn("h-6 w-20", className)} {...props} />;
}

function BarsCell({ values, className, ...props }: React.ComponentProps<typeof SparkBars>) {
  if (!values || values.length === 0) return <EmptyCell />;
  return <SparkBars data-slot="data-cell-bars" values={values} className={cn("h-6 w-20", className)} {...props} />;
}

export interface DeltaCellProps extends Omit<DeltaChipProps, "value"> {
  value: number | null | undefined;
}

function DeltaCell({ value, ...props }: DeltaCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  return <DeltaChip data-slot="data-cell-delta" value={value as number} {...props} />;
}

/* ── badge (enum) ──────────────────────────────────────────────────────── */

export interface BadgeOption {
  label?: string;
  tone?: CellTone;
}

export interface BadgeCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: string | number | boolean | null | undefined;
  /** Value → label and tone. An unknown value shows itself, neutral. */
  options?: Readonly<Record<string, BadgeOption>>;
  /** Show the tone's dot. Default true. */
  dot?: boolean;
}

function BadgeCell({ value, options, dot = true, className, ...props }: BadgeCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const key = String(value);
  const opt = options?.[key];
  const tone = TONE_BADGE[opt?.tone ?? "neutral"];
  return (
    <Badge
      data-slot="data-cell-badge"
      data-value={key}
      variant="outline"
      className={cn("gap-1.5 border-transparent", tone.badge, className)}
      {...props}
    >
      {dot && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", tone.dot)} />}
      {opt?.label ?? key}
    </Badge>
  );
}

/* ── tags ──────────────────────────────────────────────────────────────── */

export type CellTag = string | { label: string; tone?: CellTone };

export interface TagsCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  tags: readonly CellTag[] | null | undefined;
  /** Shown before "+N". Default 3. */
  max?: number;
  /** A tone per tag label, for plain-string tags. */
  tones?: Readonly<Record<string, CellTone>>;
  /** Let the tags wrap to more lines. Default false: one line, the row keeps its height. */
  wrap?: boolean;
}

function TagsCell({ tags, max = 3, tones, wrap = false, className, ...props }: TagsCellProps) {
  if (!tags || tags.length === 0) return <EmptyCell />;
  const all = tags.map((t) => (typeof t === "string" ? { label: t, tone: tones?.[t] } : t));
  const shown = all.slice(0, max);
  const rest = all.slice(max);
  return (
    <span
      data-slot="data-cell-tags"
      className={cn("flex items-center gap-1", wrap ? "flex-wrap" : "flex-nowrap", className)}
      {...props}
    >
      {shown.map((t) => (
        <Badge
          key={t.label}
          data-slot="data-cell-tag"
          variant="outline"
          className={cn("border-transparent font-normal", TONE_BADGE[t.tone ?? "neutral"].badge)}
        >
          {t.label}
        </Badge>
      ))}
      {rest.length > 0 && (
        <Badge
          data-slot="data-cell-tags-more"
          variant="outline"
          title={rest.map((t) => t.label).join(", ")}
          className="font-normal text-muted-foreground"
        >
          +{rest.length}
        </Badge>
      )}
    </span>
  );
}

/* ── user, avatar stack ────────────────────────────────────────────────── */

export interface CellUser {
  name: string;
  src?: string;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export interface UserCellProps extends React.ComponentProps<"span"> {
  name: string | null | undefined;
  /** A second line: an email, a role. */
  description?: React.ReactNode;
  src?: string;
  size?: "sm" | "default";
}

function UserCell({ name, description, src, size = "sm", className, ...props }: UserCellProps) {
  if (!name) return <EmptyCell />;
  return (
    <span data-slot="data-cell-user" className={cn("flex min-w-0 items-center gap-2", className)} {...props}>
      <Avatar size={size}>
        {src && <AvatarImage src={src} alt="" />}
        <AvatarFallback className="bg-secondary text-2xs font-medium text-secondary-foreground group-data-[size=sm]/avatar:text-2xs">
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="flex min-w-0 flex-col leading-tight">
        <span data-slot="data-cell-user-name" className="truncate font-medium">
          {name}
        </span>
        {description != null && (
          <span data-slot="data-cell-user-description" className="truncate text-xs text-muted-foreground">
            {description}
          </span>
        )}
      </span>
    </span>
  );
}

export interface AvatarStackCellProps extends Omit<React.ComponentProps<"div">, "children"> {
  users: readonly CellUser[] | null | undefined;
  /** Faces shown before "+N". Default 3. */
  max?: number;
}

function AvatarStackCell({ users, max = 3, className, ...props }: AvatarStackCellProps) {
  if (!users || users.length === 0) return <EmptyCell />;
  const rest = users.length - max;
  return (
    <AvatarGroup
      data-slot="data-cell-avatar-stack"
      role="group"
      aria-label={users.map((u) => u.name).join(", ")}
      className={cn("-space-x-1 *:data-[slot=avatar]:ring-card", className)}
      {...props}
    >
      {users.slice(0, max).map((u) => (
        <Avatar key={u.name} size="sm" title={u.name}>
          {u.src && <AvatarImage src={u.src} alt="" />}
          <AvatarFallback className="bg-secondary text-2xs font-medium text-secondary-foreground group-data-[size=sm]/avatar:text-2xs">
            {initials(u.name)}
          </AvatarFallback>
        </Avatar>
      ))}
      {rest > 0 && (
        <AvatarGroupCount
          className="size-6 text-2xs ring-card"
          title={users
            .slice(max)
            .map((u) => u.name)
            .join(", ")}
        >
          +{rest}
        </AvatarGroupCount>
      )}
    </AvatarGroup>
  );
}

/* ── rating ────────────────────────────────────────────────────────────── */

export interface RatingCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number | null | undefined;
  max?: number;
  /** Write the figure after the stars. Default false. */
  showValue?: boolean;
}

function RatingCell({ value, max = 5, showValue = false, className, ...props }: RatingCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const v = Math.max(0, Math.min(max, value as number));
  return (
    <span
      role="img"
      aria-label={`${v} out of ${max}`}
      data-slot="data-cell-rating"
      className={cn("inline-flex items-center gap-0.5", className)}
      {...props}
    >
      {Array.from({ length: max }, (_, i) => {
        const fill = Math.max(0, Math.min(1, v - i));
        return (
          <span key={i} aria-hidden className="relative inline-flex size-3.5">
            <Star className="absolute inset-0 size-3.5 text-muted-foreground/40" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="size-3.5 fill-current text-warning" />
              </span>
            )}
          </span>
        );
      })}
      {showValue && <span className="ml-1 text-xs tabular-nums text-muted-foreground">{v.toFixed(1)}</span>}
    </span>
  );
}

/* ── money, number ─────────────────────────────────────────────────────── */

export interface MoneyCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number | null | undefined;
  currency?: string;
  locale?: string;
  compact?: boolean;
  /** Negative amounts in destructive ink, positive with a "+" in success. Default false. */
  signed?: boolean;
}

function MoneyCell({
  value,
  currency = "EUR",
  locale = "en",
  compact = false,
  signed = false,
  className,
  ...props
}: MoneyCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const v = value as number;
  const text = formatMoney(v, { currency, locale, compact });
  return (
    <span
      data-slot="data-cell-money"
      title={compact ? formatMoney(v, { currency, locale }) : undefined}
      className={cn(
        "whitespace-nowrap tabular-nums",
        signed && v < 0 && "text-destructive",
        signed && v > 0 && "text-success",
        className,
      )}
      {...props}
    >
      {signed && v > 0 ? "+" : ""}
      {text}
    </span>
  );
}

export interface NumberCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number | null | undefined;
  /** `12.3K` instead of `12,345`. */
  compact?: boolean;
  /** Fixed decimals. */
  precision?: number;
  /** A quiet suffix: "ms", "%", "kg". */
  unit?: string;
  locale?: string;
}

function NumberCell({ value, compact = false, precision, unit, locale = "en", className, ...props }: NumberCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const v = value as number;
  const text = compact
    ? formatCompact(v, locale)
    : v.toLocaleString(locale, {
        ...(precision != null ? { minimumFractionDigits: precision, maximumFractionDigits: precision } : {}),
      });
  return (
    <span
      data-slot="data-cell-number"
      title={compact ? v.toLocaleString(locale) : undefined}
      className={cn("whitespace-nowrap tabular-nums", className)}
      {...props}
    >
      {text}
      {unit && <span className="ml-0.5 text-xs text-muted-foreground">{unit}</span>}
    </span>
  );
}

/* ── dates ─────────────────────────────────────────────────────────────── */

const DATE_STYLES: Record<"date" | "datetime" | "time", Intl.DateTimeFormatOptions> = {
  date: { year: "numeric", month: "short", day: "numeric" },
  datetime: { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" },
  time: { hour: "2-digit", minute: "2-digit" },
};

export interface DateCellProps extends Omit<React.ComponentProps<"time">, "children"> {
  value: string | number | Date | null | undefined;
  format?: "date" | "datetime" | "time" | Intl.DateTimeFormatOptions;
  locale?: string;
}

function DateCell({ value, format = "date", locale = "en", className, ...props }: DateCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const d = toDate(value as string | number | Date);
  if (Number.isNaN(d.getTime())) return <span>{String(value)}</span>;
  const opts = typeof format === "string" ? DATE_STYLES[format] : format;
  return (
    <time
      data-slot="data-cell-date"
      dateTime={d.toISOString()}
      title={d.toLocaleString(locale, { dateStyle: "full", timeStyle: "short" })}
      className={cn("whitespace-nowrap tabular-nums", className)}
      {...props}
    >
      {d.toLocaleString(locale, opts)}
    </time>
  );
}

export interface RelativeTimeCellProps extends Omit<React.ComponentProps<"time">, "children"> {
  value: string | number | Date | null | undefined;
  /** "Now" to measure from; pass it for stable renders (tests, SSR). */
  now?: Date;
  locale?: string;
}

function RelativeTimeCell({ value, now, locale = "en", className, ...props }: RelativeTimeCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const d = toDate(value as string | number | Date);
  if (Number.isNaN(d.getTime())) return <span>{String(value)}</span>;
  return (
    <time
      data-slot="data-cell-relative-time"
      dateTime={d.toISOString()}
      title={d.toLocaleString(locale, { dateStyle: "full", timeStyle: "short" })}
      className={cn("whitespace-nowrap text-muted-foreground", className)}
      {...props}
    >
      {formatRelative(d, now, locale)}
    </time>
  );
}

/* ── boolean ───────────────────────────────────────────────────────────── */

export interface BooleanCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: boolean | null | undefined;
  /** "icon" = ✓ / –, "text" = Yes / No, "dot" = a status dot and the word. */
  variant?: "icon" | "text" | "dot";
  labels?: { true?: string; false?: string };
}

function BooleanCell({ value, variant = "icon", labels, className, ...props }: BooleanCellProps) {
  if (value == null) return <EmptyCell />;
  const word = value ? (labels?.true ?? "Yes") : (labels?.false ?? "No");
  return (
    <span
      data-slot="data-cell-boolean"
      data-value={value}
      className={cn("inline-flex items-center gap-1.5", className)}
      {...props}
    >
      {variant === "icon" ? (
        value ? (
          <Check role="img" aria-label={word} className="size-4 text-success" />
        ) : (
          <Minus role="img" aria-label={word} className="size-4 text-subtle-foreground" />
        )
      ) : (
        <>
          {variant === "dot" && (
            <span
              aria-hidden
              className={cn("size-1.5 rounded-full", value ? "bg-success" : "bg-subtle-foreground/60")}
            />
          )}
          <span className={cn(!value && "text-muted-foreground")}>{word}</span>
        </>
      )}
    </span>
  );
}

/* ── link ──────────────────────────────────────────────────────────────── */

export interface LinkCellProps extends React.ComponentProps<"a"> {
  /** Render your router's link instead of `<a>`. */
  asChild?: boolean;
  /** Opens in a new tab with an arrow. Default: true for an absolute http(s) URL. */
  external?: boolean;
}

/** A link that never triggers the row's own click. */
function LinkCell({ asChild = false, external, href, className, children, onClick, ...props }: LinkCellProps) {
  const ext = external ?? /^https?:\/\//.test(href ?? "");
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="data-cell-link"
      href={href}
      {...(ext && !asChild ? { target: "_blank", rel: "noreferrer" } : {})}
      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate rounded-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          <span className="truncate">{children ?? href}</span>
          {ext && <ExternalLink aria-hidden className="size-3 shrink-0 opacity-60" />}
        </>
      )}
    </Comp>
  );
}

/* ── image ─────────────────────────────────────────────────────────────── */

export interface ImageCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  src: string | null | undefined;
  alt?: string;
  /** Px. Default 32. */
  size?: number;
  shape?: "square" | "circle";
}

function ImageCell({ src, alt = "", size = 32, shape = "square", className, style, ...props }: ImageCellProps) {
  if (!src) return <EmptyCell />;
  return (
    <span
      data-slot="data-cell-image"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden border border-line bg-muted align-middle",
        shape === "circle" ? "rounded-full" : "rounded-sm",
        className,
      )}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="size-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    </span>
  );
}

/* ── status with a threshold, for any figure ───────────────────────────── */

export interface ValueCellProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number | null | undefined;
  thresholds?: MeterThresholds;
  format?: (value: number) => React.ReactNode;
}

/** A figure that turns warning / destructive past thresholds (latency, error rate). */
function ValueCell({ value, thresholds, format, className, ...props }: ValueCellProps) {
  if (isBlank(value)) return <EmptyCell />;
  const v = value as number;
  const tone = thresholdTone(v, thresholds, "current");
  return (
    <span
      data-slot="data-cell-value"
      data-tone={tone}
      className={cn(
        "whitespace-nowrap tabular-nums",
        tone === "warning" && "text-warning-ink",
        tone === "destructive" && "font-medium text-destructive",
        className,
      )}
      {...props}
    >
      {format ? format(v) : v.toLocaleString("en")}
    </span>
  );
}

export {
  AvatarStackCell,
  BadgeCell,
  BarsCell,
  BooleanCell,
  DateCell,
  DeltaCell,
  EmptyCell,
  ImageCell,
  LinkCell,
  MoneyCell,
  NumberCell,
  ProgressCell,
  RatingCell,
  RelativeTimeCell,
  RingCell,
  SparklineCell,
  TagsCell,
  UserCell,
  ValueCell,
};
