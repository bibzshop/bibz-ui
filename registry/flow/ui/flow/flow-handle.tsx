/**
 * Flow handle — a React Flow connection point on the theme: it swells and
 * glows under the pointer, turns green over a valid target and red over a
 * refused one (styles in `flow.css`). Its outline is the style's line, its
 * depth the style's badge shadow.
 *
 * `FlowHandle` takes every `Handle` prop plus `shape` ("dot" | "square" |
 * "diamond" | "bar"), `tone` (a typed port colour), `size` and `label` (a tag
 * shown outside the node on hover). `FlowHandleGroup` spreads its handles
 * evenly along one side, for many-port nodes (`position` then comes from the
 * group). `FlowLabeledHandle` puts a `title` beside the handle, laid out from
 * its `position`, for nodes with named inputs and outputs.
 */
"use client";

import { Handle, type HandleProps, Position } from "@xyflow/react";
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";

export type FlowHandleShape = "dot" | "square" | "diamond" | "bar";
export type FlowHandleTone = "default" | "primary" | "success" | "warning" | "info" | "destructive" | "muted";

export type FlowHandleProps = Omit<HandleProps, "position"> &
  Omit<React.ComponentProps<"div">, keyof HandleProps> & {
    /** The side of the node. Optional inside a `FlowHandleGroup`. */
    position?: Position;
    /** Default `"dot"`. */
    shape?: FlowHandleShape;
    /** A typed port's colour. Default `"default"` (the style's line). */
    tone?: FlowHandleTone;
    /** Default `"md"`. */
    size?: "sm" | "md" | "lg";
    /** A short tag shown outside the node while it is hovered or selected. */
    label?: React.ReactNode;
  };

const FlowHandleGroupContext = React.createContext<Position | undefined>(undefined);

function FlowHandle({
  position,
  shape = "dot",
  tone = "default",
  size = "md",
  label,
  className,
  children,
  ...props
}: FlowHandleProps) {
  const groupSide = React.useContext(FlowHandleGroupContext);
  const side = position ?? groupSide ?? Position.Left;
  return (
    <Handle
      data-slot="flow-handle"
      data-shape={shape}
      data-tone={tone}
      data-size={size}
      position={side}
      className={cn("flow-handle", className)}
      {...props}
    >
      {label ? (
        <span data-slot="flow-handle-label" data-side={side} className="flow-handle-label">
          {label}
        </span>
      ) : null}
      {children}
    </Handle>
  );
}

export type FlowHandleGroupProps = React.ComponentProps<"div"> & {
  /** The side the handles sit on. */
  position: Position;
};

/** Spreads its `FlowHandle`s evenly along one side of the node. */
function FlowHandleGroup({ position, className, ...props }: FlowHandleGroupProps) {
  return (
    <FlowHandleGroupContext value={position}>
      <div
        data-slot="flow-handle-group"
        data-side={position}
        className={cn("flow-handle-group", className)}
        {...props}
      />
    </FlowHandleGroupContext>
  );
}

const LAYOUT = {
  top: "flex-col pt-3",
  right: "flex-row-reverse justify-start pr-3",
  bottom: "flex-col-reverse pb-3",
  left: "flex-row pl-3",
} as const;

export type FlowLabeledHandleProps = FlowHandleProps & {
  position: Position;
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

export { FlowHandle, FlowHandleGroup, FlowLabeledHandle };
