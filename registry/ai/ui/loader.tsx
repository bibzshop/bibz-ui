/**
 * Loader — three dots pulsing in turn, plus `RunningDot` (a pinging dot: "this is
 * still answering"). Decorative: the label next to it speaks.
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */

import { cn } from "@/registry/core/lib/utils";

/** Three dots pulsing in turn. */
export function Loader(props: { className?: string }) {
  return (
    <span aria-hidden data-slot="loader" className={cn("inline-flex items-center gap-1", props.className)}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1 animate-pulse rounded-full bg-current motion-reduce:animate-none"
          style={{ animationDelay: `${i * 180}ms` }}
        />
      ))}
    </span>
  );
}

/** A pinging dot: something is still running, even out of sight. */
export function RunningDot({ className }: { readonly className?: string }) {
  return (
    <span aria-hidden className={cn("relative flex size-2 shrink-0", className)}>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}
