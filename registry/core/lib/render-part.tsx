"use client";

/**
 * renderPart — the `render` function the Base UI and UI SDK twins give a part
 * (docs/primitives.md): the part renders as `tag`, or with `asChild` as its child
 * through `Slot`, and gets Radix's attributes (`data-state`…) computed from the
 * part's state, so selectors written for Radix match on every library.
 *
 *   <Popover.Popup render={renderPart("div", props, (s) => ({ "data-state": s.open ? "open" : "closed" }))} />
 *
 * Radix files never need it: Radix sets those attributes itself.
 */
import * as React from "react";

import { Slot } from "@/registry/core/lib/slot";

type Attrs = Record<string, string | undefined>;

export function renderPart<State>(
  tag: keyof React.JSX.IntrinsicElements,
  { asChild, children }: { asChild?: boolean; children?: React.ReactNode } = {},
  attrs?: (state: State) => Attrs,
) {
  return (props: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> }, state: State) => {
    const extra = attrs?.(state);
    if (asChild)
      return (
        <Slot {...props} {...extra}>
          {children}
        </Slot>
      );
    return React.createElement(tag, { ...props, ...extra });
  };
}

/** Radix's open state: `data-state="open" | "closed"`. */
export const openState = (state: { open?: boolean }): Attrs => ({ "data-state": state.open ? "open" : "closed" });
