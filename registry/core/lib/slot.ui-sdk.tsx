"use client";

/**
 * Slot — what `asChild` renders: the part's props, handlers, class names and ref
 * merged into its one child element. `Slottable` marks which child is that element
 * when the part renders siblings around it (an announcer, a glow layer).
 *
 * UI SDK twin of `slot.tsx`, on `renderElement`.
 */
import { renderElement } from "@ui-sdk/react/primitive";
import * as React from "react";

type SlotProps = React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };

export function Slottable({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** The element to render into: the only child, or the one inside `Slottable` with its siblings as children. */
function slotElement(children: React.ReactNode): React.ReactElement | undefined {
  const kids = React.Children.toArray(children);
  const slottable = kids.find(
    (k): k is React.ReactElement<{ children?: React.ReactNode }> => React.isValidElement(k) && k.type === Slottable,
  );
  if (!slottable) return React.isValidElement(children) ? children : undefined;
  const inner = slottable.props.children;
  if (!React.isValidElement<{ children?: React.ReactNode }>(inner)) return undefined;
  return React.cloneElement(
    inner,
    undefined,
    kids.map((k) => (k === slottable ? inner.props.children : k)),
  );
}

export function Slot({ children, ref, ...props }: SlotProps) {
  const render = slotElement(children);
  return render ? renderElement("span", { ...props, ref }, render) : null;
}
