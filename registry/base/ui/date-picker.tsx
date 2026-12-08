"use client";

/**
 * DatePicker — a field that opens the `calendar` in a popover: one date, or a
 * range (two months side by side from 768 px), with optional presets.
 *
 * Props: `mode` (`single` | `range`), `value` / `defaultValue` /
 * `onValueChange` (`Date | null`, or `DateRange | null` in range mode), `min` /
 * `max` (days outside are disabled), `locale` (BCP 47, for `Intl`: the field's
 * text, the month caption, weekday names and the first day of the week),
 * `formatOptions` (`Intl.DateTimeFormatOptions`, default `{ dateStyle: "medium" }`),
 * `presets` (`{ label, value }[]`; `datePickerPresets.single()` / `.range()` are
 * ready-made), `clearable` (default true), `placeholder`, `numberOfMonths`,
 * `calendarProps` (anything else for the calendar), `disabled`.
 *
 * Parts: DatePicker, DatePickerTrigger (`asChild` to open from your own
 * button), DatePickerContent, DatePickerPresets, DatePickerCalendar,
 * `useDatePicker()`. Without children it renders the trigger and the content.
 *
 *   <DatePicker mode="range" presets={datePickerPresets.range()} value={range} onValueChange={setRange} />
 */
import * as React from "react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/registry/base/ui/button";
import { Calendar } from "@/registry/base/ui/calendar";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { CalendarIcon, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type { DateRange };

export interface DatePickerPreset<T extends Date | DateRange = Date | DateRange> {
  label: string;
  /** The date or range, or a function computing it when the preset is chosen. */
  value: T | (() => T);
}

interface DatePickerCommon {
  min?: Date;
  max?: Date;
  locale?: string;
  formatOptions?: Intl.DateTimeFormatOptions;
  placeholder?: string;
  clearable?: boolean;
  clearLabel?: string;
  numberOfMonths?: number;
  calendarProps?: Omit<
    React.ComponentProps<typeof Calendar>,
    "mode" | "selected" | "onSelect" | "required" | "month" | "onMonthChange"
  >;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?(open: boolean): void;
  id?: string;
  name?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  className?: string;
  children?: React.ReactNode;
}

export interface DatePickerSingleProps extends DatePickerCommon {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?(value: Date | null): void;
  presets?: readonly DatePickerPreset<Date>[];
}

export interface DatePickerRangeProps extends DatePickerCommon {
  mode: "range";
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?(value: DateRange | null): void;
  presets?: readonly DatePickerPreset<DateRange>[];
}

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

type Selection = Date | DateRange | null;

interface DatePickerContextValue {
  props: DatePickerProps;
  mode: "single" | "range";
  value: Selection;
  setValue(value: Selection): void;
  open: boolean;
  setOpen(open: boolean): void;
  month: Date;
  setMonth(month: Date): void;
  text: string;
  /** Called by the calendar; closes the popover once the selection is complete. */
  pick(value: Selection): void;
}

const DatePickerContext = React.createContext<DatePickerContextValue | null>(null);

function useDatePicker() {
  const context = React.useContext(DatePickerContext);
  if (!context) throw new Error("DatePicker parts must be inside <DatePicker>.");
  return context;
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const isRange = (value: Selection): value is DateRange => value !== null && !(value instanceof Date);

/** Ready-made presets, computed from `today` (default: now). */
const datePickerPresets = {
  single: (today = new Date()): DatePickerPreset<Date>[] => {
    const day = startOfDay(today);
    return [
      { label: "Today", value: day },
      { label: "Tomorrow", value: addDays(day, 1) },
      { label: "In a week", value: addDays(day, 7) },
      { label: "In a month", value: new Date(day.getFullYear(), day.getMonth() + 1, day.getDate()) },
    ];
  },
  range: (today = new Date()): DatePickerPreset<DateRange>[] => {
    const day = startOfDay(today);
    const y = day.getFullYear();
    const m = day.getMonth();
    return [
      { label: "Today", value: { from: day, to: day } },
      { label: "Yesterday", value: { from: addDays(day, -1), to: addDays(day, -1) } },
      { label: "Last 7 days", value: { from: addDays(day, -6), to: day } },
      { label: "Last 30 days", value: { from: addDays(day, -29), to: day } },
      { label: "This month", value: { from: new Date(y, m, 1), to: new Date(y, m + 1, 0) } },
      { label: "Last month", value: { from: new Date(y, m - 1, 1), to: new Date(y, m, 0) } },
      { label: "This year", value: { from: new Date(y, 0, 1), to: new Date(y, 11, 31) } },
    ];
  },
};

/** The selection as text, with `Intl` (a range uses `formatRange`). */
function formatSelection(
  value: Selection,
  locale?: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
) {
  if (value === null) return "";
  const format = new Intl.DateTimeFormat(locale, options);
  if (value instanceof Date) return format.format(value);
  if (!value.from) return "";
  if (!value.to) return `${format.format(value.from)} – …`;
  return format.formatRange(value.from, value.to);
}

/** First day of the week for `locale` (0 = Sunday), where the browser knows it. */
function weekStartOf(locale?: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined {
  if (!locale) return undefined;
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    return firstDay === undefined ? undefined : ((firstDay % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6);
  } catch {
    return undefined;
  }
}

function DatePicker(props: DatePickerProps) {
  const mode = props.mode ?? "single";
  const [value, setValue] = useControllableState<Selection>({
    value: props.value,
    defaultValue: props.defaultValue ?? null,
    onChange: props.onValueChange as ((value: Selection) => void) | undefined,
  });
  const [open, setOpenState] = useControllableState<boolean>({
    value: props.open,
    defaultValue: false,
    onChange: props.onOpenChange,
  });
  const anchorDate = value instanceof Date ? value : isRange(value) ? value.from : undefined;
  const [month, setMonth] = React.useState<Date>(anchorDate ?? props.max ?? new Date());
  // Range mode closes on the click that completes a range started in this opening.
  const started = React.useRef(false);

  const setOpen = (next: boolean) => {
    if (next) {
      started.current = false;
      if (anchorDate) setMonth(anchorDate);
    }
    setOpenState(next && !props.disabled);
  };
  const pick = (next: Selection) => {
    setValue(next);
    if (mode === "single") setOpen(false);
    else if (isRange(next) && next.from && !next.to) started.current = true;
    else if (isRange(next) && next.to && started.current) setOpen(false);
  };

  const context: DatePickerContextValue = {
    props,
    mode,
    value,
    setValue,
    open,
    setOpen,
    month,
    setMonth,
    text: formatSelection(value, props.locale, props.formatOptions),
    pick,
  };

  return (
    <DatePickerContext.Provider value={context}>
      <Popover open={open} onOpenChange={setOpen}>
        {props.children ?? (
          <>
            <DatePickerTrigger />
            <DatePickerContent />
          </>
        )}
      </Popover>
      {props.name ? <input type="hidden" name={props.name} value={serialize(value)} /> : null}
    </DatePickerContext.Provider>
  );
}

const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const serialize = (value: Selection) =>
  value === null
    ? ""
    : value instanceof Date
      ? isoDay(value)
      : [value.from, value.to].map((d) => (d ? isoDay(d) : "")).join("/");

/** The field: the formatted value (or the placeholder), a calendar icon, a clear button. */
function DatePickerTrigger({
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { props: root, value, setValue, text, open, mode } = useDatePicker();
  const {
    placeholder = mode === "range" ? "Pick a range" : "Pick a date",
    clearable = true,
    clearLabel = "Clear",
  } = root;
  if (asChild) {
    return (
      <PopoverTrigger asChild data-slot="date-picker-trigger" {...props}>
        {children}
      </PopoverTrigger>
    );
  }
  return (
    <PopoverAnchor asChild>
      <div
        data-slot="date-picker"
        data-state={open ? "open" : "closed"}
        className={cn(
          "relative flex h-9 w-full min-w-0 items-center rounded-(--field-radius) border border-input bg-field shadow-(--field-shadow) transition-[color,box-shadow]",
          "has-[button:focus-visible]:border-ring has-[button:focus-visible]:ring-[3px] has-[button:focus-visible]:ring-ring/50",
          "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
          root.disabled && "opacity-50",
          root.className,
          className,
        )}
      >
        <PopoverTrigger
          id={root.id}
          data-slot="date-picker-trigger"
          disabled={root.disabled}
          aria-invalid={root["aria-invalid"]}
          aria-describedby={root["aria-describedby"]}
          aria-labelledby={root["aria-labelledby"]}
          aria-label={root["aria-label"]}
          className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-(--field-radius) px-3 text-start text-base outline-none disabled:cursor-not-allowed md:text-sm"
          {...props}
        >
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span data-slot="date-picker-value" className={cn("truncate", !text && "text-muted-foreground")}>
            {children ?? (text || placeholder)}
          </span>
        </PopoverTrigger>
        {clearable && value !== null && !root.disabled ? (
          <button
            type="button"
            data-slot="date-picker-clear"
            aria-label={clearLabel}
            onClick={() => setValue(null)}
            className="me-1.5 inline-flex size-6 shrink-0 items-center justify-center rounded-(--button-radius) text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
    </PopoverAnchor>
  );
}

function DatePickerContent({ className, children, ...props }: React.ComponentProps<typeof PopoverContent>) {
  const { props: root } = useDatePicker();
  return (
    <PopoverContent
      align="start"
      collisionPadding={8}
      className={cn("w-auto max-w-[calc(100vw-1rem)] p-0", className)}
      {...props}
    >
      <div data-slot="date-picker-content" className="flex flex-col sm:flex-row">
        {children ?? (
          <>
            {root.presets?.length ? <DatePickerPresets /> : null}
            <DatePickerCalendar />
          </>
        )}
      </div>
    </PopoverContent>
  );
}

/** The preset list: a column beside the calendar, a scrolling row on a phone. */
function DatePickerPresets({
  presets: presetsProp,
  className,
  ...props
}: React.ComponentProps<"div"> & { presets?: readonly DatePickerPreset[] }) {
  const { props: root, pick, setMonth, setOpen, value } = useDatePicker();
  const presets = presetsProp ?? root.presets ?? [];
  const current = serialize(value);
  return (
    <div
      data-slot="date-picker-presets"
      role="group"
      aria-label="Presets"
      className={cn(
        "flex gap-1 overflow-x-auto border-b p-2 sm:w-36 sm:flex-col sm:overflow-visible sm:border-e sm:border-b-0",
        className,
      )}
      {...props}
    >
      {presets.map((preset) => {
        const resolved = typeof preset.value === "function" ? preset.value() : preset.value;
        return (
          <Button
            key={preset.label}
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={serialize(resolved) === current}
            className="shrink-0 justify-start font-normal aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            onClick={() => {
              pick(resolved);
              setMonth(resolved instanceof Date ? resolved : (resolved.from ?? new Date()));
              setOpen(false);
            }}
          >
            {preset.label}
          </Button>
        );
      })}
    </div>
  );
}

function DatePickerCalendar({ className }: { className?: string }) {
  const { props: root, mode, value, pick, month, setMonth } = useDatePicker();
  const mobile = useIsMobile();
  const { locale, min, max, calendarProps } = root;
  const disabled = [
    ...(min ? [{ before: min }] : []),
    ...(max ? [{ after: max }] : []),
    ...(calendarProps?.disabled === undefined
      ? []
      : Array.isArray(calendarProps.disabled)
        ? calendarProps.disabled
        : [calendarProps.disabled]),
  ];
  const months = root.numberOfMonths ?? (mode === "range" && !mobile ? 2 : 1);
  const intl = locale
    ? {
        weekStartsOn: weekStartOf(locale),
        formatters: {
          formatCaption: (date: Date) => date.toLocaleDateString(locale, { month: "long", year: "numeric" }),
          formatWeekdayName: (date: Date) => date.toLocaleDateString(locale, { weekday: "narrow" }),
          ...calendarProps?.formatters,
        },
      }
    : {};
  const shared = {
    ...calendarProps,
    ...intl,
    "data-slot": "date-picker-calendar",
    className: cn("p-3", calendarProps?.className, className),
    month,
    onMonthChange: setMonth,
    numberOfMonths: months,
    startMonth: min,
    endMonth: max,
    disabled,
  };
  return mode === "range" ? (
    <Calendar
      {...shared}
      mode="range"
      resetOnSelect
      selected={isRange(value) ? value : undefined}
      onSelect={(next) => pick(next ?? null)}
    />
  ) : (
    <Calendar
      {...shared}
      mode="single"
      selected={value instanceof Date ? value : undefined}
      onSelect={(next) => pick(next ?? null)}
    />
  );
}

export {
  DatePicker,
  DatePickerTrigger,
  DatePickerContent,
  DatePickerPresets,
  DatePickerCalendar,
  datePickerPresets,
  formatSelection as formatDateSelection,
  useDatePicker,
};
