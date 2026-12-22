"use client";

/**
 * RecurrencePicker — a preset-first RRULE editor: daily, every weekday, weekly
 * on some days, monthly on day N or on the nth weekday, yearly, or a custom
 * interval; ends never, on a date or after N times; with a live description
 * and the next occurrences. The RRULE is the value (without `DTSTART`: the
 * series' start is the `start` prop).
 *
 * Props: `value` / `defaultValue` / `onValueChange` (RRULE string), `start`
 * (the anchor: its day seeds the presets, its time of day is every
 * occurrence's; default today), `from` (preview occurrences after this; default
 * now), `previewCount` (default 5), `locale`, `labels`, `showTime`,
 * `getOccurrences(rule, start, { after, limit })` (plug a full engine for rules
 * outside the built-in subset), `describe(rule)`, `disabled`.
 *
 * Parts: RecurrencePicker, RecurrencePickerFrequency, RecurrencePickerOptions,
 * RecurrencePickerEnd, RecurrencePickerPreview, `useRecurrencePicker()`.
 * Without children: all four, in that order. The engine is `lib/recurrence.ts`.
 *
 *   <RecurrencePicker start={meeting.start} value={rule} onValueChange={setRule} />
 *
 * From Myne's `spaceit` `recurrence-picker.tsx` (the preset select, the
 * timeline preview); i18n and `@myne/utils/recurrence` removed, presets extended.
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import {
  describeRule,
  formatRule,
  occurrences,
  parseRule,
  type RecurrenceRule,
  type RuleFrequency,
  type RuleWeekday,
  weekdayOf,
} from "@/registry/base/lib/recurrence";
import { DatePicker } from "@/registry/base/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Stepper } from "@/registry/base/ui/stepper";
import { WeekdayPicker } from "@/registry/base/ui/weekday-picker";
import { cn } from "@/registry/core/lib/utils";

export type RecurrencePreset = "daily" | "weekdays" | "weekly" | "monthly" | "yearly" | "custom";

const DEFAULT_LABELS = {
  repeat: "Repeat",
  presets: {
    daily: "Daily",
    weekdays: "Every weekday",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
    custom: "Custom",
  } satisfies Record<RecurrencePreset, string>,
  every: "Every",
  units: { daily: "days", weekly: "weeks", monthly: "months", yearly: "years" } satisfies Record<RuleFrequency, string>,
  on: "On",
  days: "Days of the week",
  monthDay: (day: number) => (day === -1 ? "On the last day" : `On day ${day}`),
  monthWeekday: (ordinal: string, weekday: string) => `On the ${ordinal} ${weekday}`,
  ordinals: { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", [-1]: "last" } as Record<number, string>,
  yearlyOn: (date: string) => `On ${date}`,
  ends: "Ends",
  never: "Never",
  onDate: "On date",
  after: "After",
  times: "times",
  untilDate: "End date",
  next: "Next occurrences",
  none: "No upcoming occurrence.",
};
export type RecurrencePickerLabels = typeof DEFAULT_LABELS;

type Occurrences = (rule: string, start: Date, options: { after?: Date; limit: number }) => Date[] | null;

export interface RecurrencePickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?(rule: string): void;
  start?: Date;
  from?: Date;
  previewCount?: number;
  locale?: string;
  labels?: Partial<RecurrencePickerLabels>;
  showTime?: boolean;
  getOccurrences?: Occurrences;
  describe?(rule: string): string;
  disabled?: boolean;
}

interface RecurrencePickerContextValue {
  rule: RecurrenceRule;
  text: string;
  setRule(rule: RecurrenceRule): void;
  preset: RecurrencePreset;
  setPreset(preset: RecurrencePreset): void;
  start: Date;
  labels: RecurrencePickerLabels;
  props: RecurrencePickerProps;
}

const RecurrencePickerContext = React.createContext<RecurrencePickerContextValue | null>(null);

function useRecurrencePicker() {
  const context = React.useContext(RecurrencePickerContext);
  if (!context) throw new Error("RecurrencePicker parts must be inside <RecurrencePicker>.");
  return context;
}

const WORKWEEK: RuleWeekday[] = ["mon", "tue", "wed", "thu", "fri"];

function presetOf(rule: RecurrenceRule): RecurrencePreset {
  if (rule.interval !== 1) return "custom";
  if (rule.freq === "weekly" && rule.weekdays.length === 5 && WORKWEEK.every((d) => rule.weekdays.includes(d))) {
    return "weekdays";
  }
  return rule.freq;
}

/** Where the start falls in its month: its week (1–5) and whether it is in the last seven days. */
function weekOf(start: Date) {
  const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  return { nth: Math.ceil(start.getDate() / 7), last: start.getDate() + 7 > days };
}

function RecurrencePicker(props: RecurrencePickerProps) {
  const {
    value: valueProp,
    defaultValue = "FREQ=WEEKLY",
    onValueChange,
    start: startProp,
    labels: labelsProp,
    className,
    children,
    // Consumed by the parts.
    from: _from,
    previewCount: _previewCount,
    locale: _locale,
    showTime: _showTime,
    getOccurrences: _getOccurrences,
    describe: _describe,
    disabled: _disabled,
    ...rest
  } = props;
  const [text, setText] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [today] = React.useState(() => new Date());
  const start = startProp ?? today;
  const rule = parseRule(text) ?? { freq: "weekly", interval: 1, weekdays: [], end: { type: "never" } };
  // "Custom" with an interval of 1 looks like a preset; the choice is remembered.
  const [custom, setCustom] = React.useState(() => presetOf(rule) === "custom");
  const preset = custom ? "custom" : presetOf(rule);
  const labels = { ...DEFAULT_LABELS, ...labelsProp };

  const setRule = (next: RecurrenceRule) => setText(formatRule(next));
  const setPreset = (next: RecurrencePreset) => {
    setCustom(next === "custom");
    if (next === "custom") return;
    const base = { interval: 1, end: rule.end, weekdays: [] as RuleWeekday[] };
    if (next === "weekdays") setRule({ ...base, freq: "weekly", weekdays: [...WORKWEEK] });
    else if (next === "weekly") setRule({ ...base, freq: "weekly", weekdays: [weekdayOf(start)] });
    else if (next === "monthly") setRule({ ...base, freq: "monthly", monthly: { by: "day", day: start.getDate() } });
    else setRule({ ...base, freq: next });
  };

  return (
    <RecurrencePickerContext.Provider value={{ rule, text, setRule, preset, setPreset, start, labels, props }}>
      <div
        data-slot="recurrence-picker"
        data-disabled={props.disabled || undefined}
        className={cn(
          "grid w-full max-w-md gap-3 text-sm",
          "group/recurrence data-disabled:pointer-events-none",
          className,
        )}
        {...rest}
      >
        {children ?? (
          <>
            <RecurrencePickerFrequency />
            <RecurrencePickerOptions />
            <RecurrencePickerEnd />
            <RecurrencePickerPreview />
          </>
        )}
      </div>
    </RecurrencePickerContext.Provider>
  );
}

function Row({ label, className, children, ...props }: React.ComponentProps<"div"> & { label?: React.ReactNode }) {
  return (
    <div className={cn("flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2", className)} {...props}>
      {label ? (
        <span className="w-16 shrink-0 text-muted-foreground group-data-disabled/recurrence:opacity-50">{label}</span>
      ) : null}
      {children}
    </div>
  );
}

/** The preset select, and for `custom` the interval and its unit. */
function RecurrencePickerFrequency({ className, ...props }: React.ComponentProps<"div">) {
  const { rule, setRule, preset, setPreset, labels, props: root } = useRecurrencePicker();
  return (
    <Row data-slot="recurrence-picker-frequency" label={labels.repeat} className={className} {...props}>
      <Select value={preset} onValueChange={(v) => setPreset(v as RecurrencePreset)} disabled={root.disabled}>
        <SelectTrigger size="sm" aria-label={labels.repeat} className="min-w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(labels.presets) as RecurrencePreset[]).map((key) => (
            <SelectItem key={key} value={key}>
              {labels.presets[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {preset === "custom" ? (
        <span className="flex items-center gap-2">
          <span className="text-muted-foreground group-data-disabled/recurrence:opacity-50">{labels.every}</span>
          <Stepper
            size="sm"
            label={labels.every}
            value={rule.interval}
            min={1}
            max={999}
            onValueChange={(interval) => setRule({ ...rule, interval })}
            disabled={root.disabled}
          />
          <Select
            value={rule.freq}
            onValueChange={(v) => setRule({ ...rule, freq: v as RuleFrequency })}
            disabled={root.disabled}
          >
            <SelectTrigger size="sm" aria-label={labels.units[rule.freq]} className="min-w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(labels.units) as RuleFrequency[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {labels.units[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </span>
      ) : null}
    </Row>
  );
}

/** What the frequency needs: the days of a week, the day of a month, the date of a year. */
function RecurrencePickerOptions({ className, ...props }: React.ComponentProps<"div">) {
  const { rule, setRule, preset, start, labels, props: root } = useRecurrencePicker();
  const locale = root.locale ?? "en-US";
  const dayName = (d: RuleWeekday) =>
    new Intl.DateTimeFormat(locale, { weekday: "long" }).format(
      new Date(2024, 0, 1 + ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(d)),
    );

  if (rule.freq === "weekly" && preset !== "weekdays") {
    return (
      <Row data-slot="recurrence-picker-options" label={labels.on} className={className} {...props}>
        <WeekdayPicker
          label={labels.days}
          locale={locale}
          disabled={root.disabled}
          value={rule.weekdays.length > 0 ? rule.weekdays : [weekdayOf(start)]}
          onValueChange={(weekdays) => setRule({ ...rule, weekdays })}
        />
      </Row>
    );
  }

  if (rule.freq === "monthly") {
    const monthly = rule.monthly ?? { by: "day" as const, day: start.getDate() };
    const { nth, last } = weekOf(start);
    const weekday = dayName(weekdayOf(start));
    const choices = [
      { key: "day", label: labels.monthDay(monthly.by === "day" && monthly.day > 0 ? monthly.day : start.getDate()) },
      ...(nth <= 4
        ? [{ key: "weekday", label: labels.monthWeekday(labels.ordinals[nth] ?? String(nth), weekday) }]
        : []),
      ...(last ? [{ key: "last-weekday", label: labels.monthWeekday(labels.ordinals[-1] ?? "last", weekday) }] : []),
      { key: "last-day", label: labels.monthDay(-1) },
    ];
    const current =
      monthly.by === "day"
        ? monthly.day === -1
          ? "last-day"
          : "day"
        : monthly.nth === -1
          ? "last-weekday"
          : "weekday";
    return (
      <Row data-slot="recurrence-picker-options" label={labels.on} className={className} {...props}>
        <Select
          value={current}
          disabled={root.disabled}
          onValueChange={(key) => {
            const weekday = weekdayOf(start);
            if (key === "day") setRule({ ...rule, monthly: { by: "day", day: start.getDate() } });
            if (key === "last-day") setRule({ ...rule, monthly: { by: "day", day: -1 } });
            if (key === "weekday") setRule({ ...rule, monthly: { by: "weekday", nth, weekday } });
            if (key === "last-weekday") setRule({ ...rule, monthly: { by: "weekday", nth: -1, weekday } });
          }}
        >
          <SelectTrigger size="sm" aria-label={labels.on} className="min-w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {choices.map((choice) => (
              <SelectItem key={choice.key} value={choice.key}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {monthly.by === "day" && monthly.day > 0 ? (
          <Stepper
            size="sm"
            label={labels.monthDay(monthly.day)}
            value={monthly.day}
            min={1}
            max={31}
            disabled={root.disabled}
            onValueChange={(day) => setRule({ ...rule, monthly: { by: "day", day } })}
          />
        ) : null}
      </Row>
    );
  }

  if (rule.freq === "yearly") {
    const { month, day } = rule.yearly ?? { month: start.getMonth() + 1, day: start.getDate() };
    const date = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" }).format(
      new Date(2024, month - 1, day),
    );
    return (
      <Row data-slot="recurrence-picker-options" label={labels.on} className={className} {...props}>
        <span>{labels.yearlyOn(date)}</span>
      </Row>
    );
  }
  return null;
}

/** Ends never, on a date, or after a number of times. */
function RecurrencePickerEnd({ className, ...props }: React.ComponentProps<"div">) {
  const { rule, setRule, start, labels, props: root } = useRecurrencePicker();
  const defaultUntil = new Date(start.getFullYear(), start.getMonth() + 3, start.getDate());
  return (
    <Row data-slot="recurrence-picker-end" label={labels.ends} className={className} {...props}>
      <Select
        value={rule.end.type}
        disabled={root.disabled}
        onValueChange={(type) =>
          setRule({
            ...rule,
            end:
              type === "until"
                ? { type, date: defaultUntil }
                : type === "count"
                  ? { type, count: 10 }
                  : { type: "never" },
          })
        }
      >
        <SelectTrigger size="sm" aria-label={labels.ends} className="min-w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="never">{labels.never}</SelectItem>
          <SelectItem value="until">{labels.onDate}</SelectItem>
          <SelectItem value="count">{labels.after}</SelectItem>
        </SelectContent>
      </Select>
      {rule.end.type === "until" ? (
        <DatePicker
          size="sm"
          aria-label={labels.untilDate}
          locale={root.locale ?? "en-US"}
          min={start}
          clearable={false}
          disabled={root.disabled}
          className="w-44"
          value={rule.end.date}
          onValueChange={(date) => date && setRule({ ...rule, end: { type: "until", date } })}
        />
      ) : null}
      {rule.end.type === "count" ? (
        <Stepper
          size="sm"
          label={labels.after}
          unit={labels.times}
          value={rule.end.count}
          min={1}
          max={999}
          disabled={root.disabled}
          onValueChange={(count) => setRule({ ...rule, end: { type: "count", count } })}
        />
      ) : null}
    </Row>
  );
}

/** The rule in words (announced politely) and the next occurrences, as a short timeline. */
function RecurrencePickerPreview({ className, ...props }: React.ComponentProps<"div">) {
  const { rule, text, start, labels, props: root } = useRecurrencePicker();
  const { from, previewCount = 5, locale = "en-US", showTime = false, getOccurrences, describe } = root;
  const after = from ?? (start > new Date() ? undefined : new Date());
  const runs = getOccurrences
    ? getOccurrences(text, start, { after, limit: previewCount })
    : occurrences(rule, start, { after, limit: previewCount });
  const sentence = describe ? describe(text) : describeRule(rule, start, locale);
  const dateFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeFormat = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });

  return (
    <div
      data-slot="recurrence-picker-preview"
      className={cn(
        "rounded-(--card-radius) border border-line bg-muted/40 p-3 group-data-disabled/recurrence:opacity-50",
        className,
      )}
      {...props}
    >
      <p
        data-slot="recurrence-picker-description"
        aria-live="polite"
        className="font-medium text-pretty text-foreground"
      >
        {sentence}
      </p>
      {runs && runs.length > 0 ? (
        <ol aria-label={labels.next} className="mt-2.5 flex flex-col">
          {runs.map((run, i) => (
            <li key={run.toISOString()} data-slot="recurrence-picker-occurrence" className="flex items-stretch gap-2.5">
              <span aria-hidden className="relative flex w-2 shrink-0 justify-center">
                {i < runs.length - 1 ? (
                  <span className="absolute top-3 bottom-0 left-1/2 w-px -translate-x-1/2 bg-border" />
                ) : null}
                <span
                  className={cn(
                    "relative mt-1 size-2 shrink-0 self-start rounded-full",
                    i === 0 ? "bg-primary ring-2 ring-primary/25" : "bg-muted-foreground/35",
                  )}
                />
              </span>
              <span className="flex flex-1 items-baseline justify-between gap-2 pb-1.5 text-xs">
                <span className={i === 0 ? "font-medium text-foreground" : "text-muted-foreground"}>
                  {dateFormat.format(run)}
                </span>
                {showTime ? <span className="text-muted-foreground tabular-nums">{timeFormat.format(run)}</span> : null}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">{labels.none}</p>
      )}
    </div>
  );
}

export {
  RecurrencePicker,
  RecurrencePickerEnd,
  RecurrencePickerFrequency,
  RecurrencePickerOptions,
  RecurrencePickerPreview,
  useRecurrencePicker,
};
