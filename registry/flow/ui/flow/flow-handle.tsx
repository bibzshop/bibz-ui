/**
 * Flow handle — a React Flow connection point on the theme: it swells and
 * glows under the pointer, turns green over a valid target and red over a
 * refused one (styles in `flow.css`).
 *
 * `FlowHandle` takes every `Handle` prop. `FlowLabeledHandle` adds a `title`
 * beside the dot, laid out from the handle's `position`, for nodes with named
 * inputs and outputs.
 */
"use client";

import { Handle, type HandleProps } from "@xyflow/react";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

export type FlowHandleProps = HandleProps & Omit<React.ComponentProps<"div">, keyof HandleProps>;

function FlowHandle({ className, ...props }: FlowHandleProps) {
  return <Handle data-slot="flow-handle" className={cn("flow-handle", className)} {...props} />;
}

const LAYOUT = {
  top: "flex-col pt-3",
  right: "flex-row-reverse justify-start pr-3",
  bottom: "flex-col-reverse pb-3",
  left: "flex-row pl-3",
} as const;

export type FlowLabeledHandleProps = FlowHandleProps & {
  title: string;
  /** A hint after the title (a type, a count). */
  hint?: React.ReactNode;
  handleClassName?: string;
  labelClassName?: string;
};

function FlowLabeledHandle({
  title,
  hint,
  position,
  className,
  handleClassName,
  labelClassName,
  ...props
}: FlowLabeledHandleProps) {
  return (
    <div
      data-slot="flow-labeled-handle"
      className={cn("relative flex items-center gap-1.5 py-1 text-xs", LAYOUT[position], className)}
    >
      <FlowHandle position={position} className={handleClassName} {...props} />
      <span className={cn("text-foreground select-none", labelClassName)}>{title}</span>
      {hint ? <span className="font-mono text-[0.6875rem] text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

export { FlowHandle, FlowLabeledHandle };
