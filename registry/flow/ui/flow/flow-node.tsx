/**
 * Flow node — the shell for a custom React Flow node, on the surfaces of the
 * active style: it rises in on the entrance preset, takes the overlay depth on
 * hover and the floating depth while dragged, wears the style's selected
 * shadow when selected and a focus ring under the keyboard, and shows its run
 * state (a comet circling the border while running, a flash on success or
 * warning, a shake on error, a corner badge that pops). Visual states live in
 * `flow.css`.
 *
 * Main props on `FlowNode`: `variant` ("card" | "compact" | "pill" | "circle"
 * | "diamond" | "note" | "start" | "end"), `size` ("sm" | "md" | "lg"),
 * `status` ("idle" | "pending" | "running" | "success" | "warning" | "error" |
 * "disabled"), `statusBadge`, `index` (staggers the entrance). Put
 * `FlowHandle`s inside. Parts: FlowNode, FlowNodeHeader, FlowNodeIcon,
 * FlowNodeTitle, FlowNodeDescription, FlowNodeBadge, FlowNodeAction,
 * FlowNodeContent, FlowNodeFooter, FlowNodeToolbar.
 */
"use client";

import { NodeToolbar, type NodeToolbarProps, Position } from "@xyflow/react";
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";
import { Ban, Check, LoaderCircle, TriangleAlert, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";

export type FlowNodeStatus = "idle" | "pending" | "running" | "success" | "warning" | "error" | "disabled";
export type FlowNodeVariant = "card" | "compact" | "pill" | "circle" | "diamond" | "note" | "start" | "end";
export type FlowNodeSize = "sm" | "md" | "lg";

/* The surface: the style's card. Diamond moves it onto a rotated shape. */
const SURFACE = "flow-node-surface border bg-card surface-card";

const nodeVariants = cva("flow-node group/node relative text-card-foreground animate-enter", {
  variants: {
    variant: {
      card: cn(SURFACE, "min-w-48 rounded-(--card-radius)"),
      compact: cn(SURFACE, "min-w-36 rounded-(--card-radius) [--flow-node-density:0.6]"),
      pill: cn(SURFACE, "min-w-0 rounded-pill [--flow-node-density:0.55]"),
      circle: cn(SURFACE, "grid size-(--flow-node-extent) place-items-center rounded-full p-2"),
      diamond: "isolate grid size-[calc(var(--flow-node-extent)*1.42)] place-items-center p-[22%]",
      note: cn(
        SURFACE,
        "min-w-40 rounded-(--shape-sm) bg-[color-mix(in_oklab,var(--warning)_16%,var(--surface-raised))]",
      ),
      start: cn(
        SURFACE,
        "min-w-0 rounded-pill border-primary bg-primary text-primary-foreground [--flow-node-density:0.55]",
      ),
      end: cn(
        SURFACE,
        "min-w-0 rounded-pill border-inverse bg-inverse text-inverse-foreground [--flow-node-density:0.55]",
      ),
    },
    size: {
      sm: "text-xs [--flow-node-extent:4.5rem] [--flow-node-gap:0.5rem] [--flow-node-icon:1.5rem] [--flow-node-px:0.625rem] [--flow-node-py:0.5rem] [--flow-node-title:0.8125rem]",
      md: "text-sm [--flow-node-extent:6rem] [--flow-node-gap:0.625rem] [--flow-node-icon:2rem] [--flow-node-px:0.75rem] [--flow-node-py:0.625rem] [--flow-node-title:0.875rem]",
      lg: "text-base [--flow-node-extent:8rem] [--flow-node-gap:0.75rem] [--flow-node-icon:2.5rem] [--flow-node-px:1rem] [--flow-node-py:0.875rem] [--flow-node-title:1rem]",
    },
  },
  defaultVariants: { variant: "card", size: "md" },
});

const CENTERED: ReadonlySet<FlowNodeVariant> = new Set(["circle", "diamond"]);

export type FlowNodeProps = React.ComponentProps<"div"> &
  VariantProps<typeof nodeVariants> & {
    status?: FlowNodeStatus;
    /** Show the corner badge for running, success, warning, error and disabled. Default `true`. */
    statusBadge?: boolean;
    /** Position in the entrance stagger. Default 0. */
    index?: number;
  };

const BADGE: Partial<Record<FlowNodeStatus, { icon: typeof Check; label: string; className: string }>> = {
  running: {
    icon: LoaderCircle,
    label: "Running",
    className: "bg-primary text-primary-foreground [&_svg]:animate-spin",
  },
  success: { icon: Check, label: "Done", className: "bg-success text-success-foreground" },
  warning: { icon: TriangleAlert, label: "Warning", className: "bg-warning text-warning-foreground" },
  error: { icon: X, label: "Failed", className: "bg-destructive-fill text-destructive-foreground" },
  disabled: { icon: Ban, label: "Disabled", className: "bg-muted text-muted-foreground" },
};

const BADGE_PLACE: Record<FlowNodeVariant, string> = {
  card: "-top-2 -right-2",
  compact: "-top-2 -right-2",
  note: "-top-2 -right-2",
  pill: "-top-1.5 -right-1.5",
  start: "-top-1.5 -right-1.5",
  end: "-top-1.5 -right-1.5",
  circle: "top-[4%] right-[4%]",
  diamond: "top-[calc(25%-0.625rem)] right-[calc(25%-0.625rem)]",
};

function FlowNode({
  variant,
  size,
  status = "idle",
  statusBadge = true,
  index = 0,
  className,
  style,
  children,
  ...props
}: FlowNodeProps) {
  const m = useMotionPreset();
  const shape = variant ?? "card";
  const badge = statusBadge ? BADGE[status] : undefined;
  return (
    <div
      data-slot="flow-node"
      data-variant={shape}
      data-size={size ?? "md"}
      data-status={status}
      data-layout={CENTERED.has(shape) ? "center" : "row"}
      aria-disabled={status === "disabled" || undefined}
      style={{ ...style, "--stagger": index } as React.CSSProperties}
      className={cn(nodeVariants({ variant, size }), className)}
      {...props}
    >
      {shape === "diamond" ? (
        <span
          aria-hidden
          data-slot="flow-node-shape"
          className={cn(SURFACE, "absolute inset-[14.645%] -z-10 rotate-45 rounded-(--shape-md)")}
        />
      ) : null}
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
              "absolute z-10 grid size-5 place-items-center rounded-full ring-2 ring-surface-sunken [&_svg]:size-3",
              BADGE_PLACE[shape],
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

const PAD_X = "px-(--flow-node-px)";
const PAD_Y = "py-[calc(var(--flow-node-py)*var(--flow-node-density,1))]";

function FlowNodeHeader({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="flow-node-header"
      className={cn(
        "flex min-w-0 items-center gap-(--flow-node-gap)",
        PAD_X,
        PAD_Y,
        "border-line-subtle [&:has(~[data-slot=flow-node-content])]:border-b [&:has(~[data-slot=flow-node-footer])]:border-b",
        "group-data-[layout=center]/node:flex-col group-data-[layout=center]/node:justify-center group-data-[layout=center]/node:gap-1.5 group-data-[layout=center]/node:p-0 group-data-[layout=center]/node:text-center",
        className,
      )}
      {...props}
    />
  );
}

const toneVariants = {
  primary: "bg-primary/12 text-(--primary-ink)",
  muted: "bg-muted text-muted-foreground",
  success: "bg-success/15 text-(--success-ink)",
  warning: "bg-warning/15 text-(--warning-ink)",
  info: "bg-info/15 text-(--info-ink)",
  destructive: "bg-destructive/12 text-(--destructive-ink)",
};

const iconVariants = cva(
  cn(
    "grid size-(--flow-node-icon) shrink-0 place-items-center rounded-(--button-radius) [&_svg]:size-[calc(var(--flow-node-icon)*0.5)]",
    "group-data-[variant=start]/node:bg-primary-foreground/15 group-data-[variant=start]/node:text-primary-foreground",
    "group-data-[variant=end]/node:bg-inverse-foreground/15 group-data-[variant=end]/node:text-inverse-foreground",
  ),
  { variants: { tone: toneVariants }, defaultVariants: { tone: "primary" } },
);

function FlowNodeIcon({
  className,
  tone,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof iconVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";
  return <Comp data-slot="flow-node-icon" aria-hidden className={cn(iconVariants({ tone }), className)} {...props} />;
}

function FlowNodeTitle({ className, asChild = false, ...props }: React.ComponentProps<"h3"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "h3";
  return (
    <Comp
      data-slot="flow-node-title"
      className={cn(
        "truncate text-(length:--flow-node-title) leading-tight font-medium select-none",
        "group-data-[variant=note]/node:whitespace-normal",
        className,
      )}
      {...props}
    />
  );
}

function FlowNodeDescription({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"p"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "p";
  return (
    <Comp
      data-slot="flow-node-description"
      className={cn(
        "truncate text-xs text-muted-foreground select-none",
        "group-data-[variant=start]/node:text-primary-foreground/80 group-data-[variant=end]/node:text-inverse-foreground/75",
        className,
      )}
      {...props}
    />
  );
}

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 rounded-(--badge-radius) px-1.5 py-0.5 font-mono text-2xs leading-none font-medium shadow-(--badge-shadow) select-none [&_svg]:size-3",
  { variants: { tone: toneVariants }, defaultVariants: { tone: "muted" } },
);

/** A small tag in a header or footer: a type, a count, a state. */
function FlowNodeBadge({
  className,
  tone,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";
  return <Comp data-slot="flow-node-badge" className={cn(badgeVariants({ tone }), className)} {...props} />;
}

/** Right-aligned slot in the header; interactive content gets `nodrag`. */
function FlowNodeAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="flow-node-action" className={cn("nodrag ml-auto flex items-center gap-1", className)} {...props} />
  );
}

function FlowNodeContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="flow-node-content" className={cn("flex flex-col gap-2", PAD_X, PAD_Y, className)} {...props} />
  );
}

function FlowNodeFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="flow-node-footer"
      className={cn(
        "flex items-center gap-2 border-t border-line-subtle py-[calc(var(--flow-node-py)*0.8*var(--flow-node-density,1))] text-xs text-muted-foreground",
        PAD_X,
        className,
      )}
      {...props}
    />
  );
}

/** React Flow's node toolbar on an overlay surface (a menu, not a dialog); shown while the node is selected. */
function FlowNodeToolbar({ className, position = Position.Top, offset = 10, ...props }: NodeToolbarProps) {
  return (
    <NodeToolbar
      data-slot="flow-node-toolbar"
      position={position}
      offset={offset}
      className={cn(
        "flex items-center gap-0.5 rounded-[min(var(--overlay-radius),1.375rem)] border bg-popover p-1 shadow-(--overlay-shadow) surface-overlay animate-enter [--button-radius:max(0px,calc(min(var(--overlay-radius),1.375rem)-5px))]",
        className,
      )}
      {...props}
    />
  );
}

export {
  FlowNode,
  FlowNodeAction,
  FlowNodeBadge,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
  FlowNodeToolbar,
};
