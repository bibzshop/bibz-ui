"use client";
/**
 * SelectionMark — the piece that shows which one of a set is chosen, and travels
 * when the choice changes. One implementation for every set (tabs, segmented
 * control, toggle group, dock, navigation), so a style's nerves are felt the
 * same everywhere.
 *
 * Put it first inside a `relative` container, tell it how to find the chosen
 * child (`active`, a selector), and give it a look; it sets its own box. The
 * edge in front and the edge behind have their own time and curve
 * (`--nerve-lead`, `--nerve-trail`), which is what makes a mark stretch, snap
 * or flow. It never renders: it watches the container and writes styles.
 *
 * The container gets `data-indicator` once the mark is placed, so the items can
 * drop the static look they wear before hydration.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";

export interface SelectionMarkProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** CSS selector of the chosen item, inside the container. */
  active: string;
  /** Attributes whose change may mean another choice. */
  watch?: readonly string[];
  /** Keep the chosen item in view when the container scrolls sideways. Default true. */
  follow?: boolean;
}

const LAYOUT = ["left", "right", "top", "bottom"] as const;

function SelectionMark({ active, watch, follow = true, className, ...props }: SelectionMarkProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const attributes = watch?.join() ?? "data-state,aria-selected,aria-pressed,aria-current,data-active,data-pressed";

  React.useLayoutEffect(() => {
    const mark = ref.current;
    const box = mark?.parentElement;
    if (!mark || !box) return;
    let last: { x: number; y: number; w: number; h: number } | undefined;
    let turn = false;

    const place = (moving: boolean) => {
      const item = box.querySelector<HTMLElement>(active);
      if (!item || item.offsetWidth === 0) {
        mark.style.opacity = "0";
        delete box.dataset.indicator;
        last = undefined;
        return;
      }
      // Offsets are relative to the container only when nothing positioned sits between the two.
      let x = item.offsetLeft;
      let y = item.offsetTop;
      for (
        let p = item.offsetParent as HTMLElement | null;
        p && p !== box && box.contains(p);
        p = p.offsetParent as HTMLElement | null
      ) {
        x += p.offsetLeft;
        y += p.offsetTop;
      }
      const w = item.offsetWidth;
      const h = item.offsetHeight;
      if (last && last.x === x && last.y === y && last.w === w && last.h === h) return;
      // The box that `left`/`right` refer to: the padding box, scrolled content included.
      const right = box.clientWidth - x - w;
      const bottom = box.clientHeight - y - h;
      const glide = moving && last !== undefined;
      if (glide && last) {
        const lead = "var(--nerve-lead)";
        const trail = "var(--nerve-trail)";
        const order = [x < last.x, x > last.x, y < last.y, y > last.y];
        mark.style.transitionProperty = LAYOUT.join();
        mark.style.transitionDuration = order.map((first) => (first ? lead : trail)).join();
        mark.style.transitionTimingFunction = order
          .map((first) => (first ? "var(--nerve-ease-lead)" : "var(--nerve-ease-trail)"))
          .join();
        // It thins across its path: a horizontal move squeezes its height.
        const across = Math.abs(x - last.x) >= Math.abs(y - last.y);
        mark.style.setProperty("--nerve-sx", across ? "1" : "var(--nerve-squash)");
        mark.style.setProperty("--nerve-sy", across ? "var(--nerve-squash)" : "1");
        turn = !turn;
        mark.style.animationName = turn ? "nerve-travel-a" : "nerve-travel-b";
      } else {
        mark.style.transitionProperty = "none";
        mark.style.animationName = "none";
      }
      mark.style.left = `${x}px`;
      mark.style.right = `${right}px`;
      mark.style.top = `${y}px`;
      mark.style.bottom = `${bottom}px`;
      mark.style.opacity = "1";
      box.dataset.indicator = "";
      if (follow && box.scrollWidth > box.clientWidth + 1)
        box.scrollTo({
          left: x - (box.clientWidth - w) / 2,
          behavior: glide && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant",
        });
      last = { x, y, w, h };
    };

    place(false);
    if (typeof ResizeObserver === "undefined") return;
    const resize = new ResizeObserver(() => place(false));
    const watchItems = () => {
      resize.disconnect();
      resize.observe(box);
      for (const child of box.children) if (child !== mark) resize.observe(child);
    };
    watchItems();
    const change = new MutationObserver((records) => {
      if (records.some((r) => r.type === "childList")) watchItems();
      place(true);
    });
    change.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: attributes.split(",") });
    return () => {
      resize.disconnect();
      change.disconnect();
    };
  }, [active, attributes, follow]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute z-0 opacity-0 [animation-duration:var(--nerve-squash-time)] motion-reduced:animate-none! motion-reduced:transition-none!",
        className,
      )}
      {...props}
    />
  );
}

export { SelectionMark };
