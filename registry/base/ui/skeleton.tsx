/**
 * Skeleton — a placeholder while content loads.
 * Alone, it is a block you size with classes. Around content (`loading`), it takes that content's
 * exact box and corners, then gives it back: nothing moves when the data arrives.
 * Props: `loading` (true), `effect`.
 * Parts: Skeleton, SkeletonText (`lines`, `lastWidth`: bars on the line height of the text they stand for).
 */
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** On a drawn page the blank is drawn too, in the page's marks. */
const block =
  "relative isolate overflow-hidden rounded-[min(var(--button-radius),--spacing(2))] bg-foreground/8 [[data-render]:not([data-render=plain])_&]:bg-foreground/22 [[data-render]:not([data-render=plain])_&]:[mask:var(--render-fill)] after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-foreground/8 after:to-transparent motion-reduced:after:animate-none";

function Skeleton({
  className,
  effect,
  loading = true,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** With children: false shows them, true covers them with a placeholder of the same size. */
  loading?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  if (!loading) return children;
  const wraps = children !== undefined && children !== null;
  return (
    <div
      data-slot="skeleton"
      {...effectProps(effect)}
      className={cn(block, wraps && "w-fit max-w-full select-none", effectClass(effect), className)}
      {...props}
    >
      {wraps ? (
        <div aria-hidden inert className="invisible">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** Lines of text to come: each bar sits on one line of the current font size and line height. */
function SkeletonText({
  className,
  lines = 3,
  lastWidth = "60%",
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  lines?: number;
  /** Width of the last line, when there are several. */
  lastWidth?: string;
}) {
  return (
    <div data-slot="skeleton-text" aria-hidden className={cn("w-full", className)} {...props}>
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} className="flex h-lh items-center">
          <div
            className={cn(block, "h-[0.7em] w-full rounded-sm")}
            style={lines > 1 && index === lines - 1 ? { width: lastWidth } : undefined}
          />
        </div>
      ))}
    </div>
  );
}

export { Skeleton, SkeletonText };
