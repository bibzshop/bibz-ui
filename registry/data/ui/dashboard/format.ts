/**
 * Formatting for widget payloads, in English (`LOCALE`). Pure, so the renderers
 * stay dumb and tests can pin "now".
 */
import type { WidgetNumberFormat, WidgetTone } from "./types";

export const LOCALE = "en-US";

/** The Intl options of a widget number; `null` for durations (not a number format). */
export function numberFormatOf(
  value: number,
  format: WidgetNumberFormat | undefined,
  currency?: string,
  decimals?: number,
): Intl.NumberFormatOptions | null {
  const digits = (fallback: number): Intl.NumberFormatOptions =>
    decimals === undefined
      ? { maximumFractionDigits: fallback }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  switch (format) {
    case "currency":
      return { style: "currency", currency: currency ?? "EUR", ...digits(Math.abs(value) >= 100 ? 0 : 2) };
    case "percent":
      return { style: "percent", ...digits(0) };
    case "duration":
      return null;
    default:
      return digits(Number.isInteger(value) ? 0 : 1);
  }
}

/** A widget number in its declared format. `duration` is minutes. */
export function formatValue(
  value: number,
  format: WidgetNumberFormat | undefined,
  currency?: string,
  decimals?: number,
): string {
  const options = numberFormatOf(value, format, currency, decimals);
  if (options) return new Intl.NumberFormat(LOCALE, options).format(value);
  const minutes = Math.round(value);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${String(m).padStart(2, "0")}m`;
}

/** `2:30 PM` in the user's zone. */
export function clockTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/* ── tones → status roles ──────────────────────────────────────────────── */

/** Text colour of a tone. `default` keeps the surrounding foreground. */
export const TONE_TEXT: Record<WidgetTone, string> = {
  default: "",
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  destructive: "text-destructive",
};

/** A small filled marker (list bullet, timeline block). */
export const TONE_FILL: Record<WidgetTone, string> = {
  default: "bg-[color:var(--dash-accent,var(--primary))]",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  destructive: "bg-destructive",
};

/** A quiet wash behind a tinted element. */
export const TONE_TINT: Record<WidgetTone, string> = {
  default: "bg-[color-mix(in_oklab,var(--dash-accent,var(--primary))_10%,transparent)]",
  success: "bg-success/10",
  warning: "bg-warning/10",
  info: "bg-info/10",
  destructive: "bg-destructive/10",
};

/** Ink for `currentColor` drawings (sparklines, rings): the app accent by default. */
export const TONE_INK: Record<WidgetTone, string> = {
  default: "text-[color:var(--dash-accent,var(--primary))]",
  success: "text-success",
  warning: "text-warning",
  info: "text-info",
  destructive: "text-destructive",
};

/** "+12%" / "−4%" — a signed change, one decimal under 10. */
export function formatDelta(pct: number): string {
  const abs = Math.abs(pct);
  const n = new Intl.NumberFormat(LOCALE, {
    maximumFractionDigits: abs < 10 ? 1 : 0,
  }).format(abs);
  return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${n}%`;
}

/** "Thu, Oct 16" for a `YYYY-MM-DD` (read at noon UTC: no zone can shift the day). */
export function shortDay(date: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
const dayMonth = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" });

/** "in 2 hours", "yesterday", "3 days ago" — coarse on purpose; "Nov 12" beyond a week. */
export function relativeTime(value: string, now: Date = new Date()): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diff = (d.getTime() - now.getTime()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return "now";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 7 * 86_400) return rtf.format(Math.round(diff / 86_400), "day");
  return dayMonth.format(d);
}

/** "9 AM", for a timeline tick. */
export function clockHour(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: "numeric" }).format(date);
}
