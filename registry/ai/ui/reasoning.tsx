"use client";

/**
 * Reasoning — the model's thinking as one quiet line that says how long it took
 * ("Thought for 12s"), a dot grid that thinks while it streams, and the trace one
 * click away.
 * Parts: `Reasoning` (a Radix collapsible; `streaming` opens it and times it, it
 * folds itself a second after the stream ends unless controlled; `duration` in
 * seconds for a trace from history), `ReasoningTrigger` (`label` optional: by
 * default "Thinking…" then "Thought for Ns"; `streaming` read from the root when
 * omitted), `ReasoningContent` (while streaming, a short window that follows the
 * newest line under a fading top edge; the full trace once done).
 * The reasoning accent is `chart-1` (the activity thread's reasoning tone).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type { ComponentProps, ReactNode } from "react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

import { DotGrid } from "@/registry/ai/ui/loader";
import { Shimmer } from "@/registry/ai/ui/shimmer";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { ChevronRight, Lightbulb } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** How long after the stream ends the trace folds itself away. */
const AUTO_CLOSE_MS = 1000;

interface ReasoningState {
  readonly streaming: boolean;
  /** Seconds, once known. */
  readonly duration: number | undefined;
  /** Material effect inherited by trigger. */
  readonly effect: EffectProp;
}

const ReasoningContext = createContext<ReasoningState>({
  streaming: false,
  duration: undefined,
  effect: "inherit",
});

/** "Thought for 12s", "Thought for 1m 05s", "Thought for a moment". */
export function thoughtFor(seconds: number | undefined): string {
  if (seconds === undefined || seconds < 1) return "Thought for a moment";
  const s = Math.round(seconds);
  if (s < 60) return `Thought for ${s}s`;
  return `Thought for ${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export function Reasoning({
  className,
  streaming = false,
  duration,
  effect = "inherit",
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: ComponentProps<typeof Collapsible> & {
  streaming?: boolean;
  /** Seconds the model thought; measured from `streaming` when absent. */
  duration?: number | undefined;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}) {
  const [inner, setInner] = useState(defaultOpen ?? streaming);
  const [measured, setMeasured] = useState<number | undefined>(undefined);
  const startedAt = useRef<number | null>(streaming ? Date.now() : null);
  // Only transitions move it, so a manual toggle sticks.
  const wasStreaming = useRef(streaming);
  useEffect(() => {
    if (streaming) {
      wasStreaming.current = true;
      startedAt.current ??= Date.now();
      setInner(true);
      return undefined;
    }
    if (!wasStreaming.current) return undefined;
    wasStreaming.current = false;
    if (startedAt.current !== null) setMeasured((Date.now() - startedAt.current) / 1000);
    startedAt.current = null;
    const id = setTimeout(() => setInner(false), AUTO_CLOSE_MS);
    return () => clearTimeout(id);
  }, [streaming]);
  return (
    <ReasoningContext.Provider value={{ streaming, duration: duration ?? measured, effect }}>
      <Collapsible
        data-slot="reasoning"
        data-streaming={streaming || undefined}
        className={cn("flex min-w-0 flex-col", className)}
        open={open ?? inner}
        onOpenChange={(next) => {
          setInner(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </ReasoningContext.Provider>
  );
}

export function ReasoningTrigger(props: {
  /** Replaces the default "Thinking…" / "Thought for Ns". */
  label?: ReactNode;
  streaming?: boolean;
  disabled?: boolean;
  effect?: EffectProp;
  className?: string;
}) {
  const ctx = useContext(ReasoningContext);
  const streaming = props.streaming ?? ctx.streaming;
  const label = props.label ?? (streaming ? "Thinking…" : thoughtFor(ctx.duration));
  const resolvedEffect = props.effect ?? ctx.effect;
  return (
    <CollapsibleTrigger
      disabled={props.disabled === true}
      data-slot="reasoning-trigger"
      {...effectProps(resolvedEffect)}
      className={cn(
        "group/reasoning -mx-1.5 flex h-7 w-fit max-w-full items-center gap-2 rounded-md px-1.5 text-muted-foreground text-xs outline-none pointer-coarse:min-h-11",
        "transition-colors duration-fast ease-standard focus-visible:ring-2 focus-visible:ring-ring enabled:hover:text-foreground",
        effectClass(resolvedEffect),
        props.className,
      )}
    >
      {streaming ? (
        <DotGrid className="size-3 text-chart-1" />
      ) : (
        <span
          aria-hidden
          className="flex size-5 shrink-0 animate-enter items-center justify-center rounded-md bg-chart-1/12 text-chart-1"
        >
          <Lightbulb className="size-3" />
        </span>
      )}
      {streaming && typeof label === "string" ? (
        <Shimmer as="span" className="truncate">
          {label}
        </Shimmer>
      ) : (
        <span className="truncate">{label}</span>
      )}
      {props.disabled !== true && (
        <ChevronRight
          aria-hidden
          className="size-3 shrink-0 transition-transform duration-fast ease-standard group-data-[state=open]/reasoning:rotate-90"
        />
      )}
    </CollapsibleTrigger>
  );
}

export function ReasoningContent({ className, children, ...props }: ComponentProps<typeof CollapsibleContent>) {
  const { streaming } = useContext(ReasoningContext);
  const scroller = useRef<HTMLDivElement>(null);
  // While streaming, the window follows the newest line.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (streaming) el.scrollTop = el.scrollHeight;
    // The top edge fades only when there is something above it.
    el.toggleAttribute("data-overflow", streaming && el.scrollHeight > el.clientHeight);
  });
  return (
    <CollapsibleContent
      data-slot="reasoning-content"
      className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"
      {...props}
    >
      <div
        ref={scroller}
        data-streaming={streaming || undefined}
        className={cn(
          "mt-1 mb-1 ml-[9px] min-w-0 break-words border-chart-1/35 border-l pl-4 text-muted-foreground text-sm leading-relaxed",
          "data-[streaming]:max-h-32 data-[streaming]:overflow-hidden data-[overflow]:[mask-image:linear-gradient(to_bottom,transparent,black_2.5rem)]",
          className,
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}
