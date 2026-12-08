"use client";

/**
 * `<TimeField>` — an `HH:MM` you can type, over two dials you can spin.
 *
 * Props: `value` (`HH:MM` or `""`), `onChange`, `disabled`, `label`,
 * `disabledHint`, `hoursLabel` / `minutesLabel` (the dials' names).
 */
import React from "react";

import { cn } from "@/registry/core/lib/utils";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";

/** Five-minute steps on the dial. Anything finer is typed. */
const MINUTE_STEP = 5;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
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
const FADE = "linear-gradient(to bottom, transparent 0, #000 2rem, #000 calc(100% - 2rem), transparent 100%)"; // a mask reads only alpha — #000 is opacity, not colour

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
 * half-way and a half-written value never reaches the task.
 *
 * Two shapes are accepted because both are things people type: four bare digits
 * (`0930`), which get their separator inserted, and an explicit one (`9:30`,
 * `9h30`) where the hour may be a single digit. Requiring two minute digits is
 * what keeps `9:3` uncommitted — it is a keystroke away from `9:30`, not a time
 * of its own.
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
  /** `HH:MM`, or `""` for "some time that day". */
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** No day chosen yet — an hour on its own is not a deadline. */
  readonly disabled?: boolean;
  readonly label?: string;
  /** Tooltip while disabled, e.g. "Pick a date first". */
  readonly disabledHint?: string;
  /** Accessible names of the two dials. */
  readonly hoursLabel?: string;
  readonly minutesLabel?: string;
  /** Extra classes for the input — the default is the compact `h-7` size. */
  readonly className?: string;
}

/**
 * The hour: a field you can type into, over two dials you can spin.
 *
 * Typing is the fast path and the only one that reaches an odd minute — the
 * dials step by five. The field is the popover's anchor rather than its
 * trigger, so a click puts the caret where it was clicked instead of toggling
 * the panel shut, and the panel is opened without stealing focus.
 */
export const TimeField: React.FC<TimeFieldProps> = ({
  value,
  onChange,
  disabled = false,
  label = "Time",
  disabledHint,
  hoursLabel = "Hours",
  minutesLabel = "Minutes",
  className,
}) => {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const anchorRef = React.useRef<HTMLDivElement | null>(null);

  // The dials and the parent form both write `value`; the field follows.
  React.useEffect(() => setDraft(value), [value]);

  const [hh, mm] = value.split(":");
  const hour = hh ?? "";
  const minute = mm ?? "";

  const type = (raw: string) => {
    const { draft: next, committed } = normaliseTimeInput(raw);
    setDraft(next);
    if (next === "") onChange("");
    else if (committed) onChange(committed);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={anchorRef} className="inline-flex">
          <Input
            value={draft}
            disabled={disabled}
            onChange={(e) => type(e.target.value)}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            // A half-typed value is not a time; the field goes back to what was
            // actually committed rather than leaving "09:3" sitting there.
            onBlur={() => setDraft(value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                // This field lives inside forms — Enter must close the dial,
                // not submit a half-filled form.
                e.preventDefault();
                setOpen(false);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            inputMode="numeric"
            maxLength={5}
            placeholder="--:--"
            aria-label={label}
            title={disabled ? (disabledHint ?? label) : label}
            className={cn(
              "h-7 w-18 px-2 text-center text-xs tabular-nums",
              value ? "border-primary/40" : undefined,
              className,
            )}
          />
        </div>
      </PopoverAnchor>

      <PopoverContent
        align="start"
        className="w-auto overflow-hidden p-0"
        // The caret stays in the field: the panel is a second way to set the
        // same value, not a takeover.
        onOpenAutoFocus={(e) => e.preventDefault()}
        // Clicking the field is not "outside" — without this the panel closes
        // on the very click that is meant to keep editing it.
        onInteractOutside={(e) => {
          if (e.target instanceof Node && anchorRef.current?.contains(e.target)) {
            e.preventDefault();
          }
        }}
      >
        <div className="flex items-stretch">
          <TimeDial
            aria-label={hoursLabel}
            values={HOURS}
            selected={hour}
            delay={0}
            onPick={(v) => onChange(`${v}:${minute || "00"}`)}
          />
          <TimeDial
            aria-label={minutesLabel}
            values={MINUTES}
            selected={minute}
            delay={70}
            onPick={(v) => onChange(`${hour || DEFAULT_HOUR}:${v}`)}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};

/**
 * Native scrolling inside a modal dialog.
 *
 * Radix's modal `Dialog` locks scroll with `react-remove-scroll`: a `document`
 * listener (bubble phase, non-passive) that `preventDefault()`s every wheel
 * and touchmove whose target sits outside the dialog content. This panel is
 * portaled to `<body>`, so inside a dialog the dial could not be spun at all.
 *
 * Stopping those two events at the list keeps them from ever reaching that
 * listener, and the browser scrolls natively — momentum, trackpad precision,
 * scroll-snap included. The previous fix re-drove `scrollTop` by hand from
 * the cancelled events, which fought `snap-mandatory`: small trackpad deltas
 * were snapped straight back (the list barely moved), wheel notches jumped
 * several rows, and touch drags lurched. `overscroll-contain` still stops the
 * dial's scroll from chaining to the page behind.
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

/**
 * One dial.
 *
 * Snap points rather than free scroll, so a flick always settles on a value
 * instead of between two. The selection is still committed by a tap — the row
 * under the finger is not the answer until it is chosen, and a scroll-position
 * commit would silently rewrite the time every time the list was nudged.
 */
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
    // Mount only — the popover remounts this on every open, and re-running on
    // each pick would yank the list out from under the finger.
    //
    // `scrollTop` rather than `scrollIntoView`: the latter walks every scrolling
    // ancestor, and this panel is portaled over a page that must not move.
    // Measured from the two boxes rather than `offsetTop`, which is relative
    // to whatever the nearest positioned ancestor happens to be.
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
      className="animate-rise h-45 w-16 snap-y snap-mandatory overflow-y-auto overscroll-contain px-1 py-18"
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
                "flex h-9 w-full items-center justify-center rounded-lg text-sm tabular-nums transition-all duration-base ease-standard",
                active
                  ? "scale-105 bg-primary font-semibold text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95",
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
