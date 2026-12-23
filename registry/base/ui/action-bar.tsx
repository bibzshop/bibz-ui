"use client";

/**
 * Action bar — the bar that floats up when rows are selected: how many, what to do with them, and a
 * way out. It shows while `count` is above zero, Escape clears the selection, and a screen reader
 * hears the count change.
 *
 *   <ActionBar count={selected.length} onClear={() => setSelected([])}>
 *     <Button size="sm" variant="ghost"><Archive /> Archive</Button>
 *     <ActionBarSeparator />
 *     <Button size="sm" variant="ghost"><Trash /> Delete</Button>
 *   </ActionBar>
 *
 * Props: `count`, `onClear`, `open` (default: `count > 0`), `position` (`fixed`, the default, at the
 * bottom of the window; `absolute`, at the bottom of the nearest positioned parent; `static`),
 * `closeOnEscape`, `labels` (`selected(count)`, `clear`, `toolbar`), `effect`.
 * Parts: ActionBar, ActionBarSeparator. Left and right arrows move between the actions.
 */
import * as React from "react";
import { usePresence } from "@/registry/base/hooks/use-presence";
import { floatingSurface } from "@/registry/base/lib/overlay";
import { Button } from "@/registry/base/ui/button";
import { XIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface ActionBarLabels {
  selected: (count: number) => string;
  clear: string;
  toolbar: string;
}

export const ACTION_BAR_LABELS: ActionBarLabels = {
  selected: (count) => `${count} selected`,
  clear: "Clear selection",
  toolbar: "Selection actions",
};

export interface ActionBarProps extends React.ComponentProps<"div"> {
  /** How many things are selected. */
  count: number;
  /** Empties the selection: the cross and Escape call it. Without it there is no cross. */
  onClear?: () => void;
  /** Whether the bar shows. Default: `count > 0`. */
  open?: boolean;
  /** Where it floats: the window (default), the nearest positioned parent, or in the flow. */
  position?: "fixed" | "absolute" | "static";
  /** Escape clears the selection, unless something above (a menu, a dialog) uses the key. Default `true`. */
  closeOnEscape?: boolean;
  labels?: Partial<ActionBarLabels>;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function ActionBar({
  count,
  onClear,
  open: openProp,
  position = "fixed",
  closeOnEscape = true,
  labels,
  effect,
  className,
  children,
  onKeyDown,
  onFocus,
  ...props
}: ActionBarProps) {
  const l = { ...ACTION_BAR_LABELS, ...labels };
  const open = openProp ?? count > 0;
  const ref = React.useRef<HTMLDivElement>(null);
  const cameFrom = React.useRef<HTMLElement | null>(null);
  const present = usePresence(open, ref);

  // While it leaves, the bar keeps saying the last count rather than "0 selected".
  const [shown, setShown] = React.useState(count);
  if (open && shown !== count) setShown(count);

  const clear = React.useEffectEvent(() => onClear?.());
  const listens = open && closeOnEscape && onClear !== undefined;
  React.useEffect(() => {
    if (!listens) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) clear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listens]);

  // Focus must not vanish with the bar: it goes back to where it came from.
  React.useEffect(() => {
    if (open || !ref.current?.contains(document.activeElement)) return;
    if (cameFrom.current?.isConnected) cameFrom.current.focus({ preventScroll: true });
  }, [open]);

  const moveFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    const stops = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], [tabindex='0']"),
    );
    const at = stops.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    event.preventDefault();
    stops[(at + step + stops.length) % stops.length]?.focus();
  };

  return (
    <>
      <span role="status" className="sr-only">
        {open ? l.selected(count) : ""}
      </span>
      {present ? (
        <div
          ref={ref}
          role="toolbar"
          aria-label={l.toolbar}
          data-slot="action-bar"
          data-state={open ? "open" : "closed"}
          data-position={position}
          inert={!open}
          onKeyDown={moveFocus}
          onFocus={(event) => {
            onFocus?.(event);
            const from = event.relatedTarget as HTMLElement | null;
            if (from && !event.currentTarget.contains(from)) cameFrom.current = from;
          }}
          {...effectProps(effect)}
          className={cn(
            floatingSurface,
            "z-40 flex w-fit items-center gap-1 p-1.5 text-sm",
            position !== "static" && "inset-x-0 bottom-4 mx-auto mb-[env(safe-area-inset-bottom)]",
            position === "fixed" && "fixed",
            position === "absolute" && "absolute max-w-[calc(100%-1rem)]",
            "duration-base ease-emphasized data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-2 data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 motion-reduced:animate-none!",
            effectClass(effect),
            className,
          )}
          {...props}
        >
          {onClear ? (
            <Button
              data-slot="action-bar-clear"
              variant="ghost"
              size="icon-sm"
              aria-label={l.clear}
              onClick={onClear}
              className="shrink-0 text-muted-foreground"
            >
              <XIcon />
            </Button>
          ) : null}
          <span
            data-slot="action-bar-count"
            className={cn("shrink-0 pr-2 font-medium whitespace-nowrap tabular-nums", !onClear && "pl-2")}
          >
            {l.selected(open ? count : shown)}
          </span>
          {children ? (
            <>
              <ActionBarSeparator />
              <div
                data-slot="action-bar-actions"
                className="-my-1 flex min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none]"
              >
                {children}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function ActionBarSeparator({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="action-bar-separator"
      className={cn("mx-1 h-5 w-px shrink-0 bg-border", className)}
      {...props}
    />
  );
}

export { ActionBar, ActionBarSeparator };
