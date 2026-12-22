"use client";

/**
 * Tool — a tool call as one row of the run: its name, what it was called on, how it stands; the
 * input and the output (JSON highlighted) or the error open on click.
 * Parts: `Tool` (`variant="card"` to box one that stands alone), `ToolHeader` (`type`, `state`,
 * `title`, `detail`, `duration` in ms, `icon`, `labels`), `ToolContent`, `ToolInput` (`input`),
 * `ToolOutput` (`output`, `errorText`).
 * A finished call says so with a quiet check; a failure or a pending decision is named and tinted.
 * Same row as `Reasoning`, `Task` and `Plan` (`run.tsx`).
 */
import type { ComponentProps, ReactNode } from "react";
import { isValidElement } from "react";

import type { ToolPartLike, ToolState } from "@/registry/ai/lib/ai-types";
import { CodeBlock } from "@/registry/ai/ui/code-block";
import { formatStepTime, RunContent, RunRow, type RunStatus, RunStep } from "@/registry/ai/ui/run";
import { WrenchIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export type ToolProps = ComponentProps<typeof RunStep>;

export const Tool = ({ className, ...props }: ToolProps) => (
  <RunStep data-slot="tool" className={cn("not-prose w-full", className)} {...props} />
);

export type ToolPart = ToolPartLike;

export type ToolHeaderProps = {
  title?: string;
  className?: string;
  type: string;
  state: ToolState;
  toolName?: string;
  /** Muted after the name: the file, the query. */
  detail?: ReactNode;
  /** Milliseconds, shown once the call is over. */
  duration?: number;
  icon?: ReactNode;
  /** The name of each state; English by default. */
  labels?: Partial<Record<ToolState, string>>;
};

export const toolStateLabels: Record<ToolState, string> = {
  "approval-requested": "Awaiting approval",
  "approval-responded": "Responded",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  "output-denied": "Denied",
  "output-error": "Error",
};

const STATUS: Record<ToolState, RunStatus> = {
  "approval-requested": "approval",
  "approval-responded": "running",
  "input-available": "running",
  "input-streaming": "queued",
  "output-available": "done",
  "output-denied": "stopped",
  "output-error": "failed",
};

/** The states worth a word: they need the reader, or explain why there is no result. */
const NAMED: Partial<Record<ToolState, string>> = {
  "approval-requested": "text-warning",
  "output-denied": "text-muted-foreground",
  "output-error": "text-destructive",
};

export const ToolHeader = ({
  className,
  title,
  type,
  state,
  toolName,
  detail,
  duration,
  icon,
  labels,
  ...props
}: ToolHeaderProps) => {
  const derivedName = type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-");
  const stateLabel = labels?.[state] ?? toolStateLabels[state];
  return (
    <RunRow
      data-slot="tool-header"
      data-tool-state={state}
      className={className}
      icon={icon ?? <WrenchIcon />}
      label={title ?? <span className="font-mono text-xs">{derivedName}</span>}
      detail={detail}
      meta={
        NAMED[state] ? (
          <span aria-hidden className={NAMED[state]}>
            {stateLabel}
          </span>
        ) : duration !== undefined ? (
          formatStepTime(duration)
        ) : undefined
      }
      status={STATUS[state]}
      statusLabel={stateLabel}
      {...props}
    />
  );
};

export type ToolContentProps = ComponentProps<typeof RunContent>;

export const ToolContent = ({ className, ...props }: ToolContentProps) => (
  <RunContent data-slot="tool-content" className={cn("space-y-3", className)} {...props} />
);

/** A payload longer than this folds behind "Show all". */
const MAX_LINES = 16;

/** Text that is JSON reads better laid out; anything else is shown as it came. */
function Payload({ value }: { value: unknown }) {
  let code = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  let language = "json";
  if (typeof value === "string") {
    try {
      code = JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      language = "text";
    }
  }
  return <CodeBlock code={code} language={language} effect="none" wrap maxLines={MAX_LINES} />;
}

const PartLabel = ({ children }: { children: ReactNode }) => (
  <h4 className="font-medium text-muted-foreground text-xs">{children}</h4>
);

export type ToolInputProps = ComponentProps<"div"> & {
  input: unknown;
  label?: string;
};

export const ToolInput = ({ className, input, label = "Parameters", ...props }: ToolInputProps) => (
  <div data-slot="tool-input" className={cn("min-w-0 space-y-1.5", className)} {...props}>
    <PartLabel>{label}</PartLabel>
    <Payload value={input} />
  </div>
);

export type ToolOutputProps = ComponentProps<"div"> & {
  output: unknown;
  errorText: string | undefined;
  label?: string;
  errorLabel?: string;
};

export const ToolOutput = ({
  className,
  output,
  errorText,
  label = "Result",
  errorLabel = "Error",
  ...props
}: ToolOutputProps) => {
  const empty = output === undefined || output === null || output === "";
  if (empty && !errorText) return null;
  return (
    <div
      data-slot="tool-output"
      className={cn("min-w-0 space-y-1.5 text-foreground [&_table]:w-full", className)}
      {...props}
    >
      <PartLabel>{errorText ? errorLabel : label}</PartLabel>
      {errorText ? <p className="whitespace-pre-wrap break-words text-destructive">{errorText}</p> : null}
      {empty ? null : isValidElement(output) ? output : <Payload value={output} />}
    </div>
  );
};
