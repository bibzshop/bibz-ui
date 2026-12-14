"use client";

/**
 * DitherEmptyState — an empty state: a small dithered motif in the accent, a
 * title, an optional description and actions. Copied from Maestro
 * (`packages/ui/src/effects/dither-empty-state.tsx`).
 *
 *   <DitherEmptyState title="No sessions yet" description="…"><Button>New</Button></DitherEmptyState>
 *
 * Main props: `title`, `description`, `children` (actions), `dither` (false =
 * a solid square). A static canvas, repainted on theme changes.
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
  /** Dithered motif (default) or a solid square. */
  dither?: boolean;
  className?: string;
}

/** Empty state: a dithered motif, a title, an optional description, actions. */
export function DitherEmptyState(props: DitherEmptyStateProps): ReactNode {
  const dither = { enabled: props.dither ?? true };
  const ref = useRef<HTMLCanvasElement>(null);
  usePaint(ref, (el, colors) => paintEmptyPattern(el, dither.enabled, colors), [dither.enabled]);
  const side = T.emptyState.size * T.emptyState.scale;
  return (
    <div
      data-slot="dither-empty-state"
      className={["flex items-center gap-3 text-sm", props.className].filter(Boolean).join(" ")}
    >
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas ref={ref} aria-hidden="true" className="block shrink-0" style={{ width: side, height: side }} />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium text-foreground">{props.title}</p>
        {props.description ? <p className="text-muted-foreground">{props.description}</p> : null}
        {props.children}
      </div>
    </div>
  );
}
