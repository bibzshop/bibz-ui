"use client";

/**
 * DatePicker — a field that opens the `calendar` in a popover: one date, or a
 * range (two months side by side from 768 px, the pending end previewed under the
 * pointer), with optional quick presets and a Today button (`T` on the keyboard).
 *
 * Props: `mode` (`single` | `range`), `value` / `defaultValue` /
 * `onValueChange` (`Date | null`, or `DateRange | null` in range mode), `min` /
 * `max` (days outside are disabled), `locale` (BCP 47, for `Intl`),
 * `formatOptions` (`Intl.DateTimeFormatOptions`, default `{ dateStyle: "medium" }`),
 * `presets` (`{ label, value }[]`; `datePickerPresets.single()` / `.range()` are
 * ready-made), `effect` (`ComponentEffect`), `showShortcutHint` (the footer with
 * Today, default true), `todayLabel`, `size` (`sm` | `default` | `lg`), `clearable` (default true), `placeholder`, `numberOfMonths`, `calendarProps`, `disabled`.
 *
 * Parts: DatePicker, DatePickerTrigger (`asChild` to open from your own
 * button), DatePickerContent, DatePickerPresets, DatePickerCalendar,
 * `useDatePicker()`. Without children it renders the trigger and the content.
 *
 *   <DatePicker mode="range" presets={datePickerPresets.range()} value={range} onValueChange={setRange} />
 */
import * as React from "react";
import type { DateRange } from "react-day-picker";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { type FieldStateProps, fieldButton, fieldFrame, fieldHeight } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { Calendar, calendarIntl, focusCalendarDay } from "@/registry/base/ui/calendar";
import { Kbd } from "@/registry/base/ui/kbd";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { CalendarIcon, X } from "@/registry/core/lib/icons";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export type { DateRange };

export interface DatePickerPreset<T extends Date | DateRange = Date | DateRange> {
  label: string;
  /** The date or range, or a function computing it when the preset is chosen. */
  value: T | (() => T);
}

interface DatePickerCommon extends FieldStateProps {
  min?: Date;
  max?: Date;
  locale?: string;
  formatOptions?: Intl.DateTimeFormatOptions;
  placeholder?: string;
  clearable?: boolean;
  clearLabel?: string;
  /** The popover's footer: a Today button and its key (`T`). */
  showShortcutHint?: boolean;
  todayLabel?: string;
  /** Material surface modifier applied to both the trigger and calendar popover. */
  effect?: ComponentEffect;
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
      { label: "Next week", value: addDays(day, 7) },
      { label: "In 30 days", value: addDays(day, 30) },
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
      {props.name ? <input type="hidden" name={props.name} disabled={props.disabled} value={serialize(value)} /> : null}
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

/** The field: a calendar icon, the formatted value (or the placeholder) and a clear button. */
function DatePickerTrigger({
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { props: root, value, setValue, text, open, mode } = useDatePicker();
  const valueId = React.useId();
  const {
    placeholder = mode === "range" ? "Pick a range" : "Pick a date",
    clearable = true,
    clearLabel = "Clear",
    size = "default",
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
        {...effectProps(root.effect)}
        data-size={size}
        data-field=""
        className={cn(
          fieldFrame,
          fieldHeight[size],
          "relative flex w-full min-w-0 items-center",
          effectClass(root.effect),
          root.className,
          className,
        )}
      >
        <PopoverTrigger
          id={root.id}
          data-slot="date-picker-trigger"
          data-field-trigger=""
          disabled={root.disabled}
          aria-invalid={root["aria-invalid"]}
          aria-describedby={
            [root["aria-label"] || !text ? undefined : valueId, root["aria-describedby"]].filter(Boolean).join(" ") ||
            undefined
          }
          aria-labelledby={root["aria-labelledby"]}
          aria-label={root["aria-label"] ? `${root["aria-label"]}, ${text || placeholder}` : undefined}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 text-start outline-none disabled:cursor-not-allowed"
          {...props}
        >
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span
            id={valueId}
            data-slot="date-picker-value"
            className={cn("min-w-0 flex-1 truncate tabular-nums", !text && !children && "text-muted-foreground")}
          >
            {children ?? (text || placeholder)}
          </span>
        </PopoverTrigger>
        {clearable && value !== null && !root.disabled ? (
          <button
            type="button"
            data-slot="date-picker-clear"
            aria-label={clearLabel}
            onClick={() => setValue(null)}
            className={cn(fieldButton, "me-1.5")}
          >
            <X aria-hidden />
          </button>
        ) : null}
      </div>
    </PopoverAnchor>
  );
}

function DatePickerContent({ className, children, onKeyDown, ...props }: React.ComponentProps<typeof PopoverContent>) {
  const { props: root, mode, pick, setMonth } = useDatePicker();
  const showShortcutHint = root.showShortcutHint ?? true;
  const today = startOfDay(new Date());
  const todayOff = Boolean((root.min && today < startOfDay(root.min)) || (root.max && today > startOfDay(root.max)));
  const goToday = () => {
    setMonth(today);
    if (mode === "single") pick(today);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (
      (event.key === "t" || event.key === "T") &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
    ) {
      if (todayOff) return;
      event.preventDefault();
      goToday();
    }
  };

  const body = React.useRef<HTMLDivElement>(null);
  return (
    <PopoverContent
      align="start"
      aria-label={root["aria-label"] ?? (mode === "range" ? "Choose dates" : "Choose a date")}
      collisionPadding={8}
      {...effectProps(root.effect)}
      onKeyDown={handleKeyDown}
      onOpenAutoFocus={(event) => focusCalendarDay(event, body.current)}
      className={cn("w-auto overflow-x-hidden p-0", effectClass(root.effect), className)}
      {...props}
    >
      <div ref={body} data-slot="date-picker-content" className="flex flex-col sm:flex-row">
        {children ?? (
          <>
            {root.presets?.length ? <DatePickerPresets /> : null}
            <DatePickerCalendar />
          </>
        )}
      </div>
      {showShortcutHint ? (
        <div data-slot="date-picker-hint" className="flex justify-end border-t border-line p-1.5">
          <Button type="button" variant="ghost" size="sm" disabled={todayOff} onClick={goToday}>
            {root.todayLabel ?? "Today"}
            <Kbd aria-hidden className="pointer-coarse:hidden">
              T
            </Kbd>
          </Button>
        </div>
      ) : null}
    </PopoverContent>
  );
}

/** The preset list: a column beside the calendar, a scrolling pill strip on a phone. */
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
        "flex gap-1 overflow-x-auto border-b border-line p-2 sm:min-w-36 sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-e sm:border-b-0",
        className,
      )}
      {...props}
    >
      {presets.map((preset) => {
        const resolved = typeof preset.value === "function" ? preset.value() : preset.value;
        const active = serialize(resolved) === current;
        return (
          <Button
            key={preset.label}
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={active}
            className={cn(
              "shrink-0 justify-start text-muted-foreground [font-weight:400] hover:text-foreground",
              active &&
                "bg-selected text-selected-foreground hover:bg-selected hover:text-selected-foreground dark:hover:bg-selected",
            )}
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
  const [hovered, setHovered] = React.useState<Date | null>(null);
  // A range with a start and no end yet: the days up to the pointer are tinted.
  const from = isRange(value) && !value.to ? value.from : undefined;
  const preview = from && hovered ? (hovered < from ? { from: hovered, to: from } : { from, to: hovered }) : undefined;
  const intl = calendarIntl(locale ?? calendarProps?.locale?.code);
  const shared = {
    ...calendarProps,
    weekStartsOn: calendarProps?.weekStartsOn ?? intl.weekStartsOn,
    formatters: { ...intl.formatters, ...calendarProps?.formatters },
    labels: { ...intl.labels, ...calendarProps?.labels },
    // Six weeks always: the pane keeps its height from month to month.
    fixedWeeks: calendarProps?.fixedWeeks ?? true,
    "data-slot": "date-picker-calendar",
    className: cn("mx-auto bg-transparent", calendarProps?.className, className),
    modifiers: { ...calendarProps?.modifiers, ...(preview ? { preview } : {}) },
    modifiersClassNames: { preview: "bg-selected/60 text-selected-foreground", ...calendarProps?.modifiersClassNames },
    onDayMouseEnter: (...args: Parameters<NonNullable<React.ComponentProps<typeof Calendar>["onDayMouseEnter"]>>) => {
      calendarProps?.onDayMouseEnter?.(...args);
      if (from) setHovered(args[0]);
    },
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
      onSelect={(next) => {
        setHovered(null);
        pick(next ?? null);
      }}
    />
  ) : (
    <Calendar
      {...shared}
      mode="single"
      selected={value instanceof Date ? value : undefined}
      // The chosen day again confirms it; the cross clears.
      onSelect={(_, day) => pick(day)}
    />
  );
}

export {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerPresets,
  DatePickerTrigger,
  datePickerPresets,
  formatSelection as formatDateSelection,
  useDatePicker,
};
