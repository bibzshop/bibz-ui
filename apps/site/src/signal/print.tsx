/**
 * Prints its children into existence cell by cell, like the field: a grid of
 * page-coloured cells covers them and clears row by row, left to right, each
 * time `printKey` changes. Every cell blinks to the accent for a beat before
 * clearing: the print head passing. Reduced motion: no cover at all.
 */
import { animate, stagger, utils } from "animejs";
import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/registry/core/lib/utils";
import { motionAllowed } from "@/registry/fx/lib/dither-kit/theme-watch";

const COLS = 14;
const ROWS = 9;
const CELLS = Array.from({ length: COLS * ROWS }, (_, i) => i);
const STEP = 6;
const HEAD = 80;

export function Print({
  printKey,
  delay = 0,
  className,
  children,
}: {
  printKey: string;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const cover = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cover.current;
    if (!el) return;
    const cells = [...el.children] as HTMLElement[];
    const paper = cells.map((c) => c.firstElementChild as HTMLElement);
    if (!motionAllowed(el)) {
      utils.set(cells, { opacity: 0 });
      return;
    }
    utils.set(cells, { opacity: 1 });
    utils.set(paper, { opacity: 1 });
    const reveal = animate(paper, { opacity: 0, duration: 1, delay: stagger(STEP, { start: delay }) });
    const clear = animate(cells, { opacity: 0, duration: 1, delay: stagger(STEP, { start: delay + HEAD }) });
    return () => {
      reveal.cancel();
      clear.cancel();
      utils.set(cells, { opacity: 0 });
    };
  }, [printKey, delay]);

  return (
    <div className={cn("relative", className)}>
      {children}
      <div
        ref={cover}
        aria-hidden
        className="pointer-events-none absolute -inset-px grid"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
      >
        {CELLS.map((i) => (
          <div key={i} className="bg-primary opacity-0">
            <div className="size-full bg-background" />
          </div>
        ))}
      </div>
    </div>
  );
}
