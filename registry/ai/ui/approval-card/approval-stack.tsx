"use client";

/**
 * Approval stack — several pending decisions: the oldest first, "1 / 3" with previous and next,
 * or all of them as a list. The card on screen is tracked by its key, so an earlier one leaving
 * does not swap it under the pointer; when the one on screen leaves (answered elsewhere, expired),
 * a short notice takes its place. Copied from Maestro (`apps/web/src/features/decisions/decision-stack.tsx`),
 * detached from its RPC and stores.
 *
 *   <ApprovalStack items={pending} getKey={(d) => d.id} renderItem={(d) => <PermissionApproval … />} />
 *
 * Props: `items`, `getKey`, `renderItem`, `layout` ("paged" | "list"), `activeKey` / `defaultActiveKey`
 * / `onActiveKeyChange`, `goneMessage` (shown when the visible item leaves; `null` for none), `goneMs`,
 * `labels`. Alt+[ and Alt+] (or the buttons, or the dots) move between decisions; the card slides
 * in from the side it comes from.
 */
import { motion } from "motion/react";
import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

/** Past this many decisions the dots give way to the count alone. */
const MAX_DOTS = 8;

export interface ApprovalStackLabels {
  region: string;
  previous: string;
  next: string;
  position: (index: number, count: number) => string;
  gone: string;
}

const defaultLabels: ApprovalStackLabels = {
  region: "Pending decisions",
  previous: "Previous decision",
  next: "Next decision",
  position: (index, count) => `${index} / ${count}`,
  gone: "Already answered.",
};

export interface ApprovalStackProps<T> extends Omit<React.ComponentProps<"section">, "children"> {
  /** Pending items, oldest first. */
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  /** One card at a time with a pager, or every card in a column. */
  layout?: "paged" | "list";
  activeKey?: string;
  defaultActiveKey?: string;
  onActiveKeyChange?: (key: string) => void;
  /** Shown for `goneMs` when the visible item leaves; `null` shows nothing. */
  goneMessage?: React.ReactNode;
  goneMs?: number;
  labels?: Partial<ApprovalStackLabels>;
}

function ApprovalStack<T>({
  items,
  getKey,
  renderItem,
  layout = "paged",
  activeKey,
  defaultActiveKey,
  onActiveKeyChange,
  goneMessage,
  goneMs = 2500,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: ApprovalStackProps<T>) {
  const labels = { ...defaultLabels, ...labelsProp };
  const m = useMotionPreset();
  const [direction, setDirection] = useState(1);
  const [innerKey, setInnerKey] = useState(defaultActiveKey);
  const shownKey = activeKey ?? innerKey;
  const [index, setIndex] = useState(0);
  const [gone, setGone] = useState(false);
  const lastShown = useRef<string | undefined>(undefined);

  const keys = items.map(getKey);
  const shownPosition = shownKey === undefined ? -1 : keys.indexOf(shownKey);
  const safeIndex = shownPosition >= 0 ? shownPosition : Math.min(index, Math.max(items.length - 1, 0));
  const current = items[safeIndex];
  const currentKey = current === undefined ? undefined : getKey(current);

  const select = useCallback(
    (key: string | undefined) => {
      if (key === undefined) return;
      if (activeKey === undefined) setInnerKey(key);
      onActiveKeyChange?.(key);
    },
    [activeKey, onActiveKeyChange],
  );

  // The item on screen left the list: say so.
  useEffect(() => {
    const shown = lastShown.current;
    if (shown !== undefined && !keys.includes(shown) && goneMessage !== null) setGone(true);
    lastShown.current = currentKey;
    if (currentKey !== undefined) setIndex(safeIndex);
  }, [keys, currentKey, safeIndex, goneMessage]);

  useEffect(() => {
    if (!gone) return;
    const timer = window.setTimeout(() => setGone(false), goneMs);
    return () => window.clearTimeout(timer);
  }, [gone, goneMs]);

  const go = (position: number) => {
    setDirection(position >= safeIndex ? 1 : -1);
    setIndex(position);
    select(keys[position]);
  };

  const notice = gone ? (
    <div
      role="status"
      data-slot="approval-stack-gone"
      className="flex items-center gap-2 rounded-(--card-radius) border border-line border-dashed px-3.5 py-2.5 text-muted-foreground text-sm motion-safe:animate-in motion-safe:fade-in-0"
    >
      {goneMessage ?? labels.gone}
    </div>
  ) : null;

  if (!current) return notice;

  return (
    <section
      aria-label={labels.region}
      data-slot="approval-stack"
      data-layout={layout}
      className={cn("grid gap-3", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || layout !== "paged" || !event.altKey) return;
        if (event.code === "BracketLeft" && safeIndex > 0) {
          event.preventDefault();
          go(safeIndex - 1);
        } else if (event.code === "BracketRight" && safeIndex < items.length - 1) {
          event.preventDefault();
          go(safeIndex + 1);
        }
      }}
      {...props}
    >
      {notice}
      {layout === "list" ? (
        items.map((item, i) => (
          <div key={getKey(item)} data-slot="approval-stack-item">
            {renderItem(item, i)}
          </div>
        ))
      ) : (
        <>
          {items.length > 1 ? (
            <div
              data-slot="approval-stack-pager"
              className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="pointer-coarse:size-11"
                aria-label={labels.previous}
                aria-keyshortcuts="Alt+["
                disabled={safeIndex === 0}
                onClick={() => go(safeIndex - 1)}
              >
                <ChevronLeftIcon />
              </Button>
              {items.length <= MAX_DOTS ? (
                <span aria-hidden className="flex items-center gap-1">
                  {keys.map((key, i) => (
                    <button
                      key={key}
                      type="button"
                      tabIndex={-1}
                      onClick={() => go(i)}
                      className="grid h-4 place-items-center pointer-coarse:h-11"
                    >
                      <span
                        className={cn(
                          "block h-1.5 rounded-full transition-[width,background-color] duration-base",
                          i === safeIndex ? "w-4 bg-foreground/70" : "w-1.5 bg-line-strong hover:bg-muted-foreground",
                        )}
                      />
                    </button>
                  ))}
                </span>
              ) : null}
              <span data-slot="approval-stack-position" aria-live="polite" className="tabular-nums">
                {labels.position(safeIndex + 1, items.length)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="pointer-coarse:size-11"
                aria-label={labels.next}
                aria-keyshortcuts="Alt+]"
                disabled={safeIndex === items.length - 1}
                onClick={() => go(safeIndex + 1)}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          ) : null}
          <motion.div
            key={currentKey}
            data-slot="approval-stack-item"
            className="min-w-0"
            initial={m.reduced ? false : { opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={m.transition.enter}
          >
            {renderItem(current, safeIndex)}
          </motion.div>
        </>
      )}
    </section>
  );
}

export { ApprovalStack };
