"use client";

/**
 * DitherEmptyState — an empty state: a ball of dots in the accent, a title, an
 * optional description and actions.
 *
 *   <DitherEmptyState title="No sessions yet" description="…"><Button>New</Button></DitherEmptyState>
 *
 * Main props: `title`, `description`, `children` (actions), `dither` (false =
 * a solid disc). A static canvas, repainted on theme changes.
 */
import { type ReactNode, useRef } from "react";

import { paintEmptyPattern } from "@/registry/fx/lib/dither-kit/static";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { usePaint } from "@/registry/fx/lib/dither-kit/use-paint";

export interface DitherEmptyStateProps {
  title: string;
  description?: string;
  /** Actions, under the text. */
  children?: ReactNode;
  /** Dots (default) or a solid disc. */
  dither?: boolean;
  className?: string;
}

/** Empty state: a motif, a title, an optional description, actions. */
export function DitherEmptyState(props: DitherEmptyStateProps): ReactNode {
  const dither = { enabled: props.dither ?? true };
  const ref = useRef<HTMLCanvasElement>(null);
  usePaint(ref, (el, colors) => paintEmptyPattern(el, dither.enabled, colors), [dither.enabled]);
  const side = T.emptyState.size * T.emptyState.scale;
  return (
    <div
      data-slot="dither-empty-state"
      className={["flex flex-col items-center px-6 py-8 text-center", props.className].filter(Boolean).join(" ")}
    >
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas ref={ref} aria-hidden="true" className="block shrink-0" style={{ width: side, height: side }} />
      <p className="mt-5 text-lg text-balance text-foreground type-display">{props.title}</p>
      {props.description ? (
        <p className="mt-1.5 max-w-xs text-sm text-pretty text-muted-foreground">{props.description}</p>
      ) : null}
      {props.children ? <div className="mt-6 flex flex-wrap justify-center gap-2">{props.children}</div> : null}
    </div>
  );
}
