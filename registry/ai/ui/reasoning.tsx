"use client";

/**
 * Reasoning — the model's thinking as one quiet line ("Thought for 4 s") that
 * shimmers while it streams and opens on the trace. Parts: `Reasoning` (a Radix
 * collapsible; `streaming` opens it, and it folds itself a second after the stream
 * ends unless controlled), `ReasoningTrigger` (`label`, `streaming`), `ReasoningContent`.
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import { ChevronRight, Sparkles } from "@/registry/core/lib/icons";
import type { ComponentProps, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/registry/core/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Shimmer } from "@/registry/ai/ui/shimmer";

/** How long after the stream ends the trace folds itself away. */
const AUTO_CLOSE_MS = 1000;

export function Reasoning({
  className,
  streaming = false,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: ComponentProps<typeof Collapsible> & { streaming?: boolean }) {
  const [inner, setInner] = useState(defaultOpen ?? streaming);
  // Only transitions move it, so a manual toggle sticks.
  const wasStreaming = useRef(streaming);
  useEffect(() => {
    if (streaming) {
      wasStreaming.current = true;
      setInner(true);
      return undefined;
    }
    if (!wasStreaming.current) return undefined;
    wasStreaming.current = false;
    const id = setTimeout(() => setInner(false), AUTO_CLOSE_MS);
    return () => clearTimeout(id);
  }, [streaming]);
  return (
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
  );
}

export function ReasoningTrigger(props: {
  label: ReactNode;
  streaming?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <CollapsibleTrigger
      disabled={props.disabled === true}
      data-slot="reasoning-trigger"
      className={cn(
        "group/reasoning flex h-7 w-fit items-center gap-1.5 rounded-md px-1.5 text-xs text-muted-foreground outline-none",
        "transition-colors duration-fast ease-standard enabled:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        props.className,
      )}
    >
      <Sparkles
        aria-hidden
        className={cn("size-3", props.streaming === true && "text-primary motion-safe:animate-pulse")}
      />
      {props.streaming === true && typeof props.label === "string" ? (
        <Shimmer as="span">{props.label}</Shimmer>
      ) : (
        <span>{props.label}</span>
      )}
      {props.disabled !== true && (
        <ChevronRight
          aria-hidden
          className="size-3 transition-transform duration-fast ease-standard group-data-[state=open]/reasoning:rotate-90"
        />
      )}
    </CollapsibleTrigger>
  );
}

export function ReasoningContent({ className, children, ...props }: ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent
      data-slot="reasoning-content"
      className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"
      {...props}
    >
      <div
        className={cn(
          "mt-1 mb-1 ml-2.5 border-l border-line-strong/70 pl-4 text-sm leading-relaxed text-muted-foreground",
          className,
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}
