// Copied from ReUI (https://reui.io, gantt, radix-nova), MIT License, Copyright (c) 2025 Keenthemes Inc.
// Adapted to Bibz UI: base primitives, icon module and cn imports. See THIRD_PARTY_NOTICES.md.
// Title: Gantt Nav
// Description: Composable navigation - Today, view selector, prev/next, go-to-date, period title, and a free toolbar slot.

"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  useGanttNavigation,
  useGanttScale,
  useGanttSelector,
  useGanttSettings,
  useGanttViewConfig,
} from "@/registry/gantt/ui/gantt/gantt";
import { useGanttHovered, useGanttUi, useGanttUiStore } from "@/registry/gantt/ui/gantt/gantt-bar";
import { toZoned } from "@/registry/gantt/ui/gantt/gantt-lib";
import type { GanttEvent, GanttScale } from "@/registry/gantt/ui/gantt/gantt-types";
import { differenceInCalendarDays, format } from "date-fns";
import { motion } from "motion/react";
import { Slot } from "@/registry/core/lib/slot";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { NumberRoll } from "@/registry/motion/ui/number-roll";
import { Button } from "@/registry/base/ui/button";
import { Calendar } from "@/registry/base/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  ArrowUpIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PanelLeftIcon,
} from "@/registry/core/lib/icons";

const GANTT_SCALES: GanttScale[] = ["day", "week", "month", "quarter", "year"];

/** Configured nav button variant/size (viewConfig.navButtonVariant/Size). */
function useNavButtonProps(): {
  variant: "ghost" | "outline" | "secondary" | "default";
  size: "sm" | "default";
  iconSize: "icon-sm" | "icon";
} {
  const viewConfig = useGanttViewConfig();
  return {
    variant: viewConfig.navButtonVariant,
    size: viewConfig.navButtonSize,
    iconSize: viewConfig.navButtonSize === "sm" ? "icon-sm" : "icon",
  };
}

type NavButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  children?: ReactNode;
  /**
   * Tooltip policy (the part that usually goes wrong on clickable elements):
   * tooltips appear ONLY on hover or keyboard focus-visible - a pointer click
   * never re-triggers them, and buttons that open overlays (the period
   * selector, consumer dialog buttons) get NO tooltip at all so nothing
   * flashes when focus returns. Icon-only buttons default to their accessible
   * label; Today defaults to the actual current date. Pass null to disable.
   */
  tooltip?: ReactNode | null;
  asChild?: boolean;
};

/** Hover/focus-visible tooltip wrapper; renders the bare button when disabled. */
function NavTooltip({ content, children }: { content: ReactNode | null; children: React.ReactElement }) {
  if (content === null || content === undefined) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{content}</TooltipContent>
    </Tooltip>
  );
}

function GanttNavToday({ className, asChild = false, children, tooltip, ...props }: NavButtonProps) {
  const { today, isToday } = useGanttNavigation();
  const settings = useGanttSettings();
  const nav = useNavButtonProps();
  // zoned: a system-zone new Date() can name a different day than Today opens.
  // A selector re-reads the clock on every render, compiled or not.
  const defaultTooltip = useGanttSelector(() =>
    format(toZoned(new Date(), settings.timeZone), settings.i18n.formats.dayTitle, { locale: settings.locale }),
  );
  return (
    <NavTooltip content={tooltip === undefined ? defaultTooltip : tooltip}>
      <Button
        variant={nav.variant}
        size={nav.size}
        data-slot="gantt-nav-today"
        data-active={isToday || undefined}
        className={cn(className)}
        onClick={today}
        asChild={asChild}
        {...props}
      >
        {children ?? settings.i18n.labels.today}
      </Button>
    </NavTooltip>
  );
}

function GanttNavPrev({ className, asChild = false, children, tooltip, ...props }: NavButtonProps) {
  const { prev } = useGanttNavigation();
  const settings = useGanttSettings();
  const nav = useNavButtonProps();
  return (
    <NavTooltip content={tooltip === undefined ? settings.i18n.labels.previous : tooltip}>
      <Button
        variant={nav.variant}
        size={nav.iconSize}
        data-slot="gantt-nav-prev"
        aria-label={settings.i18n.labels.previous}
        className={cn(className)}
        onClick={prev}
        asChild={asChild}
        {...props}
      >
        {children ?? <ChevronLeftIcon className="size-4" aria-hidden="true" />}
      </Button>
    </NavTooltip>
  );
}

function GanttNavNext({ className, asChild = false, children, tooltip, ...props }: NavButtonProps) {
  const { next } = useGanttNavigation();
  const settings = useGanttSettings();
  const nav = useNavButtonProps();
  return (
    <NavTooltip content={tooltip === undefined ? settings.i18n.labels.next : tooltip}>
      <Button
        variant={nav.variant}
        size={nav.iconSize}
        data-slot="gantt-nav-next"
        aria-label={settings.i18n.labels.next}
        className={cn(className)}
        onClick={next}
        asChild={asChild}
        {...props}
      >
        {children ?? <ChevronRightIcon className="size-4" aria-hidden="true" />}
      </Button>
    </NavTooltip>
  );
}

interface GanttTitleProps extends HTMLAttributes<HTMLDivElement> {
  format?: (ctx: { title: string }) => ReactNode;
  asChild?: boolean;
}

function GanttTitle({ className, asChild = false, children, format: formatTitle, ...props }: GanttTitleProps) {
  const { title } = useGanttNavigation();
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="gantt-title"
      aria-live="polite"
      className={cn("min-w-0 truncate text-sm font-semibold", className)}
      {...props}
    >
      {children ?? formatTitle?.({ title }) ?? title}
    </Comp>
  );
}

interface GanttScaleSwitcherProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  children?: ReactNode;
  /** Hover/focus-visible hint; defaults to the "Select view" label. Pass
   *  null to disable (overlay-opener policy). */
  tooltip?: ReactNode | null;
  /** The offered scales, in menu order. Default: all five. */
  scales?: GanttScale[];
  asChild?: boolean;
}

/**
 * Scale switcher ("Select view"): Day / Week / Month / Quarter / Year, a ghost
 * dropdown button (same shape as the event-calendar view switcher).
 */
function GanttScaleSwitcher({
  className,
  asChild,
  children,
  tooltip,
  scales = GANTT_SCALES,
  ...props
}: GanttScaleSwitcherProps) {
  const { scale, setScale } = useGanttScale();
  const settings = useGanttSettings();
  const nav = useNavButtonProps();
  const labels = settings.i18n.labels;
  // Controlled open: selecting a scale swaps the whole track subtree in the
  // same click, so closing must not depend on the menu's internal handler.
  const [open, setOpen] = useState(false);
  // Hover-only tooltip: when the menu closes, Radix focuses the trigger
  // again and a focus-opened tooltip would flash - Radix has no open reason,
  // so focus opens are suppressed at the trigger via preventDefault.
  const [tipOpen, setTipOpen] = useState(false);

  const selectScale = (next: GanttScale) => {
    setOpen(false);
    setScale(next);
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next: boolean) => {
        setOpen(next);
        if (next) setTipOpen(false);
      }}
    >
      {/* Tooltip on an overlay-opener: hover-only (focus opens ignored) and
          force-closed while the menu is up, so it never lingers or flashes
          when focus returns on close. */}
      <Tooltip open={tipOpen && !open} onOpenChange={(next: boolean) => setTipOpen(next)}>
        <DropdownMenuTrigger asChild>
          <TooltipTrigger asChild onFocus={(e) => e.preventDefault()}>
            <Button
              variant={nav.variant}
              size={nav.size}
              data-slot="gantt-scale-switcher"
              aria-label={labels.selectView}
              className={cn("gap-1", className)}
              {...props}
            >
              {children ?? (
                <>
                  {labels.scales[scale]}
                  <ChevronDownIcon className="size-4 opacity-60" aria-hidden="true" />
                </>
              )}
            </Button>
          </TooltipTrigger>
        </DropdownMenuTrigger>
        {tipOpen && !open && tooltip !== null && (
          <TooltipContent side="bottom">{tooltip ?? labels.selectView}</TooltipContent>
        )}
      </Tooltip>
      <DropdownMenuContent align="start" className="min-w-36">
        {/* Keep the label inside the group so it stays associated with its items */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-muted-foreground font-normal">{labels.selectView}</DropdownMenuLabel>
          {scales.map((value) => (
            <DropdownMenuItem key={value} data-active={scale === value || undefined} onClick={() => selectScale(value)}>
              {labels.scales[value]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Plan totals for the readout: duration-weighted completion, against the calendar. */
interface GanttPlanSummary {
  tasks: number;
  milestones: number;
  /** 0-100, duration-weighted; null without tasks. */
  progress: number | null;
  /** 0-100: where the plan should stand today if every task ran at an even pace. */
  expected: number | null;
}

/** How far through its own window `event` should be at `now`, 0-1. */
function expectedShare(event: GanttEvent, now: number): number {
  const start = event.start.getTime();
  const end = event.end.getTime();
  if (end <= start) return now >= start ? 1 : 0;
  return Math.min(Math.max((now - start) / (end - start), 0), 1);
}

function summarizePlan(events: GanttEvent[], now: number): GanttPlanSummary {
  let tasks = 0;
  let milestones = 0;
  let weight = 0;
  let done = 0;
  let due = 0;
  for (const event of events) {
    // a recurring series has no single window to weigh
    if (event.recurrence) continue;
    const span = event.end.getTime() - event.start.getTime();
    if (span <= 0) {
      milestones += 1;
      continue;
    }
    tasks += 1;
    weight += span;
    done += span * Math.min(Math.max(event.progress ?? 0, 0), 100);
    due += span * expectedShare(event, now) * 100;
  }
  return {
    tasks,
    milestones,
    progress: weight > 0 ? Math.round(done / weight) : null,
    expected: weight > 0 ? Math.round(due / weight) : null,
  };
}

interface GanttReadoutProps extends HTMLAttributes<HTMLDivElement> {
  /** Replaces the default title ("Overall progress"). */
  label?: ReactNode;
}

/**
 * The reading header, in the chart family's grammar: a small label, the big
 * figure rolling on a `NumberRoll`, a variation chip and a comparison line.
 * At rest it reads the plan (completion weighted by duration, against what
 * the calendar expects today); over a bar it reads that task instead, so the
 * gantt needs no floating tooltip while it is mounted.
 */
function GanttReadout({ className, label, ...props }: GanttReadoutProps) {
  const settings = useGanttSettings();
  const labels = settings.i18n.labels;
  const { title } = useGanttNavigation();
  const events = useGanttSelector((state) => state.events);
  const hovered = useGanttHovered();
  const ui = useGanttUiStore();
  useEffect(() => {
    ui.set({ readouts: ui.get().readouts + 1 });
    return () => ui.set({ readouts: ui.get().readouts - 1 });
  }, [ui]);
  // a selector re-reads the clock on every render; minutes are plenty here
  const nowMinute = useGanttSelector(() => Math.floor(Date.now() / 60000));
  const plan = useMemo(() => summarizePlan(events, nowMinute * 60000), [events, nowMinute]);

  let heading: ReactNode = label ?? labels.overallProgress;
  let value = plan.progress ?? 0;
  let suffix = "%";
  let delta: number | null = plan.progress !== null && plan.expected !== null ? plan.progress - plan.expected : null;
  let line: ReactNode = (
    <>
      <span className="text-foreground/80">{title}</span>
      <span aria-hidden> · </span>
      {labels.tasks(plan.tasks)}
      {plan.milestones > 0 && (
        <>
          <span aria-hidden> · </span>
          {labels.milestones(plan.milestones)}
        </>
      )}
      {plan.expected !== null && (
        <span className="hidden @4xl/gantt:inline">
          <span aria-hidden> · </span>
          {labels.expected(plan.expected)}
        </span>
      )}
    </>
  );

  if (hovered) {
    const event = hovered.event;
    const start = toZoned(hovered.start, settings.timeZone);
    const end = toZoned(hovered.end, settings.timeZone);
    const range = settings.i18n.functions.formatEventTime(start, end, hovered.allDay, settings.locale);
    heading = event.title;
    if (hovered.end.getTime() === hovered.start.getTime()) {
      const days = differenceInCalendarDays(start, toZoned(new Date(nowMinute * 60000), settings.timeZone));
      value = Math.abs(days);
      suffix = " d";
      delta = null;
      line = (
        <>
          <span className="text-foreground/80">{labels.daysAway(days)}</span>
          <span aria-hidden> · </span>
          {format(start, "MMM d", { locale: settings.locale })}
        </>
      );
    } else {
      const progress = Math.min(Math.max(Math.round(event.progress ?? 0), 0), 100);
      const expected = Math.round(expectedShare(event, nowMinute * 60000) * 100);
      value = progress;
      delta = event.recurrence ? null : progress - expected;
      const days = Math.max(differenceInCalendarDays(end, start), 1);
      line = (
        <>
          <span className="text-foreground/80">{range}</span>
          <span aria-hidden> · </span>
          {labels.durationDays(days)}
        </>
      );
    }
  }

  return (
    <div
      data-slot="gantt-readout"
      data-reading={hovered ? "task" : "plan"}
      className={cn("min-w-0", className)}
      {...props}
    >
      <div className="text-muted-foreground truncate text-[0.75rem] leading-5 @md/gantt:text-[0.8125rem]">
        {heading}
      </div>
      <div className="flex items-center gap-2">
        <NumberRoll
          value={value}
          suffix={suffix}
          from={0}
          className="text-foreground items-center text-[1.375rem] leading-8 font-medium tracking-[-0.03em] @md/gantt:text-[1.625rem]"
        />
        {delta !== null && (
          <span
            data-slot="gantt-readout-delta"
            data-trend={delta >= 0 ? "up" : "down"}
            className={cn(
              "inline-flex h-5 items-center gap-0.5 rounded-full px-1.5 text-[0.6875rem] font-medium tabular-nums transition-colors duration-slow",
              delta >= 0 ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
            )}
          >
            <ArrowUpIcon
              aria-hidden="true"
              className={cn(
                "size-3 transition-transform duration-slower ease-[cubic-bezier(0.34,1.36,0.64,1)]",
                delta < 0 && "rotate-180",
              )}
            />
            {labels.points(delta)}
          </span>
        )}
      </div>
      <div className="text-muted-foreground truncate text-[0.6875rem] leading-5 tabular-nums @md/gantt:text-[0.75rem]">
        {line}
      </div>
    </div>
  );
}

interface GanttScaleTabsProps extends HTMLAttributes<HTMLDivElement> {
  /** The offered scales, in order. Default: all five. */
  scales?: GanttScale[];
}

/**
 * The scale switch as a pill radiogroup with a sliding indicator, the
 * selector of the chart family. Arrow keys move and select; Home/End jump.
 */
function GanttScaleTabs({ className, scales = GANTT_SCALES, ...props }: GanttScaleTabsProps) {
  const { scale, setScale } = useGanttScale();
  const labels = useGanttSettings().i18n.labels;
  const preset = useMotionPreset();
  const pill = `${useId()}-scale`;
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = scales.indexOf(scale);
    const last = scales.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? index === last
          ? 0
          : index + 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? index <= 0
            ? last
            : index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    const target = scales[next];
    if (!target) return;
    setScale(target);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={labels.selectView}
      data-slot="gantt-scale-tabs"
      onKeyDown={onKeyDown}
      className={cn(
        "bg-muted/60 relative inline-flex h-7 shrink-0 items-center rounded-full p-0.5 shadow-[inset_0_0_0_1px_var(--color-line-subtle)]",
        className,
      )}
      {...props}
    >
      {scales.map((value, index) => {
        const active = value === scale;
        return (
          <button
            key={value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            data-active={active || undefined}
            onClick={() => setScale(value)}
            className={cn(
              "text-muted-foreground hover:text-foreground relative h-6 rounded-full px-2.5 text-[0.71875rem] font-medium transition-colors duration-base outline-none",
              "focus-visible:ring-ring/50 focus-visible:ring-2 data-active:text-foreground",
              "pointer-coarse:h-6 pointer-coarse:px-3",
            )}
          >
            {active && (
              <motion.span
                aria-hidden
                layoutId={pill}
                className="absolute inset-0 rounded-full bg-(--gantt-surface,var(--color-background)) shadow-[0_0_0_1px_var(--color-line)]"
                transition={preset.reduced ? { duration: 0 } : preset.spring.snappy}
              />
            )}
            <span className="relative">{labels.scales[value]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Shows or hides the task list; automatic (hidden on a narrow gantt) until pressed. */
function GanttTreeToggle({ className, children, tooltip, asChild = false, ...props }: NavButtonProps) {
  const settings = useGanttSettings();
  const nav = useNavButtonProps();
  const ui = useGanttUiStore();
  const open = useGanttUi((state) => state.treeOpen ?? state.autoTreeOpen);
  return (
    <NavTooltip content={tooltip === undefined ? settings.i18n.labels.taskList : tooltip}>
      <Button
        variant={nav.variant}
        size={nav.iconSize}
        data-slot="gantt-tree-toggle"
        aria-label={settings.i18n.labels.taskList}
        aria-pressed={open}
        className={cn("text-muted-foreground aria-pressed:text-foreground", className)}
        onClick={() => ui.set({ treeOpen: !open })}
        asChild={asChild}
        {...props}
      >
        {children ?? <PanelLeftIcon className="size-4" aria-hidden="true" />}
      </Button>
    </NavTooltip>
  );
}

interface GanttDatePickerProps {
  className?: string;
}

/**
 * Compact go-to-date picker (shadcn Calendar in a popover). No tooltip by
 * design: it opens an overlay (see the NavButtonProps tooltip policy).
 */
function GanttDatePicker({ className }: GanttDatePickerProps) {
  const { date, goTo } = useGanttNavigation();
  const settings = useGanttSettings();
  const nav = useNavButtonProps();
  const [open, setOpen] = useState(false);
  const zoned = toZoned(date, settings.timeZone);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={nav.variant}
          size={nav.iconSize}
          data-slot="gantt-date-picker"
          aria-label={settings.i18n.labels.goToDate}
          className={cn(className)}
        >
          <CalendarIcon className="size-4" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0!">
        <Calendar
          mode="single"
          selected={zoned}
          defaultMonth={zoned}
          locale={settings.locale}
          weekStartsOn={settings.weekStartsOn}
          onSelect={(next: Date | undefined) => {
            if (next) {
              goTo(next);
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

interface GanttToolbarProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

/** Free slot for consumer toolbar buttons; pure layout shell. */
function GanttToolbar({ className, asChild = false, children, ...props }: GanttToolbarProps) {
  const viewConfig = useGanttViewConfig();
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="gantt-toolbar"
      className={cn("flex items-center gap-2", viewConfig.classNames?.toolbar, className)}
      {...props}
    >
      {children}
    </Comp>
  );
}

interface GanttNavProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
}

/**
 * Default composed nav: the reading header (GanttReadout) on the left, the
 * scale pill and the period controls on the right - stacked on a narrow
 * gantt. GanttScaleSwitcher (the dropdown) and GanttDatePicker stay
 * available for custom compositions. Pass children to use it as a pure
 * layout shell instead.
 */
function GanttNav({ className, asChild = false, children, ...props }: GanttNavProps) {
  const viewConfig = useGanttViewConfig();
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="gantt-nav"
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-3 py-2",
        // the composed header breathes like a chart card's head
        !children && "items-end px-4 pt-4 pb-3 @md/gantt:px-5 @md/gantt:pt-5",
        viewConfig.stickyNav && "sticky top-0 z-30 bg-(--gantt-surface,var(--color-background))",
        viewConfig.classNames?.nav,
        className,
      )}
      {...props}
    >
      {children ?? (
        // Shared provider: first tooltip waits, moving between buttons is instant
        <TooltipProvider delayDuration={600} skipDelayDuration={300}>
          <GanttReadout className="min-w-[12rem] flex-1" />
          <div className="flex w-full flex-wrap items-center gap-1.5 @lg/gantt:w-auto @lg/gantt:flex-nowrap">
            <GanttTreeToggle className="-ms-1.5 @lg/gantt:ms-0" />
            <div className="flex items-center">
              <GanttNavPrev />
              <GanttNavToday />
              <GanttNavNext />
            </div>
            <GanttScaleTabs className="ms-auto" />
          </div>
        </TooltipProvider>
      )}
    </Comp>
  );
}

export {
  GANTT_SCALES,
  GanttDatePicker,
  GanttNav,
  GanttNavNext,
  GanttNavPrev,
  GanttNavToday,
  GanttReadout,
  GanttScaleSwitcher,
  GanttScaleTabs,
  GanttTitle,
  GanttToolbar,
  GanttTreeToggle,
  summarizePlan,
};
export type {
  GanttNavProps,
  GanttPlanSummary,
  GanttReadoutProps,
  GanttScaleSwitcherProps,
  GanttScaleTabsProps,
  GanttTitleProps,
  GanttToolbarProps,
};
