/**
 * A small RFC 5545 RRULE engine for the presets `recurrence-picker` edits:
 * FREQ (DAILY, WEEKLY, MONTHLY, YEARLY), INTERVAL, BYDAY (with an ordinal in
 * monthly rules, or BYSETPOS), BYMONTHDAY, BYMONTH, COUNT, UNTIL. Occurrences
 * are local wall-clock dates that keep the start's time of day. Anything else
 * fails to parse: plug a full engine (e.g. `rrule`) through the picker's
 * `getOccurrences` prop for exotic rules.
 *
 * `parseRule(text)`, `formatRule(rule)`, `occurrences(rule, start, { after, limit })`,
 * `describeRule(rule, start, locale)`.
 *
 * The model and the preview follow Myne's `spaceit` recurrence preset
 * (`recurrence-preset.ts`); the expansion is new (Myne wraps `rrule`).
 */

export const RULE_WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type RuleWeekday = (typeof RULE_WEEKDAYS)[number];
export type RuleFrequency = "daily" | "weekly" | "monthly" | "yearly";

export type RuleEnd = { type: "never" } | { type: "until"; date: Date } | { type: "count"; count: number };

export interface RecurrenceRule {
  freq: RuleFrequency;
  /** Every `interval` days, weeks, months or years; 1 or more. */
  interval: number;
  /** Weekly: the days (empty means the start's day). */
  weekdays: RuleWeekday[];
  /** Monthly: a day of the month (negative counts from the end), or the nth weekday (`nth` -1 is the last). */
  monthly?: { by: "day"; day: number } | { by: "weekday"; nth: number; weekday: RuleWeekday };
  /** Yearly: the month (1–12) and day; default the start's. */
  yearly?: { month: number; day: number };
  end: RuleEnd;
}

const CODES: Record<RuleWeekday, string> = {
  mon: "MO",
  tue: "TU",
  wed: "WE",
  thu: "TH",
  fri: "FR",
  sat: "SA",
  sun: "SU",
};
const FROM_CODE = Object.fromEntries(Object.entries(CODES).map(([day, code]) => [code, day])) as Record<
  string,
  RuleWeekday
>;
const FREQS: RuleFrequency[] = ["daily", "weekly", "monthly", "yearly"];

/** Monday-based index (0 = Monday) of a date. */
export const weekdayOf = (date: Date): RuleWeekday => RULE_WEEKDAYS[(date.getDay() + 6) % 7]!;

const pad = (n: number) => String(n).padStart(2, "0");

/** Parses the supported subset; `null` for anything else. A leading `RRULE:` is accepted. */
export function parseRule(text: string): RecurrenceRule | null {
  const body = text.trim().replace(/^RRULE:/i, "");
  if (!body) return null;
  const parts = new Map<string, string>();
  for (const pair of body.split(";")) {
    if (!pair) continue;
    const [key, value] = pair.split("=");
    if (!key || value === undefined) return null;
    parts.set(key.toUpperCase(), value.toUpperCase());
  }
  const freq = parts.get("FREQ")?.toLowerCase() as RuleFrequency | undefined;
  if (!freq || !FREQS.includes(freq)) return null;
  const known = new Set(["FREQ", "INTERVAL", "BYDAY", "BYMONTHDAY", "BYMONTH", "BYSETPOS", "COUNT", "UNTIL", "WKST"]);
  for (const key of parts.keys()) if (!known.has(key)) return null;

  const interval = Number(parts.get("INTERVAL") ?? "1");
  if (!Number.isInteger(interval) || interval < 1) return null;

  let end: RuleEnd = { type: "never" };
  if (parts.has("COUNT")) {
    const count = Number(parts.get("COUNT"));
    if (!Number.isInteger(count) || count < 1) return null;
    end = { type: "count", count };
  } else if (parts.has("UNTIL")) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(parts.get("UNTIL")!);
    if (!m) return null;
    const [, y, mo, d, h = "23", mi = "59", s = "59", z] = m;
    const date = z ? new Date(Date.UTC(+y!, +mo! - 1, +d!, +h, +mi, +s)) : new Date(+y!, +mo! - 1, +d!, +h, +mi, +s);
    end = { type: "until", date };
  }

  const byDay = parts.get("BYDAY")?.split(",") ?? [];
  const rule: RecurrenceRule = { freq, interval, weekdays: [], end };

  if (freq === "weekly") {
    for (const code of byDay) {
      const day = FROM_CODE[code];
      if (!day) return null;
      rule.weekdays.push(day);
    }
  } else if (freq === "monthly") {
    if (parts.has("BYMONTHDAY")) {
      const day = Number(parts.get("BYMONTHDAY"));
      if (!Number.isInteger(day) || day === 0 || Math.abs(day) > 31) return null;
      rule.monthly = { by: "day", day };
    } else if (byDay.length === 1) {
      const m = /^([+-]?\d)?(MO|TU|WE|TH|FR|SA|SU)$/.exec(byDay[0]!);
      const nth = Number(m?.[1] ?? parts.get("BYSETPOS") ?? "NaN");
      if (!m || !Number.isInteger(nth) || nth === 0 || nth < -1 || nth > 5) return null;
      rule.monthly = { by: "weekday", nth, weekday: FROM_CODE[m[2]!]! };
    } else if (byDay.length > 0) {
      return null;
    }
  } else if (freq === "yearly") {
    const month = parts.has("BYMONTH") ? Number(parts.get("BYMONTH")) : undefined;
    const day = parts.has("BYMONTHDAY") ? Number(parts.get("BYMONTHDAY")) : undefined;
    if (byDay.length > 0) return null;
    if ((month === undefined) !== (day === undefined)) return null;
    if (month !== undefined && day !== undefined) {
      if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) return null;
      rule.yearly = { month, day };
    }
  } else if (byDay.length > 0) {
    // Daily on some weekdays is weekly in disguise; keep the subset strict.
    return null;
  }
  return rule;
}

/** The rule as an RRULE line, without `DTSTART` and without the `RRULE:` prefix. */
export function formatRule(rule: RecurrenceRule): string {
  const parts = [`FREQ=${rule.freq.toUpperCase()}`];
  if (rule.interval > 1) parts.push(`INTERVAL=${rule.interval}`);
  if (rule.freq === "weekly" && rule.weekdays.length > 0) {
    parts.push(
      `BYDAY=${RULE_WEEKDAYS.filter((d) => rule.weekdays.includes(d))
        .map((d) => CODES[d])
        .join(",")}`,
    );
  }
  if (rule.freq === "monthly" && rule.monthly) {
    parts.push(
      rule.monthly.by === "day"
        ? `BYMONTHDAY=${rule.monthly.day}`
        : `BYDAY=${rule.monthly.nth}${CODES[rule.monthly.weekday]}`,
    );
  }
  if (rule.freq === "yearly" && rule.yearly)
    parts.push(`BYMONTH=${rule.yearly.month}`, `BYMONTHDAY=${rule.yearly.day}`);
  if (rule.end.type === "count") parts.push(`COUNT=${rule.end.count}`);
  if (rule.end.type === "until") {
    const d = rule.end.date;
    parts.push(`UNTIL=${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T235959`);
  }
  return parts.join(";");
}

const daysIn = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/** The nth (1–5, or -1 for the last) given weekday of a month; `null` when there is none. */
function nthWeekday(year: number, month: number, weekday: RuleWeekday, nth: number): number | null {
  const target = RULE_WEEKDAYS.indexOf(weekday);
  if (nth > 0) {
    const first = (new Date(year, month, 1).getDay() + 6) % 7;
    const day = 1 + ((target - first + 7) % 7) + (nth - 1) * 7;
    return day <= daysIn(year, month) ? day : null;
  }
  const lastDay = daysIn(year, month);
  const last = (new Date(year, month, lastDay).getDay() + 6) % 7;
  return lastDay - ((last - target + 7) % 7);
}

/** Candidate dates of one period (the k-th step from the start), in order. */
function period(rule: RecurrenceRule, start: Date, k: number): Date[] {
  const at = (y: number, m: number, d: number) =>
    new Date(y, m, d, start.getHours(), start.getMinutes(), start.getSeconds());
  const y = start.getFullYear();
  const m = start.getMonth();
  const step = k * rule.interval;
  switch (rule.freq) {
    case "daily":
      return [at(y, m, start.getDate() + step)];
    case "weekly": {
      const monday = start.getDate() - ((start.getDay() + 6) % 7) + step * 7;
      const days = rule.weekdays.length > 0 ? rule.weekdays : [weekdayOf(start)];
      return RULE_WEEKDAYS.filter((d) => days.includes(d)).map((d) => at(y, m, monday + RULE_WEEKDAYS.indexOf(d)));
    }
    case "monthly": {
      const first = new Date(y, m + step, 1);
      const [yy, mm] = [first.getFullYear(), first.getMonth()];
      const monthly = rule.monthly ?? { by: "day", day: start.getDate() };
      let day: number | null;
      if (monthly.by === "day") {
        const count = daysIn(yy, mm);
        day = monthly.day > 0 ? (monthly.day <= count ? monthly.day : null) : count + monthly.day + 1;
        if (day !== null && day < 1) day = null;
      } else {
        day = nthWeekday(yy, mm, monthly.weekday, monthly.nth);
      }
      return day === null ? [] : [at(yy, mm, day)];
    }
    case "yearly": {
      const { month, day } = rule.yearly ?? { month: m + 1, day: start.getDate() };
      return day <= daysIn(y + step, month - 1) ? [at(y + step, month - 1, day)] : [];
    }
  }
}

/**
 * The occurrences of `rule` anchored at `start`: those strictly after `after`
 * (default: none skipped), at most `limit` (default 10). COUNT counts from the start.
 */
export function occurrences(
  rule: RecurrenceRule,
  start: Date,
  { after, limit = 10 }: { after?: Date; limit?: number } = {},
): Date[] {
  const out: Date[] = [];
  let produced = 0;
  // Bounded: a 31st-of-the-month or 29 February rule skips periods, never forever.
  for (let k = 0; k < 2000 && out.length < limit; k++) {
    for (const date of period(rule, start, k)) {
      if (date < start) continue;
      if (rule.end.type === "until" && date > rule.end.date) return out;
      produced += 1;
      if (rule.end.type === "count" && produced > rule.end.count) return out;
      if (after && date <= after) continue;
      out.push(date);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

const ORDINALS: Record<number, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", [-1]: "last" };

const list = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** "Every 2 weeks on Monday and Wednesday, 10 times" — English; weekday and month names from `locale`. */
export function describeRule(rule: RecurrenceRule, start: Date, locale = "en-US"): string {
  const dayName = (d: RuleWeekday) =>
    new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(
      new Date(Date.UTC(2024, 0, 1 + RULE_WEEKDAYS.indexOf(d))),
    );
  const unit = { daily: "day", weekly: "week", monthly: "month", yearly: "year" }[rule.freq];
  let text = rule.interval > 1 ? `Every ${rule.interval} ${unit}s` : `Every ${unit}`;
  if (rule.freq === "daily" && rule.interval === 1) text = "Every day";
  if (rule.freq === "weekly") {
    const days = rule.weekdays.length > 0 ? rule.weekdays : [weekdayOf(start)];
    const weekdaysOnly = days.length === 5 && !days.includes("sat") && !days.includes("sun");
    text += weekdaysOnly && rule.interval === 1 ? "" : ` on ${list(days.map(dayName))}`;
    if (weekdaysOnly && rule.interval === 1) text = "Every weekday";
  }
  if (rule.freq === "monthly") {
    const monthly = rule.monthly ?? { by: "day", day: start.getDate() };
    text +=
      monthly.by === "day"
        ? monthly.day === -1
          ? " on the last day"
          : ` on day ${monthly.day}`
        : ` on the ${ORDINALS[monthly.nth] ?? monthly.nth} ${dayName(monthly.weekday)}`;
  }
  if (rule.freq === "yearly") {
    const { month, day } = rule.yearly ?? { month: start.getMonth() + 1, day: start.getDate() };
    text += ` on ${new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" }).format(new Date(2024, month - 1, day))}`;
  }
  if (rule.end.type === "count") text += rule.end.count === 1 ? ", once" : `, ${rule.end.count} times`;
  if (rule.end.type === "until") {
    text += `, until ${new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(rule.end.date)}`;
  }
  return text;
}
