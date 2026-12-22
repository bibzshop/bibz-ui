"use client";

/**
 * Reasoning — the model's thinking as one quiet row of the run ("Thought for 12s"): a dot grid
 * and the seconds while it streams, the trace one click away.
 * Parts: `Reasoning` (a collapsible; `streaming` opens it and times it, it folds itself a second
 * after the stream ends unless controlled; `duration` in seconds for a trace from history),
 * `ReasoningTrigger` (`label` optional: by default "Thinking…" then "Thought for Ns"; `streaming`
 * read from the root when omitted), `ReasoningContent` (while streaming, a short window that
 * follows the newest line under a fading top edge; the full trace once opened by hand).
 * Same row as `Tool`, `Task` and `Plan` (`run.tsx`).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type { ComponentProps, ReactNode } from "react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

import { DotGrid } from "@/registry/ai/ui/loader";
import { RunContent, RunElapsed, RunRow, RunStep } from "@/registry/ai/ui/run";
import { Shimmer } from "@/registry/ai/ui/shimmer";
import { Lightbulb } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** How long after the stream ends the trace folds itself away. */
const AUTO_CLOSE_MS = 1000;

interface ReasoningState {
  readonly streaming: boolean;
  /** The trace shows as a short window on its last lines. */
  readonly windowed: boolean;
  /** Seconds, once known. */
  readonly duration: number | undefined;
  /** Material effect inherited by trigger. */
  readonly effect: EffectProp;
}

const ReasoningContext = createContext<ReasoningState>({
  streaming: false,
  windowed: false,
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
}: ComponentProps<typeof RunStep> & {
  streaming?: boolean;
  /** Seconds the model thought; measured from `streaming` when absent. */
  duration?: number | undefined;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}) {
  const [inner, setInner] = useState(defaultOpen ?? streaming);
  // The window outlives the stream until the trace has folded, so its height never jumps.
  const [windowed, setWindowed] = useState(streaming);
  const [measured, setMeasured] = useState<number | undefined>(undefined);
  const startedAt = useRef<number | null>(streaming ? Date.now() : null);
  // Only transitions move it, so a manual toggle sticks.
  const wasStreaming = useRef(streaming);
  const controlled = open !== undefined;
  useEffect(() => {
    if (streaming) {
      wasStreaming.current = true;
      startedAt.current ??= Date.now();
      setInner(true);
      setWindowed(true);
      return undefined;
    }
    if (!wasStreaming.current) return undefined;
    wasStreaming.current = false;
    if (startedAt.current !== null) setMeasured((Date.now() - startedAt.current) / 1000);
    startedAt.current = null;
    const id = setTimeout(() => {
      setInner(false);
      if (controlled) setWindowed(false);
    }, AUTO_CLOSE_MS);
    return () => clearTimeout(id);
  }, [streaming, controlled]);
  return (
    <ReasoningContext.Provider value={{ streaming, windowed, duration: duration ?? measured, effect }}>
      <RunStep
        data-slot="reasoning"
        data-streaming={streaming || undefined}
        className={className}
        open={open ?? inner}
        onOpenChange={(next) => {
          setInner(next);
          if (next && !streaming) setWindowed(false);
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
  const shimmers = streaming && typeof label === "string";
  const resolvedEffect = props.effect ?? ctx.effect;
  return (
    <RunRow
      data-slot="reasoning-trigger"
      disabled={props.disabled === true}
      {...effectProps(resolvedEffect)}
      className={cn(effectClass(resolvedEffect), props.className)}
      icon={streaming ? <DotGrid className="size-3" /> : <Lightbulb className="size-3.5" />}
      verb={shimmers ? undefined : label}
      label={
        shimmers ? (
          <Shimmer as="span" className="max-w-full truncate align-bottom">
            {label as string}
          </Shimmer>
        ) : undefined
      }
      meta={streaming ? <RunElapsed /> : undefined}
    />
  );
}

export function ReasoningContent({ className, children, ...props }: ComponentProps<typeof RunContent>) {
  const { streaming, windowed } = useContext(ReasoningContext);
  const scroller = useRef<HTMLDivElement>(null);
  // While streaming, the window follows the newest line.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || !windowed) return;
    if (streaming) el.scrollTop = el.scrollHeight;
    // The top edge fades only when there is something above it.
    el.toggleAttribute("data-overflow", el.scrollHeight > el.clientHeight);
  });
  return (
    <RunContent data-slot="reasoning-content" {...props}>
      <div
        ref={scroller}
        data-windowed={windowed || undefined}
        className={cn(
          "min-w-0 break-words leading-relaxed",
          typeof children === "string" && "whitespace-pre-line",
          "data-[windowed]:max-h-32 data-[windowed]:overflow-hidden data-[windowed]:data-[overflow]:[mask-image:linear-gradient(to_bottom,transparent,black_2.5rem)]",
          className,
        )}
      >
        {children}
      </div>
    </RunContent>
  );
}
