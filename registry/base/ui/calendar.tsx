"use client";

/**
 * Calendar — a month grid to pick a day or a range (react-day-picker).
 * Props: DayPicker's (`mode`, `selected`, `onSelect`…), `buttonVariant`, `captionLayout`.
 * `calendarIntl("fr-FR")` gives the names, labels and first day of a BCP 47 locale with `Intl`
 * alone, to spread on the calendar; `locale` still takes a date-fns locale.
 */
import * as React from "react";
import { type DayButton, DayPicker, getDefaultClassNames, type Locale } from "react-day-picker";
import { Button, buttonVariants } from "@/registry/base/ui/button";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass } from "@/registry/core/lib/utils";

/** The locale of the calendar around a day: a context, so the day component keeps its identity and never remounts. */
const CalendarLocaleContext = React.createContext<Partial<Locale> | undefined>(undefined);

/** "Today, Tuesday, December 22, 2026, selected": the accessible name of a day, in the reader's order. */
export function dayLabel(date: Date, modifiers: Record<string, boolean | undefined>, locale?: string) {
  const label = new Intl.DateTimeFormat(locale ?? "en-US", { dateStyle: "full" }).format(date);
  return [modifiers.today && "Today", label, modifiers.selected && "selected"].filter(Boolean).join(", ");
}

/** For the `onOpenAutoFocus` of a popover around a calendar: the chosen day (else today) takes the focus, not the first button. */
export function focusCalendarDay(event: Event, container: HTMLElement | null) {
  const day = container?.querySelector<HTMLElement>('[data-day][tabindex="0"]');
  if (!day) return;
  event.preventDefault();
  day.focus({ preventScroll: true });
}

/** Month and weekday names, day labels and first day of the week for `locale` (default: the browser's). */
export function calendarIntl(locale?: string) {
  const code = locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
  let weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  try {
    const info = new Intl.Locale(code) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (firstDay !== undefined) weekStartsOn = (firstDay % 7) as typeof weekStartsOn;
  } catch {
    // Unknown locale: the calendar's own default.
  }
  return {
    weekStartsOn,
    formatters: {
      formatCaption: (date: Date) => date.toLocaleDateString(code, { month: "long", year: "numeric" }),
      formatWeekdayName: (date: Date) => date.toLocaleDateString(code, { weekday: "narrow" }),
    },
    labels: {
      labelDayButton: (date: Date, modifiers: Record<string, boolean | undefined>) => dayLabel(date, modifiers, code),
      labelWeekday: (date: Date) => date.toLocaleDateString(code, { weekday: "long" }),
    },
  };
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  effect,
  locale,
  formatters,
  labels,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"];
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const defaultClassNames = getDefaultClassNames();

  return (
    <CalendarLocaleContext.Provider value={locale}>
      <DayPicker
        showOutsideDays={showOutsideDays}
        className={cn(
          "group/calendar bg-background p-3 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(8)] pointer-coarse:[--cell-size:--spacing(9)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
          String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
          String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
          effectClass(effect),
          className,
        )}
        captionLayout={captionLayout}
        locale={locale}
        formatters={{
          formatMonthDropdown: (date) => date.toLocaleString(locale?.code, { month: "short" }),
          ...formatters,
        }}
        labels={{
          labelDayButton: (date, modifiers) => dayLabel(date, modifiers, locale?.code),
          ...labels,
        }}
        classNames={{
          root: cn("w-fit", defaultClassNames.root),
          months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
          month: cn("flex w-full flex-col gap-2", defaultClassNames.month),
          nav: cn("absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1", defaultClassNames.nav),
          button_previous: cn(
            buttonVariants({ variant: buttonVariant }),
            "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
            defaultClassNames.button_previous,
          ),
          button_next: cn(
            buttonVariants({ variant: buttonVariant }),
            "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
            defaultClassNames.button_next,
          ),
          month_caption: cn(
            "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
            defaultClassNames.month_caption,
          ),
          dropdowns: cn(
            "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
            defaultClassNames.dropdowns,
          ),
          dropdown_root: cn(
            "cn-calendar-dropdown-root relative rounded-(--cell-radius)",
            defaultClassNames.dropdown_root,
          ),
          dropdown: cn("absolute inset-0 bg-popover opacity-0", defaultClassNames.dropdown),
          caption_label: cn(
            "font-medium select-none",
            captionLayout === "label"
              ? "cn-calendar-caption text-sm"
              : "cn-calendar-caption-label flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
            defaultClassNames.caption_label,
          ),
          month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
          weekdays: cn("flex", defaultClassNames.weekdays),
          weekday: cn(
            "flex h-(--cell-size) flex-1 items-center justify-center text-xs font-normal text-muted-foreground select-none",
            defaultClassNames.weekday,
          ),
          week: cn("mt-1 flex w-full first:mt-0", defaultClassNames.week),
          week_number_header: cn("w-(--cell-size) select-none", defaultClassNames.week_number_header),
          week_number: cn("text-xs text-subtle-foreground tabular-nums select-none", defaultClassNames.week_number),
          day: cn(
            "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
            props.showWeekNumber
              ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
              : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
            defaultClassNames.day,
          ),
          range_start: cn(
            "rounded-r-none! not-has-[[data-range-start=true][data-range-end=true]]:bg-selected",
            defaultClassNames.range_start,
          ),
          range_middle: cn(
            "rounded-none! bg-selected text-selected-foreground first:rounded-l-(--cell-radius)! last:rounded-r-(--cell-radius)!",
            defaultClassNames.range_middle,
          ),
          range_end: cn(
            "rounded-l-none! not-has-[[data-range-start=true][data-range-end=true]]:bg-selected",
            defaultClassNames.range_end,
          ),
          today: cn("font-semibold text-primary", defaultClassNames.today),
          outside: cn("text-subtle-foreground", defaultClassNames.outside),
          disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
          hidden: cn("invisible", defaultClassNames.hidden),
          ...classNames,
        }}
        components={{
          Root: CalendarRoot,
          Chevron: CalendarChevron,
          DayButton: CalendarDayButton,
          WeekNumber: CalendarWeekNumber,
          ...components,
        }}
        {...props}
      />
    </CalendarLocaleContext.Provider>
  );
}

type CalendarParts = NonNullable<React.ComponentProps<typeof DayPicker>["components"]>;

const CalendarRoot: CalendarParts["Root"] = ({ className, rootRef, ...props }) => (
  <div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />
);

const CalendarChevron: CalendarParts["Chevron"] = ({ className, orientation, ...props }) => {
  if (orientation === "left") return <ChevronLeftIcon className={cn("cn-rtl-flip size-4", className)} {...props} />;
  if (orientation === "right") return <ChevronRightIcon className={cn("cn-rtl-flip size-4", className)} {...props} />;
  return <ChevronDownIcon className={cn("size-4", className)} {...props} />;
};

const CalendarWeekNumber: CalendarParts["WeekNumber"] = ({ children, ...props }) => (
  <td {...props}>
    <div className="flex size-(--cell-size) items-center justify-center text-center">{children}</div>
  </td>
);

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale: localeProp,
  ...props
}: React.ComponentProps<typeof DayButton> & {
  locale?: Partial<Locale> | undefined;
}) {
  const defaultClassNames = getDefaultClassNames();
  const contextLocale = React.useContext(CalendarLocaleContext);
  const locale = localeProp ?? contextLocale;

  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 rounded-(--cell-radius) border-0 leading-none font-[inherit] tabular-nums focus-visible:z-20 data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground [&>span]:text-xs",
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
