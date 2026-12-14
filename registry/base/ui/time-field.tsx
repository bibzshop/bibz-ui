"use client";

/**
 * `<TimeField>` — Hairline-inspired time control with rolling animated hour/minute
 * segments (keyboard arrows, mouse wheel, or direct digit typing), optional 12h
 * spring AM/PM toggle, quick presets + "Now", material effects, and two smooth
 * scroll-snap dials in a popover.
 *
 * Props: `value` (`HH:MM` or `""`), `onChange`, `disabled`, `label`,
 * `disabledHint`, `hoursLabel` / `minutesLabel`, `format` (`"24h"` | `"12h"`),
 * `presets` (`string[]`), `showNow` (default true), `effect` (`ComponentEffect`),
 * `className`.
 */
import { AnimatePresence, motion } from "motion/react";
import React from "react";

import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { Clock } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

/** Five-minute steps on the dial. Anything finer is typed or stepped with arrows. */
const MINUTE_STEP = 5;
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, i) => i * MINUTE_STEP);

const pad = (n: number) => String(n).padStart(2, "0");

/** The hour a minute-first pick lands on when no hour was chosen yet. */
const DEFAULT_HOUR = "09";

/**
 * The dial's depth cue.
 *
 * The list dissolves into the panel at both ends instead of being chopped by a
 * hard edge, which is what makes a bounded scroller read as a wheel that
 * continues rather than a box that ran out.
 */
const FADE = "linear-gradient(to bottom, transparent 0, #000 2rem, #000 calc(100% - 2rem), transparent 100%)";

/** A thin, low-contrast scrollbar — the only standing hint that the dial moves. */
const DIAL_SCROLLBAR: React.CSSProperties = {
  scrollbarWidth: "thin",
  scrollbarColor: "color-mix(in oklab, var(--foreground) 18%, transparent) transparent",
};

/**
 * Free text → a committed `HH:MM`.
 *
 * `draft` is what the field shows mid-typing ("09", "9:3"); `committed` is
 * non-null only once the parts form a real time, so typing is never blocked
 * half-way and a half-written value never reaches the caller.
 */
export const normaliseTimeInput = (raw: string): { draft: string; committed: string | null } => {
  const [left, right] = raw.split(/[:hH.]/, 2);
  const typed = right !== undefined;

  const hourDigits = typed
    ? (left ?? "").replace(/\D/g, "").slice(0, 2)
    : (left ?? "").replace(/\D/g, "").slice(0, 4).slice(0, 2);
  const minuteDigits = typed
    ? right.replace(/\D/g, "").slice(0, 2)
    : (left ?? "").replace(/\D/g, "").slice(0, 4).slice(2);

  const draft = typed || minuteDigits.length > 0 ? `${hourDigits}:${minuteDigits}` : hourDigits;

  if (hourDigits.length === 0 || minuteDigits.length < 2) {
    return { draft, committed: null };
  }
  const hours = Number(hourDigits);
  const minutes = Number(minuteDigits);
  if (hours > 23 || minutes > 59) return { draft, committed: null };
  return { draft, committed: `${pad(hours)}:${pad(minutes)}` };
};

export interface TimeFieldProps {
  /** `HH:MM` (24-hour canonical format), or `""` for no time. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** No day chosen yet — an hour on its own is not a deadline. */
  readonly disabled?: boolean;
  readonly label?: string;
  /** Tooltip while disabled, e.g. "Pick a date first". */
  readonly disabledHint?: string;
  /** Accessible names of the two dials and segments. */
  readonly hoursLabel?: string;
  readonly minutesLabel?: string;
  /** Clock display format. Value remains canonical 24-hour `HH:MM`. */
  readonly format?: "24h" | "12h";
  /** Quick preset times in `HH:MM` format shown inside the dial popover. */
  readonly presets?: readonly string[];
  /** Show a "Now" quick button inside the popover. Defaults to `true`. */
  readonly showNow?: boolean;
  /** Label for the "Now" quick button. */
  readonly nowLabel?: string;
  /** Material surface modifier applied to the field and dial popover. */
  readonly effect?: ComponentEffect;
  /** Extra classes for the field container. */
  readonly className?: string;
}

type Period = "AM" | "PM";

function to12Hour(hour24: number): { hour12: number; period: Period } {
  const period: Period = hour24 >= 12 ? "PM" : "AM";
  const mod = hour24 % 12;
  return { hour12: mod === 0 ? 12 : mod, period };
}

function to24Hour(hour12: number, period: Period): number {
  const normalized = ((hour12 - 1) % 12) + 1;
  if (period === "AM") return normalized === 12 ? 0 : normalized;
  return normalized === 12 ? 12 : normalized + 12;
}

function formatPresetLabel(preset: string, format: "24h" | "12h"): string {
  const [hStr, mStr] = preset.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (format === "24h" || !Number.isFinite(h) || !Number.isFinite(m)) return preset;
  const { hour12, period } = to12Hour(h);
  return `${hour12}:${pad(m)} ${period}`;
}

/**
 * Attaches a non-passive wheel listener to a segment so rolling the mouse wheel
 * steps the digit smoothly without scrolling the surrounding page.
 */
function useWheelStep(ref: React.RefObject<HTMLElement | null>, enabled: boolean, onStep: (delta: 1 | -1) => void) {
  const callbackRef = React.useRef(onStep);
  callbackRef.current = onStep;

  React.useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const handler = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();
      event.stopPropagation();
      callbackRef.current(event.deltaY < 0 ? 1 : -1);
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [ref, enabled]);
}

export const TimeField: React.FC<TimeFieldProps> = ({
  value,
  onChange,
  disabled = false,
  label = "Time",
  disabledHint,
  hoursLabel = "Hours",
  minutesLabel = "Minutes",
  format = "24h",
  presets,
  showNow = true,
  nowLabel = "Now",
  effect,
  className,
}) => {
  const m = useMotionPreset();
  const [open, setOpen] = React.useState(false);
  const [hourDir, setHourDir] = React.useState<1 | -1>(1);
  const [minuteDir, setMinuteDir] = React.useState<1 | -1>(1);
  const anchorRef = React.useRef<HTMLDivElement | null>(null);
  const hourSegRef = React.useRef<HTMLButtonElement | null>(null);
  const minuteSegRef = React.useRef<HTMLButtonElement | null>(null);
  const hourBufRef = React.useRef("");
  const minuteBufRef = React.useRef("");
  const periodLayoutId = React.useId();

  const [hhRaw, mmRaw] = value ? value.split(":") : ["", ""];
  const hasValue = Boolean(hhRaw && mmRaw);
  const hour24 = hasValue ? Number(hhRaw) : null;
  const minuteNum = hasValue ? Number(mmRaw) : null;

  const { hour12, period } = hour24 !== null ? to12Hour(hour24) : { hour12: null, period: "AM" as Period };
  const displayHour = hour24 === null ? "--" : format === "12h" ? pad(hour12 ?? 12) : pad(hour24);
  const displayMinute = minuteNum === null ? "--" : pad(minuteNum);

  const commitTime = React.useCallback(
    (nextHour24: number, nextMinute: number, dirs?: { h?: 1 | -1; m?: 1 | -1 }) => {
      const clampedH = ((nextHour24 % 24) + 24) % 24;
      const clampedM = ((nextMinute % 60) + 60) % 60;
      if (dirs?.h) setHourDir(dirs.h);
      else if (hour24 !== null && clampedH !== hour24) setHourDir(clampedH > hour24 ? 1 : -1);
      if (dirs?.m) setMinuteDir(dirs.m);
      else if (minuteNum !== null && clampedM !== minuteNum) setMinuteDir(clampedM > minuteNum ? 1 : -1);
      onChange(`${pad(clampedH)}:${pad(clampedM)}`);
    },
    [hour24, minuteNum, onChange],
  );

  const stepHour = React.useCallback(
    (delta: 1 | -1) => {
      if (disabled) return;
      const baseH = hour24 ?? Number(DEFAULT_HOUR);
      const baseM = minuteNum ?? 0;
      if (format === "12h") {
        const current12 = to12Hour(baseH);
        const next12 = ((current12.hour12 - 1 + delta + 12) % 12) + 1;
        commitTime(to24Hour(next12, current12.period), baseM, { h: delta });
      } else {
        commitTime(baseH + delta, baseM, { h: delta });
      }
    },
    [disabled, hour24, minuteNum, format, commitTime],
  );

  const stepMinute = React.useCallback(
    (delta: 1 | -1, stepSize = 1) => {
      if (disabled) return;
      const baseH = hour24 ?? Number(DEFAULT_HOUR);
      const baseM = minuteNum ?? 0;
      commitTime(baseH, baseM + delta * stepSize, { m: delta });
    },
    [disabled, hour24, minuteNum, commitTime],
  );

  const togglePeriod = React.useCallback(
    (nextPeriod: Period) => {
      if (disabled) return;
      if (hour24 === null) {
        commitTime(nextPeriod === "PM" ? 12 : Number(DEFAULT_HOUR), 0);
        return;
      }
      const current = to12Hour(hour24);
      if (current.period === nextPeriod) return;
      commitTime(to24Hour(current.hour12, nextPeriod), minuteNum ?? 0, {
        h: nextPeriod === "PM" ? 1 : -1,
      });
    },
    [disabled, hour24, minuteNum, commitTime],
  );

  useWheelStep(hourSegRef, !disabled, stepHour);
  useWheelStep(minuteSegRef, !disabled, (d) => stepMinute(d, 1));

  const handleHourKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      hourBufRef.current = "";
      stepHour(1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      hourBufRef.current = "";
      stepHour(-1);
    } else if (event.key === "ArrowRight" || event.key === ":") {
      event.preventDefault();
      hourBufRef.current = "";
      minuteSegRef.current?.focus();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      hourBufRef.current = "";
      onChange("");
    } else if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      hourBufRef.current = "";
      setOpen(false);
    } else if (format === "12h" && (event.key === "a" || event.key === "A")) {
      event.preventDefault();
      togglePeriod("AM");
    } else if (format === "12h" && (event.key === "p" || event.key === "P")) {
      event.preventDefault();
      togglePeriod("PM");
    } else if (/^\d$/.test(event.key)) {
      event.preventDefault();
      const baseM = minuteNum ?? 0;
      const prev = hourBufRef.current;
      const maxH = format === "12h" ? 12 : 23;
      const minH = format === "12h" ? 1 : 0;

      if (prev.length === 1) {
        const combined = Number(prev + event.key);
        if (combined >= minH && combined <= maxH) {
          hourBufRef.current = "";
          const h24 = format === "12h" ? to24Hour(combined, period) : combined;
          commitTime(h24, baseM, { h: 1 });
          minuteSegRef.current?.focus();
          return;
        }
      }
      const single = Number(event.key);
      const maxFirst = format === "12h" ? 1 : 2;
      if (single > maxFirst) {
        hourBufRef.current = "";
        const h24 = format === "12h" ? to24Hour(single, period) : single;
        commitTime(h24, baseM, { h: 1 });
        minuteSegRef.current?.focus();
      } else {
        hourBufRef.current = event.key;
        if (single >= minH) {
          const h24 = format === "12h" ? to24Hour(single, period) : single;
          commitTime(h24, baseM, { h: 1 });
        }
      }
    }
  };

  const handleMinuteKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      minuteBufRef.current = "";
      stepMinute(1, event.shiftKey ? MINUTE_STEP : 1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      minuteBufRef.current = "";
      stepMinute(-1, event.shiftKey ? MINUTE_STEP : 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      minuteBufRef.current = "";
      hourSegRef.current?.focus();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      minuteBufRef.current = "";
      onChange("");
    } else if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      minuteBufRef.current = "";
      setOpen(false);
    } else if (format === "12h" && (event.key === "a" || event.key === "A")) {
      event.preventDefault();
      togglePeriod("AM");
    } else if (format === "12h" && (event.key === "p" || event.key === "P")) {
      event.preventDefault();
      togglePeriod("PM");
    } else if (/^\d$/.test(event.key)) {
      event.preventDefault();
      const baseH = hour24 ?? Number(DEFAULT_HOUR);
      const prev = minuteBufRef.current;
      if (prev.length === 1) {
        const combined = Number(prev + event.key);
        if (combined <= 59) {
          minuteBufRef.current = "";
          commitTime(baseH, combined, { m: 1 });
          return;
        }
      }
      const single = Number(event.key);
      if (single > 5) {
        minuteBufRef.current = "";
        commitTime(baseH, single, { m: 1 });
      } else {
        minuteBufRef.current = event.key;
        commitTime(baseH, single, { m: 1 });
      }
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const text = event.clipboardData.getData("text");
    const { committed } = normaliseTimeInput(text);
    if (committed) {
      event.preventDefault();
      onChange(committed);
    }
  };

  const pickNow = () => {
    const now = new Date();
    commitTime(now.getHours(), now.getMinutes());
  };

  const selectedDialHour = hour24 === null ? "" : format === "12h" ? pad(hour12 ?? 12) : pad(hour24);
  const selectedDialMinute = minuteNum === null ? "" : pad(minuteNum);

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          ref={anchorRef}
          role="group"
          aria-label={label}
          data-slot="time-field"
          data-state={open ? "open" : "closed"}
          data-format={format}
          data-disabled={disabled ? "true" : undefined}
          title={disabled ? (disabledHint ?? label) : label}
          onPaste={handlePaste}
          onClick={() => {
            if (!disabled) setOpen(true);
          }}
          {...effectProps(effect)}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-(--field-radius) border border-input bg-field px-2 text-xs shadow-(--field-shadow) transition-[color,border-color,box-shadow]",
            "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
            hasValue && "border-primary/40",
            disabled && "pointer-events-none cursor-not-allowed opacity-50",
            effectClass(effect),
            className,
          )}
        >
          <Clock
            className={cn("size-3.5 shrink-0 transition-colors", open ? "text-primary" : "text-muted-foreground")}
            aria-hidden
          />

          <div className="inline-flex items-center font-mono tabular-nums">
            <RollingSegment
              ref={hourSegRef}
              data-slot="time-field-hours"
              aria-label={hoursLabel}
              aria-valuenow={hour24 === null ? undefined : format === "12h" ? (hour12 ?? undefined) : hour24}
              aria-valuemin={format === "12h" ? 1 : 0}
              aria-valuemax={format === "12h" ? 12 : 23}
              aria-valuetext={displayHour}
              value={displayHour}
              direction={hourDir}
              empty={!hasValue}
              disabled={disabled}
              onFocus={() => {
                hourBufRef.current = "";
                if (!disabled) setOpen(true);
              }}
              onBlur={() => {
                hourBufRef.current = "";
              }}
              onKeyDown={handleHourKeyDown}
            />
            <span aria-hidden className={cn("select-none px-0.5 text-muted-foreground", !hasValue && "opacity-60")}>
              :
            </span>
            <RollingSegment
              ref={minuteSegRef}
              data-slot="time-field-minutes"
              aria-label={minutesLabel}
              aria-valuenow={minuteNum ?? undefined}
              aria-valuemin={0}
              aria-valuemax={59}
              aria-valuetext={displayMinute}
              value={displayMinute}
              direction={minuteDir}
              empty={!hasValue}
              disabled={disabled}
              onFocus={() => {
                minuteBufRef.current = "";
                if (!disabled) setOpen(true);
              }}
              onBlur={() => {
                minuteBufRef.current = "";
              }}
              onKeyDown={handleMinuteKeyDown}
            />
          </div>

          {format === "12h" ? (
            <div
              role="radiogroup"
              aria-label="AM or PM"
              data-slot="time-field-period"
              className="ms-1 inline-flex items-center rounded-(--button-radius) border border-border/70 bg-muted/60 p-0.5"
              onClick={(event) => event.stopPropagation()}
            >
              {(["AM", "PM"] as const).map((item) => {
                const active = period === item && hasValue;
                const visuallySelected = period === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled}
                    onClick={() => togglePeriod(item)}
                    className={cn(
                      "relative inline-flex h-5 items-center justify-center rounded-[calc(var(--button-radius)-2px)] px-1.5 text-[10px] font-semibold tracking-wide outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
                      visuallySelected ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {visuallySelected ? (
                      <motion.span
                        layoutId={`${periodLayoutId}-ampm`}
                        transition={m.spring.snappy}
                        aria-hidden
                        className="pointer-events-none absolute inset-0 rounded-[calc(var(--button-radius)-2px)] bg-primary shadow-xs"
                      />
                    ) : null}
                    <span className="relative z-10">{item}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </PopoverAnchor>

      <PopoverContent
        align="start"
        {...effectProps(effect)}
        className={cn("w-auto overflow-hidden p-0", effectClass(effect))}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onInteractOutside={(e) => {
          if (e.target instanceof Node && anchorRef.current?.contains(e.target)) {
            e.preventDefault();
          }
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: m.reduced ? 0 : -4, scale: m.scaleEnter }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={m.transition.enter}
          className="flex flex-col"
        >
          {(presets && presets.length > 0) || showNow ? (
            <div
              data-slot="time-field-presets"
              className="flex flex-wrap items-center gap-1 border-b border-border/60 bg-muted/25 p-2"
            >
              {presets?.map((preset) => {
                const active = preset === value;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const [hStr, mStr] = preset.split(":");
                      const h = Number(hStr);
                      const min = Number(mStr);
                      if (Number.isFinite(h) && Number.isFinite(min)) {
                        commitTime(h, min);
                      } else {
                        onChange(preset);
                      }
                    }}
                    className={cn(
                      "inline-flex h-6 items-center rounded-(--button-radius) border px-2 font-mono text-[11px] tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                      active
                        ? "border-primary/40 bg-primary text-primary-foreground shadow-xs"
                        : "border-border/70 bg-background/70 text-foreground hover:border-primary/30 hover:bg-accent",
                    )}
                  >
                    {formatPresetLabel(preset, format)}
                  </button>
                );
              })}
              {showNow ? (
                <button
                  type="button"
                  data-slot="time-field-now"
                  onClick={pickNow}
                  className="ms-auto inline-flex h-6 items-center gap-1 rounded-(--button-radius) border border-primary/25 bg-primary/10 px-2 text-[11px] font-medium text-primary transition-colors outline-none hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <Clock className="size-3" aria-hidden />
                  <span>{nowLabel}</span>
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-2 border-b border-border/40 bg-muted/15 px-1 py-1 text-center text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
            <span>{hoursLabel}</span>
            <span>{minutesLabel}</span>
          </div>

          <div className="relative flex items-stretch divide-x divide-border/40">
            {/* Hairline active center-band indicator */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-1.5 top-1/2 z-0 h-9 -translate-y-1/2 rounded-lg border border-primary/25 bg-primary/8"
            />
            <TimeDial
              aria-label={hoursLabel}
              values={format === "12h" ? HOURS_12 : HOURS_24}
              selected={selectedDialHour}
              delay={0}
              onPick={(v) => {
                const picked = Number(v);
                const h24 = format === "12h" ? to24Hour(picked, period) : picked;
                commitTime(h24, minuteNum ?? 0);
              }}
            />
            <TimeDial
              aria-label={minutesLabel}
              values={MINUTES}
              selected={selectedDialMinute}
              delay={70}
              onPick={(v) => {
                const baseH = hour24 ?? Number(DEFAULT_HOUR);
                commitTime(baseH, Number(v));
              }}
            />
          </div>
        </motion.div>
      </PopoverContent>
    </Popover>
  );
};

interface RollingSegmentProps extends Omit<React.ComponentProps<"button">, "value"> {
  value: string;
  direction: 1 | -1;
  empty: boolean;
}

const RollingSegment = React.forwardRef<HTMLButtonElement, RollingSegmentProps>(
  ({ value, direction, empty, className, ...props }, ref) => {
    const m = useMotionPreset();
    return (
      <button
        ref={ref}
        type="button"
        role="spinbutton"
        className={cn(
          "relative inline-flex h-6 w-7 items-center justify-center overflow-hidden rounded-[calc(var(--field-radius)-3px)] text-center text-xs font-medium outline-none transition-colors",
          "hover:bg-accent/70 focus-visible:bg-primary/12 focus-visible:text-primary focus-visible:ring-1 focus-visible:ring-primary/40",
          empty ? "text-muted-foreground" : "text-foreground",
          className,
        )}
        {...props}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: m.reduced ? 0 : direction * 9 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: m.reduced ? 0 : -direction * 9 }}
            transition={m.transition.fast}
            className="block leading-none tabular-nums"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </button>
    );
  },
);
RollingSegment.displayName = "RollingSegment";

/**
 * Native scrolling inside a modal dialog.
 * Stops `wheel` and `touchmove` propagation at the dial list so Radix's
 * modal scroll lock never blocks spinning the wheel.
 */
function useNativeScroll(ref: React.RefObject<HTMLElement | null>): void {
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const keep = (e: Event) => e.stopPropagation();
    el.addEventListener("wheel", keep, { passive: true });
    el.addEventListener("touchmove", keep, { passive: true });
    return () => {
      el.removeEventListener("wheel", keep);
      el.removeEventListener("touchmove", keep);
    };
  }, [ref]);
}

const TimeDial: React.FC<{
  values: readonly number[];
  selected: string;
  /** Staggered so the two dials arrive one after the other, not as a block. */
  delay: number;
  onPick: (value: string) => void;
  "aria-label": string;
}> = ({ values, selected, delay, onPick, "aria-label": ariaLabel }) => {
  const listRef = React.useRef<HTMLUListElement | null>(null);
  useNativeScroll(listRef);

  React.useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (!list || !active) return;
    const offset = active.getBoundingClientRect().top - list.getBoundingClientRect().top;
    list.scrollTop += offset - list.clientHeight / 2 + active.clientHeight / 2;
  }, []);

  return (
    <ul
      ref={listRef}
      aria-label={ariaLabel}
      // `py-18` = half the dial minus half a row: the first and last values
      // can reach the centre line too, instead of stopping under the fade.
      className="animate-rise relative z-10 h-45 min-w-18 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-contain px-1.5 py-18"
      style={{
        ...DIAL_SCROLLBAR,
        animationDelay: `${delay}ms`,
        maskImage: FADE,
        WebkitMaskImage: FADE,
      }}
    >
      {values.map((v) => {
        const text = pad(v);
        const active = text === selected;
        return (
          <li key={v} className="snap-center">
            <button
              type="button"
              data-active={active}
              aria-pressed={active}
              onClick={() => onPick(text)}
              className={cn(
                "flex h-9 w-full items-center justify-center rounded-lg font-mono text-sm tabular-nums transition-all duration-base ease-standard",
                active
                  ? "scale-105 bg-primary font-semibold text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground active:scale-95",
              )}
            >
              {text}
            </button>
          </li>
        );
      })}
    </ul>
  );
};
