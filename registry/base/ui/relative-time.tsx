"use client";

/**
 * Relative time — "5 minutes ago", in a `<time>` that keeps itself right. However many are on the
 * page, one timer serves them all: it sleeps until the next one has to change, and stops while the
 * tab is hidden. The exact date is in a tooltip and in the `datetime` attribute.
 *
 *   <RelativeTime date={comment.createdAt} />
 *   <RelativeTime date={due} locale="fr-FR" format="short" maxDays={7} />
 *
 * Props: `date` (Date, ISO string or timestamp), `locale` (default: the browser's), `format` (`long`,
 * `short` or `narrow`), `maxDays` (further away than that, the plain date is written), `tooltip`
 * (default `true`; or your own content). Also exported: `formatRelativeTime(date, options)`.
 */
import * as React from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { cn } from "@/registry/core/lib/utils";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Largest first. A month and a year are averages: past a few weeks, nobody counts the days. */
const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365.25 * DAY],
  ["month", 30.44 * DAY],
  ["week", 7 * DAY],
  ["day", DAY],
  ["hour", HOUR],
  ["minute", MINUTE],
];

// Building an Intl formatter is slow, using one is not: a list of a hundred dates shares two.
const formatters = new Map<string, Intl.RelativeTimeFormat | Intl.DateTimeFormat>();
function cached<T extends Intl.RelativeTimeFormat | Intl.DateTimeFormat>(key: string, make: () => T): T {
  const known = formatters.get(key);
  if (known) return known as T;
  const made = make();
  formatters.set(key, made);
  return made;
}

export type RelativeTimeFormat = "long" | "short" | "narrow";
export interface RelativeTimeOptions {
  locale?: string;
  format?: RelativeTimeFormat;
  maxDays?: number;
  /** The moment to count from. Default: now. */
  now?: number;
}

function dateText(at: number, locale: string | undefined, now: number): string {
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  return cached(
    `date|${locale}|${sameYear}`,
    () => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) }),
  ).format(at);
}

/** "5 minutes ago", "in 2 days", "now"; the plain date once further than `maxDays`. */
function formatRelativeTime(date: Date | string | number, options: RelativeTimeOptions = {}): string {
  const { locale, format = "long", maxDays = Number.POSITIVE_INFINITY, now = Date.now() } = options;
  const at = new Date(date).getTime();
  if (Number.isNaN(at)) return "";
  const delta = at - now;
  const distance = Math.abs(delta);
  if (distance > maxDays * DAY) return dateText(at, locale, now);
  const relative = cached(
    `relative|${locale}|${format}`,
    () => new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: format }),
  );
  for (const [unit, size] of UNITS) {
    if (distance >= size) return relative.format(Math.trunc(delta / size), unit);
  }
  return relative.format(0, "second");
}

/** Milliseconds until the text of `at` can next change. */
function untilNextChange(at: number, now: number): number {
  const delta = at - now;
  const distance = Math.abs(delta);
  const size = distance < HOUR ? MINUTE : distance < DAY ? HOUR : DAY;
  // Counting up, a unit is completed; counting down, one is used up.
  const rest = delta <= 0 ? size - (distance % size) : (distance % size) + 1;
  return Math.max(SECOND, rest);
}

/* ── One timer for the page ──────────────────────────────────────────────── */

interface Entry {
  readonly at: number;
  readonly update: () => void;
}
const entries = new Set<Entry>();
let timer: ReturnType<typeof setTimeout> | undefined;

function schedule() {
  clearTimeout(timer);
  timer = undefined;
  if (entries.size === 0 || document.hidden) return;
  const now = Date.now();
  let next = DAY;
  for (const entry of entries) next = Math.min(next, untilNextChange(entry.at, now));
  timer = setTimeout(updateAll, next);
}
function updateAll() {
  for (const entry of entries) entry.update();
  schedule();
}
function onVisibility() {
  if (document.hidden) clearTimeout(timer);
  else updateAll();
}
function subscribe(entry: Entry) {
  if (entries.size === 0) document.addEventListener("visibilitychange", onVisibility);
  entries.add(entry);
  schedule();
  return () => {
    entries.delete(entry);
    if (entries.size === 0) document.removeEventListener("visibilitychange", onVisibility);
    schedule();
  };
}

export interface RelativeTimeProps extends Omit<React.ComponentProps<"time">, "dateTime" | "children"> {
  date: Date | string | number;
  /** A BCP 47 tag. Default: the browser's language. */
  locale?: string;
  /** "5 minutes ago", "5 min. ago" or "5m ago". Default `long`. */
  format?: RelativeTimeFormat;
  /** Further than this many days, write the date instead ("Dec 3"). */
  maxDays?: number;
  /** The exact date on hover: `true` (default), `false`, or your own content. */
  tooltip?: React.ReactNode;
}

function RelativeTime({
  date,
  locale,
  format = "long",
  maxDays,
  tooltip = true,
  className,
  ...props
}: RelativeTimeProps) {
  const at = new Date(date).getTime();
  const valid = !Number.isNaN(at);
  const text = () => formatRelativeTime(at, { locale, format, maxDays });
  // A string snapshot: a tick re-renders only the times whose words changed. `null` on the server and while
  // hydrating, so that a first live snapshot always follows.
  const live = React.useSyncExternalStore<string | null>(
    React.useCallback((update: () => void) => (valid ? subscribe({ at, update }) : () => {}), [at, valid]),
    text,
    () => null,
  );
  if (!valid) return null;

  const time = (
    <time
      data-slot="relative-time"
      dateTime={new Date(at).toISOString()}
      // The server's "now" is a little older than the browser's.
      suppressHydrationWarning
      className={cn("whitespace-nowrap tabular-nums", className)}
      {...props}
    >
      {/* The key swaps the server's words for the browser's: React keeps a text it was told not to compare. */}
      <React.Fragment key={live === null ? "server" : "live"}>{live ?? text()}</React.Fragment>
    </time>
  );
  if (tooltip === false || tooltip === null) return time;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{time}</TooltipTrigger>
      <TooltipContent>
        {tooltip === true
          ? cached(
              `full|${locale}`,
              () => new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "short" }),
            ).format(at)
          : tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export { formatRelativeTime, RelativeTime };
