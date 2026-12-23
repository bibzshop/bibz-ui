/**
 * Flow run panel — the run's overlay on the canvas: run / stop and reset, the
 * outcome in a line, a progress bar, and the step log (state, name, note,
 * time). Click a step to bring its node into view. The statuses themselves
 * animate on the nodes and along the edges (`FlowRunEdge`). Parts:
 * FlowRunPanel, FlowRunLog.
 */
"use client";

import { useReactFlow } from "@xyflow/react";
import type * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ScrollArea } from "@/registry/base/ui/scroll-area";
import { Ban, Check, LoaderCircle, Play, RotateCcw, Square, TriangleAlert, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { useFlowEditor } from "@/registry/flow/ui/flow/editor/flow-editor-context";
import { FlowPanel, type FlowPanelProps } from "@/registry/flow/ui/flow/flow";
import type { FlowNodeStatus } from "@/registry/flow/ui/flow/flow-node";

const STEP: Partial<Record<FlowNodeStatus, { icon: typeof Check; className: string }>> = {
  success: { icon: Check, className: "text-(--success-ink)" },
  warning: { icon: TriangleAlert, className: "text-(--warning-ink)" },
  error: { icon: X, className: "text-(--destructive-ink)" },
  disabled: { icon: Ban, className: "text-muted-foreground" },
  running: { icon: LoaderCircle, className: "text-primary [&_svg]:animate-spin" },
};

const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);

/** The steps of the last run, oldest first; a click brings the node into view. */
function FlowRunLog({ className, ...props }: React.ComponentProps<"ol">) {
  const { run } = useFlowEditor();
  const { fitView } = useReactFlow();
  if (!run.log.length) return null;
  return (
    <ol data-slot="flow-run-log" className={cn("flex flex-col gap-0.5 p-1", className)} {...props}>
      {run.log.map((entry, i) => {
        const look = STEP[entry.status] ?? STEP.success;
        const Icon = look?.icon ?? Check;
        return (
          <li key={`${entry.nodeId}-${i}`} className="animate-enter">
            <button
              type="button"
              onClick={() => void fitView({ nodes: [{ id: entry.nodeId }], maxZoom: 1.2, duration: 400 })}
              className="flex w-full items-center gap-2 rounded-(--shape-sm) px-2 py-1 text-left text-xs hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span aria-hidden className={cn("shrink-0 [&_svg]:size-3.5", look?.className)}>
                <Icon />
              </span>
              <span className="shrink-0 font-medium">{entry.label}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{entry.note}</span>
              <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">{ms(entry.ms)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export interface FlowRunPanelProps extends FlowPanelProps {
  /** Show the step log. Default `true`. */
  log?: boolean;
}

function FlowRunPanel({ position = "top-right", log = true, className, children, ...props }: FlowRunPanelProps) {
  const { run } = useFlowEditor();
  const { done, total } = run.progress;
  const failed = run.log.find((e) => e.status === "error");
  const line = {
    idle: "Ready to run",
    running: `Running · ${done}/${total}`,
    success: `Done · ${run.log.length} of ${total} steps ran`,
    error: `Failed at ${failed?.label ?? "a step"}`,
    stopped: "Stopped",
  }[run.outcome];

  return (
    <FlowPanel
      position={position}
      data-slot="flow-run-panel"
      data-outcome={run.outcome}
      className={cn(
        "flex w-72 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden p-0",
        position === "top-right" && "max-sm:translate-y-14",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2 p-2">
        <span
          aria-hidden
          className={cn(
            "size-2 shrink-0 rounded-full bg-line-strong",
            run.outcome === "running" && "animate-pulse bg-primary",
            run.outcome === "success" && "bg-success",
            run.outcome === "error" && "bg-destructive",
            run.outcome === "stopped" && "bg-warning",
          )}
        />
        <span role="status" className="min-w-0 flex-1 truncate text-xs font-medium">
          {line}
        </span>
        {run.outcome !== "idle" && !run.running ? (
          <Button variant="ghost" size="icon-sm" aria-label="Reset" onClick={run.reset}>
            <RotateCcw />
          </Button>
        ) : null}
        {run.running ? (
          <Button variant="outline" size="sm" onClick={run.stop}>
            <Square />
            Stop
          </Button>
        ) : (
          <Button size="sm" onClick={run.start}>
            <Play />
            Run
          </Button>
        )}
      </div>
      {total && run.outcome !== "idle" ? (
        <div className="h-0.5 bg-muted" aria-hidden>
          <div
            className={cn(
              "h-full origin-left bg-primary transition-[scale] duration-base ease-standard",
              run.outcome === "success" && "bg-success",
              run.outcome === "error" && "bg-destructive",
            )}
            style={{ scale: `${done / total} 1` }}
          />
        </div>
      ) : null}
      {log && run.log.length ? (
        <ScrollArea className="max-h-52 border-t">
          <FlowRunLog />
        </ScrollArea>
      ) : null}
      {children}
    </FlowPanel>
  );
}

export { FlowRunLog, FlowRunPanel };
