"use client";

/**
 * TimeField — a time of day typed or stepped segment by segment (digits, arrows, the wheel
 * once focused, a pasted "9h30"), with the hours and minutes to pick in a popover. On a touch
 * screen a segment opens the numeric keyboard, and the clock opens the list.
 *
 * Props: `value` (`HH:MM` or `""`), `onChange`, `format` (`"24h"` | `"12h"`), `picker`
 * (default true; false leaves only the typed field), `presets` (`string[]`), `showNow`
 * (default true), `size` (`sm` | `default` | `lg`), `label`, `hoursLabel` / `minutesLabel` /
 * `periodLabel`, `disabled`, `disabledHint`, `aria-invalid`, `aria-describedby`, `effect`.
 *
 * Keys: Up/Down step (Shift: five minutes), Left/Right change segment, A/P set the half of the
 * day, Backspace clears, Alt+Down or Enter opens the list, Escape closes it.
 */
import * as React from "react";

import { type FieldStateProps, fieldFrame, fieldHeight } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { Clock } from "@/registry/core/lib/icons";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

/** Five-minute steps in the list. Anything finer is typed or stepped with arrows. */
const MINUTE_STEP = 5;
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, i) => i * MINUTE_STEP);

const pad = (n: number) => String(n).padStart(2, "0");

/** The hour a minute-first pick lands on when no hour was chosen yet. */
const DEFAULT_HOUR = 9;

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

export interface TimeFieldProps extends FieldStateProps {
  /** `HH:MM` (24-hour canonical format), or `""` for no time. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  readonly label?: string;
  /** Tooltip while disabled, e.g. "Pick a date first". */
  readonly disabledHint?: string;
  /** Accessible names of the segments and of the lists. */
  readonly hoursLabel?: string;
  readonly minutesLabel?: string;
  readonly periodLabel?: string;
  /** Clock display format. Value remains canonical 24-hour `HH:MM`. */
  readonly format?: "24h" | "12h";
  /** Opens the hours and minutes in a popover. Defaults to `true`. */
  readonly picker?: boolean;
  /** Quick times in `HH:MM` format shown beside the lists. */
  readonly presets?: readonly string[];
  /** Show a "Now" quick button inside the popover. Defaults to `true`. */
  readonly showNow?: boolean;
  readonly nowLabel?: string;
  /** Material surface modifier applied to the field and its popover. */
  readonly effect?: ComponentEffect;
  readonly id?: string;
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

const minutesOf = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h === undefined || m === undefined || !Number.isFinite(h) || !Number.isFinite(m) ? null : { h, m };
};

export function TimeField({
  value,
  onChange,
  disabled = false,
  label = "Time",
  disabledHint,
  hoursLabel = "Hours",
  minutesLabel = "Minutes",
  periodLabel = "AM or PM",
  format = "24h",
  picker = true,
  presets,
  showNow = true,
  nowLabel = "Now",
  size = "default",
  effect,
  id,
  className,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: TimeFieldProps) {
  const [open, setOpenState] = React.useState(false);
  const anchor = React.useRef<HTMLDivElement | null>(null);
  const segments = React.useRef<(HTMLInputElement | null)[]>([]);
  const touch = React.useRef(false);
  /** The first digit of a two-digit entry in progress. */
  const typed = React.useRef("");

  const time = minutesOf(value);
  const twelve = format === "12h";
  const { hour12, period } = to12Hour(time?.h ?? 0);
  const setOpen = (next: boolean) => setOpenState(next && picker && !disabled);
  const focusSegment = (index: number) => segments.current[index]?.focus();

  const commit = (hours: number, minutes: number) =>
    onChange(`${pad(((hours % 24) + 24) % 24)}:${pad(((minutes % 60) + 60) % 60)}`);
  const setHour = (hour: number) => commit(twelve ? to24Hour(hour, period) : hour, time?.m ?? 0);
  const setMinute = (minute: number) => commit(time?.h ?? DEFAULT_HOUR, minute);
  const setPeriod = (next: Period) =>
    commit(time ? to24Hour(hour12, next) : next === "PM" ? 12 : DEFAULT_HOUR, time?.m ?? 0);

  const step = (index: number, delta: number) => {
    if (disabled) return;
    typed.current = "";
    if (index === 0) {
      if (!time) commit(DEFAULT_HOUR, 0);
      else if (twelve) commit(to24Hour(((hour12 - 1 + delta + 12) % 12) + 1, period), time.m);
      else commit(time.h + delta, time.m);
    } else if (index === 1) {
      if (time) commit(time.h, time.m + delta);
      else commit(DEFAULT_HOUR, 0);
    } else setPeriod(period === "AM" ? "PM" : "AM");
  };

  const typeDigit = (index: number, digit: string) => {
    const [low, high] = index === 0 ? (twelve ? [1, 12] : [0, 23]) : [0, 59];
    const both = Number(typed.current + digit);
    const complete = typed.current !== "" && both <= high;
    const entry = complete ? both : Number(digit);
    // "7" can only be 07; "1" may still become 12.
    typed.current = complete || Number(digit) * 10 > high ? "" : digit;
    if (entry >= low) (index === 0 ? setHour : setMinute)(entry);
    if (typed.current === "" && index === 0) focusSegment(1);
  };

  const onKeyDown = (index: number) => (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || event.metaKey || event.ctrlKey) return;
    const { key } = event;
    if (key === "ArrowDown" && event.altKey) setOpen(true);
    else if (key === "ArrowUp" || key === "ArrowDown")
      step(index, (key === "ArrowUp" ? 1 : -1) * (index === 1 && event.shiftKey ? MINUTE_STEP : 1));
    else if (key === "ArrowRight" || key === ":") focusSegment(index + 1);
    else if (key === "ArrowLeft") focusSegment(index - 1);
    else if (key === "Backspace" || key === "Delete") {
      typed.current = "";
      onChange("");
    } else if (key === "Enter" || key === " ") setOpen(!open);
    else if (key === "Escape" && open) setOpen(false);
    else if (twelve && /^[aApP]$/.test(key)) setPeriod(key.toLowerCase() === "a" ? "AM" : "PM");
    else if (index < 2 && /^\d$/.test(key)) typeDigit(index, key);
    else return;
    event.preventDefault();
  };

  // Soft keyboards that report no key (Android) are read from what they typed.
  const onInput = (index: number) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const { data, inputType } = event.nativeEvent as InputEvent;
    if (inputType?.startsWith("delete")) {
      typed.current = "";
      onChange("");
      return;
    }
    const char = (data ?? event.target.value).at(-1) ?? "";
    if (index < 2 && /\d/.test(char)) typeDigit(index, char);
    else if (index === 2 && /[ap]/i.test(char)) setPeriod(char.toLowerCase() === "a" ? "AM" : "PM");
  };

  // The wheel steps the segment that has the focus; anywhere else it scrolls the page.
  const latestStep = React.useRef(step);
  latestStep.current = step;
  React.useEffect(() => {
    const node = anchor.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      const index = segments.current.indexOf(document.activeElement as HTMLInputElement);
      if (index < 0 || event.deltaY === 0) return;
      event.preventDefault();
      latestStep.current(index, event.deltaY < 0 ? 1 : -1);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  const segment = (index: number, name: string, text: string) => ({
    type: "text",
    autoComplete: "off",
    // AM and PM need no keyboard: a tap switches them.
    inputMode: index === 2 ? ("none" as const) : ("numeric" as const),
    value: time ? text : "",
    placeholder: "--",
    disabled,
    onChange: onInput(index),
    ref: (node: HTMLInputElement | null) => {
      segments.current[index] = node;
    },
    "aria-label": name,
    "aria-invalid": invalid,
    "aria-describedby": describedBy,
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
      typed.current = "";
      // After the text, where a soft keyboard's delete key has something to delete.
      event.currentTarget.setSelectionRange(2, 2);
    },
    onKeyDown: onKeyDown(index),
    className: cn(
      "box-content rounded-sm bg-transparent px-0.5 pointer-coarse:px-1.5 pointer-coarse:py-0.5 text-center caret-transparent outline-none placeholder:text-muted-foreground focus:bg-selected focus:text-selected-foreground focus:placeholder:text-selected-foreground disabled:cursor-not-allowed",
      index === 2 ? "w-[1.75em]" : "w-[2ch]",
    ),
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          ref={anchor}
          id={id}
          role="group"
          aria-label={label}
          data-slot="time-field"
          data-field=""
          data-size={size}
          data-state={open ? "open" : "closed"}
          data-format={format}
          data-disabled={disabled ? "true" : undefined}
          title={disabled ? disabledHint : undefined}
          onPaste={(event) => {
            event.preventDefault();
            const { committed } = normaliseTimeInput(event.clipboardData.getData("text"));
            if (!disabled && committed) onChange(committed);
          }}
          onPointerDown={(event) => {
            touch.current = event.pointerType === "touch";
          }}
          onClick={(event) => {
            if (disabled) return;
            const index = segments.current.indexOf(event.target as HTMLInputElement);
            segments.current[index]?.setSelectionRange(2, 2);
            // A finger gets the keyboard or the list, never one over the other.
            if (touch.current && picker) {
              if (index < 0) setOpen(!open);
              else if (index === 2) setOpen(true);
              return;
            }
            if (index < 0) focusSegment(0);
            else if (index === 2 && touch.current) step(2, 1);
            setOpen(true);
          }}
          {...effectProps(effect)}
          className={cn(
            fieldFrame,
            fieldHeight[size],
            "inline-flex w-fit cursor-text items-center gap-2 px-3 has-[[role=spinbutton]:focus]:border-ring has-[[role=spinbutton]:focus]:ring-[3px] has-[[role=spinbutton]:focus]:ring-ring/50",
            effectClass(effect),
            className,
          )}
        >
          <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="-mx-0.5 inline-flex items-center tabular-nums">
            <input
              role="spinbutton"
              data-slot="time-field-hours"
              {...segment(0, hoursLabel, pad(twelve ? hour12 : (time?.h ?? 0)))}
              aria-valuenow={time ? (twelve ? hour12 : time.h) : undefined}
              aria-valuemin={twelve ? 1 : 0}
              aria-valuemax={twelve ? 12 : 23}
              aria-valuetext={time ? undefined : "Empty"}
            />
            <span aria-hidden className="text-muted-foreground select-none">
              :
            </span>
            <input
              role="spinbutton"
              data-slot="time-field-minutes"
              {...segment(1, minutesLabel, pad(time?.m ?? 0))}
              aria-valuenow={time?.m}
              aria-valuemin={0}
              aria-valuemax={59}
              aria-valuetext={time ? undefined : "Empty"}
            />
            {twelve ? (
              <input
                role="spinbutton"
                data-slot="time-field-period"
                {...segment(2, periodLabel, period)}
                aria-valuenow={time ? (period === "PM" ? 1 : 0) : undefined}
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuetext={time ? period : "Empty"}
              />
            ) : null}
          </span>
        </div>
      </PopoverAnchor>

      <PopoverContent
        align="start"
        aria-label={label}
        {...effectProps(effect)}
        className={cn("flex w-auto overflow-hidden p-0", effectClass(effect))}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault();
        }}
      >
        {presets?.length || showNow ? (
          <div
            data-slot="time-field-presets"
            className="flex max-h-60 flex-col gap-0.5 overflow-y-auto border-e border-line p-1.5"
          >
            {presets?.map((preset) => (
              <Button
                key={preset}
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={preset === value}
                onClick={() => {
                  onChange(preset);
                  setOpen(false);
                }}
                className={cn(
                  "shrink-0 justify-start text-muted-foreground [font-weight:400] hover:text-foreground tabular-nums",
                  preset === value && "bg-selected text-selected-foreground",
                )}
              >
                {formatPresetLabel(preset, format)}
              </Button>
            ))}
            {showNow ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-slot="time-field-now"
                onClick={() => {
                  const now = new Date();
                  commit(now.getHours(), now.getMinutes());
                  setOpen(false);
                }}
                className="shrink-0 justify-start text-muted-foreground [font-weight:400] hover:text-foreground"
              >
                {nowLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
        <TimeColumn
          label={hoursLabel}
          values={(twelve ? HOURS_12 : HOURS_24).map(pad)}
          selected={time ? pad(twelve ? hour12 : time.h) : undefined}
          onPick={(picked) => setHour(Number(picked))}
        />
        <TimeColumn
          label={minutesLabel}
          values={MINUTES.map(pad)}
          selected={time ? pad(time.m) : undefined}
          onPick={(picked) => setMinute(Number(picked))}
        />
        {twelve ? (
          <TimeColumn
            label={periodLabel}
            values={["AM", "PM"]}
            selected={time ? period : undefined}
            onPick={(picked) => setPeriod(picked as Period)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/**
 * One scrolling column of values. It opens on the chosen value and follows it when the field is
 * stepped. The arrows move inside it, so it is a single tab stop.
 */
export function TimeColumn({
  label,
  values,
  selected,
  isDisabled,
  onPick,
  className,
}: {
  label: string;
  values: readonly string[];
  selected?: string;
  isDisabled?(value: string): boolean;
  onPick(value: string): void;
  className?: string;
}) {
  const list = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const node = list.current;
    if (!node) return;
    // A modal's scroll lock listens above: the list keeps its own wheel and touch.
    const keep = (event: Event) => event.stopPropagation();
    node.addEventListener("wheel", keep, { passive: true });
    node.addEventListener("touchmove", keep, { passive: true });
    return () => {
      node.removeEventListener("wheel", keep);
      node.removeEventListener("touchmove", keep);
    };
  }, []);

  React.useLayoutEffect(() => {
    const node = list.current;
    const active = selected === undefined ? null : node?.querySelector<HTMLElement>('[data-active="true"]');
    if (!node || !active || node.contains(document.activeElement)) return;
    node.scrollTop = active.offsetTop - node.clientHeight / 2 + active.clientHeight / 2;
  }, [selected]);

  const tabStop = selected !== undefined && values.includes(selected) ? selected : values[0];
  return (
    <div
      ref={list}
      role="listbox"
      aria-label={label}
      data-slot="time-column"
      onKeyDown={(event) => {
        const move = { ArrowDown: 1, ArrowUp: -1, Home: -values.length, End: values.length }[event.key];
        if (move === undefined) return;
        event.preventDefault();
        const options = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
        const from = options.indexOf(document.activeElement as HTMLButtonElement);
        options[Math.max(0, Math.min(options.length - 1, from + move))]?.focus();
      }}
      className={cn(
        "relative flex h-60 min-w-14 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:none] not-last:border-e not-last:border-line",
        className,
      )}
    >
      {values.map((value) => (
        <button
          key={value}
          type="button"
          role="option"
          aria-selected={value === selected}
          data-active={value === selected}
          tabIndex={value === tabStop ? 0 : -1}
          disabled={isDisabled?.(value)}
          onClick={() => onPick(value)}
          className="flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2 text-sm tabular-nums transition-colors duration-fast outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 data-[active=true]:bg-primary data-[active=true]:bg-[image:var(--button-sheen)] data-[active=true]:font-medium data-[active=true]:text-primary-foreground pointer-coarse:h-10"
        >
          {value}
        </button>
      ))}
    </div>
  );
}
