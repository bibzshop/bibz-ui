/**
 * Flow node — the shell for a custom React Flow node, on the card surface of
 * the style: it rises in on the entrance preset, rings when selected, and
 * shows its run state (a comet circling the border while running, a flash on
 * success, a shake on error, a corner badge that pops).
 *
 * Main props on `FlowNode`: `status` ("idle" | "pending" | "running" |
 * "success" | "error"), `index` (staggers the entrance). Put `FlowHandle`s
 * inside. Parts: FlowNode, FlowNodeHeader, FlowNodeIcon, FlowNodeTitle,
 * FlowNodeDescription, FlowNodeAction, FlowNodeContent, FlowNodeFooter,
 * FlowNodeToolbar.
 */
"use client";

import { NodeToolbar, type NodeToolbarProps, Position } from "@xyflow/react";
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";

import { Check, LoaderCircle, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type FlowNodeStatus = "idle" | "pending" | "running" | "success" | "error";

export type FlowNodeProps = React.ComponentProps<"div"> & {
  status?: FlowNodeStatus;
  /** Position in the entrance stagger. Default 0. */
  index?: number;
  /** Material surface effect modifier. */
  effect?: EffectProp;
};

const BADGE = {
  running: {
    icon: LoaderCircle,
    label: "Running",
    className: "bg-primary text-primary-foreground [&_svg]:animate-spin motion-reduced:[&_svg]:animate-none",
  },
  success: { icon: Check, label: "Done", className: "bg-success text-success-foreground" },
  error: { icon: X, label: "Failed", className: "bg-destructive-fill text-destructive-foreground" },
} as const;

function FlowNode({ status = "idle", index = 0, effect, className, style, children, ...props }: FlowNodeProps) {
  const m = useMotionPreset();
  const badge = status === "running" || status === "success" || status === "error" ? BADGE[status] : undefined;
  return (
    <div
      data-slot="flow-node"
      data-status={status}
      data-fx-surface=""
      data-fx-no-clip=""
      {...effectProps(effect)}
      style={{ ...style, "--stagger": index } as React.CSSProperties}
      className={cn(
        "flow-node group/node relative min-w-48 rounded-(--card-radius) border bg-card text-card-foreground shadow-(--card-shadow) surface-card animate-enter",
        "transition-[border-color,box-shadow,background-color] duration-base ease-standard",
        "hover:border-line-strong",
        "in-[.selected]:border-primary in-[.selected]:ring-[3px] in-[.selected]:ring-ring/30",
        "in-[.dragging]:shadow-lg in-[.dragging]:ring-[3px] in-[.dragging]:ring-ring/20",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {children}
      <AnimatePresence initial={false}>
        {badge ? (
          <motion.span
            key={status}
            role="status"
            aria-label={badge.label}
            variants={m.variants.pop}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              "absolute -top-2 -right-2 z-10 grid size-5 place-items-center rounded-full shadow-sm ring-2 ring-surface-sunken [&_svg]:size-3",
              badge.className,
            )}
          >
            <badge.icon aria-hidden />
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FlowNodeHeader({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="flow-node-header"
      className={cn("flex items-center gap-2.5 px-3 py-2.5 [&:not(:last-child)]:border-b", className)}
      {...props}
    />
  );
}

const iconVariants = cva(
  "grid size-8 shrink-0 place-items-center rounded-(--button-radius) transition-transform duration-base ease-spring group-hover/node:scale-105 [&_svg]:size-4",
  {
    variants: {
      tone: {
        primary: "bg-primary/12 text-primary",
        muted: "bg-muted text-muted-foreground",
        success: "bg-success/15 text-success",
        warning: "bg-warning/15 text-warning-ink",
        info: "bg-info/15 text-info",
        destructive: "bg-destructive/12 text-destructive",
      },
    },
    defaultVariants: { tone: "primary" },
  },
);

function FlowNodeIcon({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof iconVariants>) {
  return <span data-slot="flow-node-icon" aria-hidden className={cn(iconVariants({ tone }), className)} {...props} />;
}

function FlowNodeTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="flow-node-title"
      className={cn("truncate text-sm leading-tight font-medium select-none", className)}
      {...props}
    />
  );
}

function FlowNodeDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="flow-node-description"
      className={cn("truncate text-xs text-muted-foreground select-none", className)}
      {...props}
    />
  );
}

/** Right-aligned slot in the header; interactive content gets `nodrag`. */
function FlowNodeAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="flow-node-action" className={cn("nodrag ml-auto flex items-center gap-1", className)} {...props} />
  );
}

function FlowNodeContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="flow-node-content"
      className={cn("flex flex-col gap-2 px-3 py-2.5 text-sm", className)}
      {...props}
    />
  );
}

function FlowNodeFooter({ className, ...props }: React.ComponentProps<"footer">) {
  return (
    <footer
      data-slot="flow-node-footer"
      className={cn("flex items-center gap-2 border-t px-3 py-2 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

/** React Flow's node toolbar on a floating surface; shown while the node is selected. */
function FlowNodeToolbar({
  className,
  position = Position.Top,
  offset = 10,
  effect,
  ...props
}: NodeToolbarProps & { effect?: EffectProp }) {
  return (
    <NodeToolbar
      data-slot="flow-node-toolbar"
      data-fx-surface=""
      {...effectProps(effect)}
      position={position}
      offset={offset}
      className={cn(
        "flex items-center gap-0.5 rounded-(--card-radius) border bg-surface-floating p-1 shadow-(--card-shadow) surface-floating animate-enter",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

export {
  FlowNode,
  FlowNodeAction,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
  FlowNodeToolbar,
};
