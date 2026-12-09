"use client";

/**
 * Duel — "this one or that one?": two cards and one answer out of four: left,
 * right, tie, skip. Keyboard ← / → / ↑ or ↓ (tie) / Space (skip) while the duel
 * has focus (or anywhere with `global`); a horizontal swipe picks the card it
 * moves towards; a click on a card picks it (its own buttons and links stay
 * theirs). It knows nothing of what is compared and keeps no score: rank in
 * `onChoose`.
 *
 * Props: `onChoose(outcome)`, `left` / `right` (the cards' content, when the
 * parts are not used), `allowTie` / `allowSkip` (default true), `global`
 * (listen to the keys on the window), `disabled` (while an answer is saved),
 * `labels` (`left`, `right`, `tie`, `skip`, `versus`).
 *
 * Parts: Duel, DuelCard (`side`, `asChild`), DuelVersus, DuelControls,
 * `useDuel()`.
 *
 *   <Duel left={<Poster film={a} />} right={<Poster film={b} />} onChoose={(o) => save(a, b, o)} />
 *
 * From Myne's `duel/duel-view.tsx` (the four outcomes, the keys, the swipe
 * threshold, "a click after a drag is the swipe's"); the generic `renderCard`
 * became parts, the window listener became opt-in, ↑ joins ↓ for a tie.
 */
import { Slot } from "radix-ui";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { cn } from "@/registry/core/lib/utils";

export type DuelSide = "left" | "right";
export type DuelOutcome = DuelSide | "tie" | "skip";

const DEFAULT_LABELS = { left: "Left", right: "Right", tie: "Tie", skip: "Skip", versus: "vs" };
export type DuelLabels = typeof DEFAULT_LABELS;

/** Horizontal travel (px) a swipe needs; it must also be twice the vertical one. */
const SWIPE_MIN = 60;
const CHOSEN_MS = 320;

const KEY_OUTCOME: Readonly<Record<string, DuelOutcome>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "tie",
  ArrowDown: "tie",
  " ": "skip",
};

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

/** Space on a focused control presses that control, not "skip". */
function isControl(target: EventTarget | null, root: Element | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const control = target.closest("button, a, [role=button], summary");
  return control !== null && control !== root;
}

interface DuelContextValue {
  choose(outcome: DuelOutcome): void;
  leaning: DuelSide | null;
  chosen: DuelOutcome | null;
  swiped: React.RefObject<boolean>;
  labels: DuelLabels;
  disabled: boolean;
  allowTie: boolean;
  allowSkip: boolean;
}

const DuelContext = React.createContext<DuelContextValue | null>(null);

function useDuel() {
  const context = React.useContext(DuelContext);
  if (!context) throw new Error("Duel parts must be inside <Duel>.");
  return context;
}

export interface DuelProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  onChoose(outcome: DuelOutcome): void;
  left?: React.ReactNode;
  right?: React.ReactNode;
  allowTie?: boolean;
  allowSkip?: boolean;
  global?: boolean;
  disabled?: boolean;
  labels?: Partial<DuelLabels>;
}

function Duel({
  onChoose,
  left,
  right,
  allowTie = true,
  allowSkip = true,
  global = false,
  disabled = false,
  labels: labelsProp,
  className,
  children,
  onKeyDown,
  ...props
}: DuelProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const root = React.useRef<HTMLDivElement>(null);
  const [leaning, setLeaning] = React.useState<DuelSide | null>(null);
  const [chosen, setChosen] = React.useState<DuelOutcome | null>(null);
  const swiped = React.useRef(false);
  const start = React.useRef<{ x: number; y: number } | null>(null);
  const latest = React.useRef({ onChoose, disabled, allowTie, allowSkip });
  latest.current = { onChoose, disabled, allowTie, allowSkip };

  const choose = React.useCallback((outcome: DuelOutcome) => {
    const l = latest.current;
    if (l.disabled || (outcome === "tie" && !l.allowTie) || (outcome === "skip" && !l.allowSkip)) return;
    setChosen(outcome);
    setTimeout(() => setChosen(null), CHOSEN_MS);
    l.onChoose(outcome);
  }, []);

  const onKey = React.useCallback(
    (event: KeyboardEvent | React.KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (isTyping(event.target)) return;
      if (event.key === " " && isControl(event.target, root.current)) return;
      const outcome = KEY_OUTCOME[event.key];
      if (!outcome) return;
      event.preventDefault();
      choose(outcome);
    },
    [choose],
  );

  React.useEffect(() => {
    if (!global || disabled) return;
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [global, disabled, onKey]);

  return (
    <DuelContext.Provider value={{ choose, leaning, chosen, swiped, labels, disabled, allowTie, allowSkip }}>
      <div
        ref={root}
        role="group"
        tabIndex={global ? undefined : 0}
        aria-keyshortcuts={global ? undefined : "ArrowLeft ArrowRight ArrowUp Space"}
        data-slot="duel"
        data-disabled={disabled || undefined}
        className={cn(
          "flex touch-pan-y flex-col gap-4 rounded-(--card-radius) outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background",
          className,
        )}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!global && !disabled) onKey(event);
        }}
        onPointerDown={(event) => {
          swiped.current = false;
          start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          const from = start.current;
          if (!from) return;
          const dx = event.clientX - from.x;
          const dy = event.clientY - from.y;
          setLeaning(
            Math.abs(dx) >= SWIPE_MIN / 2 && Math.abs(dx) >= 2 * Math.abs(dy) ? (dx < 0 ? "left" : "right") : null,
          );
        }}
        onPointerUp={(event) => {
          const from = start.current;
          start.current = null;
          setLeaning(null);
          if (!from || disabled) return;
          const dx = event.clientX - from.x;
          const dy = event.clientY - from.y;
          if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < 2 * Math.abs(dy)) return;
          swiped.current = true;
          choose(dx < 0 ? "left" : "right");
        }}
        onPointerCancel={() => {
          start.current = null;
          setLeaning(null);
        }}
        {...props}
      >
        {children ?? (
          <>
            <div className="flex items-stretch gap-3">
              <DuelCard side="left">{left}</DuelCard>
              <DuelVersus />
              <DuelCard side="right">{right}</DuelCard>
            </div>
            <DuelControls />
          </>
        )}
      </div>
    </DuelContext.Provider>
  );
}

/** One side: a click picks it (not a click on its own controls, nor the end of a drag). */
function DuelCard({
  side,
  asChild = false,
  className,
  onClick,
  ...props
}: React.ComponentProps<"div"> & { side: DuelSide; asChild?: boolean }) {
  const { choose, leaning, chosen, swiped, disabled } = useDuel();
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Comp
      data-slot="duel-card"
      data-side={side}
      data-leaning={leaning === side || undefined}
      data-chosen={chosen === side || undefined}
      className={cn(
        "min-w-0 flex-1 cursor-pointer rounded-(--card-radius) border border-line bg-card p-3 text-card-foreground shadow-(--card-shadow) transition-[border-color,box-shadow,scale] duration-fast",
        "hover:border-ring data-leaning:border-ring data-leaning:ring-[3px] data-leaning:ring-ring/30",
        "data-chosen:scale-[0.98] data-chosen:border-primary data-chosen:ring-[3px] data-chosen:ring-primary/40",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
      onClick={(event: React.MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (swiped.current) {
          swiped.current = false;
          return;
        }
        const control = (event.target as HTMLElement).closest("button, a, input, [role=button]");
        if (control && control !== event.currentTarget) return;
        choose(side);
      }}
      {...props}
    />
  );
}

/** The "vs" between the cards. */
function DuelVersus({ className, children, ...props }: React.ComponentProps<"span">) {
  const { labels } = useDuel();
  return (
    <span
      data-slot="duel-versus"
      aria-hidden
      className={cn("self-center text-xs font-medium text-muted-foreground uppercase", className)}
      {...props}
    >
      {children ?? labels.versus}
    </span>
  );
}

/** The four answers as buttons, with their keys. */
function DuelControls({ className, ...props }: React.ComponentProps<"div">) {
  const { choose, chosen, labels, disabled, allowTie, allowSkip } = useDuel();
  return (
    <div
      data-slot="duel-controls"
      className={cn("flex flex-wrap items-center justify-center gap-2", className)}
      {...props}
    >
      <Button
        variant="outline"
        disabled={disabled}
        aria-keyshortcuts="ArrowLeft"
        data-chosen={chosen === "left" || undefined}
        onClick={() => choose("left")}
      >
        ← {labels.left}
      </Button>
      {allowTie ? (
        <Button
          variant="ghost"
          disabled={disabled}
          aria-keyshortcuts="ArrowUp"
          data-chosen={chosen === "tie" || undefined}
          className="data-chosen:bg-accent"
          onClick={() => choose("tie")}
        >
          ↑ {labels.tie}
        </Button>
      ) : null}
      {allowSkip ? (
        <Button
          variant="ghost"
          disabled={disabled}
          aria-keyshortcuts="Space"
          data-chosen={chosen === "skip" || undefined}
          className="data-chosen:bg-accent"
          onClick={() => choose("skip")}
        >
          {labels.skip}
        </Button>
      ) : null}
      <Button
        variant="outline"
        disabled={disabled}
        aria-keyshortcuts="ArrowRight"
        data-chosen={chosen === "right" || undefined}
        onClick={() => choose("right")}
      >
        {labels.right} →
      </Button>
    </div>
  );
}

export { Duel, DuelCard, DuelControls, DuelVersus, useDuel };
