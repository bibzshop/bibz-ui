"use client";

import type * as React from "react";
import { toggleVariants } from "@/registry/base/ui/toggle";

import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  Circle,
  Diamond,
  Eraser,
  Frame,
  Hand,
  Image,
  Minus,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Square,
  Type,
} from "@/registry/core/lib/icons";
/**
 * Whiteboard toolbar — the shape tools in Bibz primitives, driving the canvas
 * through Excalidraw's API. Pair with `<Whiteboard nativeToolbar={false}>` to
 * replace Excalidraw's own bar, or keep both.
 * Parts: WhiteboardToolbar (`orientation`), WhiteboardTools (`tools`, a radio
 * group bound to the active tool), WhiteboardToolItem (one tool with its
 * tooltip and shortcut), WhiteboardToolbarButton (an action), WhiteboardToolbarSeparator.
 *
 *   <WhiteboardOverlay position="top">
 *     <WhiteboardToolbar>
 *       <WhiteboardTools />
 *       <WhiteboardToolbarSeparator />
 *       <WhiteboardToolbarButton tooltip="Clear" onClick={…}><Trash2 /></WhiteboardToolbarButton>
 *     </WhiteboardToolbar>
 *   </WhiteboardOverlay>
 */
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";
import { useWhiteboard, type WhiteboardTool } from "@/registry/whiteboard/ui/whiteboard/whiteboard";

export interface WhiteboardToolDef {
  tool: WhiteboardTool;
  label: string;
  icon: React.ReactNode;
  /** Excalidraw's own key for it, shown in the tooltip. */
  shortcut?: string;
}

/** Excalidraw's tools, in its order, with its shortcuts. */
const whiteboardTools: readonly WhiteboardToolDef[] = [
  { tool: "hand", label: "Hand", icon: <Hand />, shortcut: "H" },
  { tool: "selection", label: "Select", icon: <MousePointer2 />, shortcut: "V" },
  { tool: "rectangle", label: "Rectangle", icon: <Square />, shortcut: "R" },
  { tool: "diamond", label: "Diamond", icon: <Diamond />, shortcut: "D" },
  { tool: "ellipse", label: "Ellipse", icon: <Circle />, shortcut: "O" },
  { tool: "arrow", label: "Arrow", icon: <MoveUpRight />, shortcut: "A" },
  { tool: "line", label: "Line", icon: <Minus />, shortcut: "L" },
  { tool: "freedraw", label: "Draw", icon: <Pencil />, shortcut: "P" },
  { tool: "text", label: "Text", icon: <Type />, shortcut: "T" },
  { tool: "image", label: "Image", icon: <Image />, shortcut: "9" },
  { tool: "eraser", label: "Eraser", icon: <Eraser />, shortcut: "E" },
  { tool: "frame", label: "Frame", icon: <Frame />, shortcut: "F" },
];

/** In view mode only these stay usable. */
const VIEW_TOOLS: readonly WhiteboardTool[] = ["hand", "laser"];

export interface WhiteboardToolbarProps extends React.ComponentProps<"div"> {
  orientation?: "horizontal" | "vertical";
  asChild?: boolean;
}

function WhiteboardToolbar({ orientation = "horizontal", asChild, className, ...props }: WhiteboardToolbarProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <TooltipProvider>
      <Comp
        role="toolbar"
        aria-label="Whiteboard tools"
        aria-orientation={orientation}
        data-slot="whiteboard-toolbar"
        data-orientation={orientation}
        className={cn(
          "flex items-center gap-0.5 rounded-(--overlay-radius) border border-line surface-overlay bg-surface-overlay p-1 text-foreground shadow-(--overlay-shadow)",
          orientation === "vertical" ? "flex-col" : "max-w-full overflow-x-auto [scrollbar-width:none]",
          className,
        )}
        {...props}
      />
    </TooltipProvider>
  );
}

function WhiteboardToolbarSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="separator"
      data-slot="whiteboard-toolbar-separator"
      className={cn(
        "shrink-0 bg-line",
        "in-data-[orientation=horizontal]:mx-1 in-data-[orientation=horizontal]:h-5 in-data-[orientation=horizontal]:w-px",
        "in-data-[orientation=vertical]:my-1 in-data-[orientation=vertical]:h-px in-data-[orientation=vertical]:w-5",
        className,
      )}
      {...props}
    />
  );
}

function ToolTooltip({ label, shortcut, children }: { label: string; shortcut?: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="flex items-center gap-2">
        {label}
        {shortcut ? <kbd className="font-mono text-[0.7rem] opacity-70">{shortcut}</kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}

export interface WhiteboardToolsProps
  extends Omit<React.ComponentProps<typeof ToggleGroup>, "type" | "value" | "defaultValue" | "onValueChange"> {
  /** Defaults to every Excalidraw tool. */
  tools?: readonly WhiteboardToolDef[];
}

/** The tools as one radio group: the canvas's active tool is the checked one. */
function WhiteboardTools({
  tools = whiteboardTools,
  size = "sm",
  className,
  children,
  ...props
}: WhiteboardToolsProps) {
  const { activeTool, setTool, status, viewMode } = useWhiteboard();
  return (
    <ToggleGroup
      type="single"
      size={size}
      spacing={1}
      value={activeTool ?? ""}
      onValueChange={(value) => value && setTool(value as WhiteboardTool)}
      disabled={status !== "ready"}
      data-slot="whiteboard-tools"
      className={cn("in-data-[orientation=vertical]:flex-col", className)}
      {...props}
    >
      {children ??
        tools.map((def) => (
          <WhiteboardToolItem key={def.tool} {...def} disabled={viewMode === true && !VIEW_TOOLS.includes(def.tool)} />
        ))}
    </ToggleGroup>
  );
}

export interface WhiteboardToolItemProps
  extends Omit<React.ComponentProps<typeof ToggleGroupItem>, "value">,
    Omit<WhiteboardToolDef, "icon"> {
  icon?: React.ReactNode;
}

function WhiteboardToolItem({ tool, label, icon, shortcut, className, children, ...props }: WhiteboardToolItemProps) {
  return (
    <ToolTooltip label={label} shortcut={shortcut}>
      <ToggleGroupItem
        value={tool}
        aria-label={label}
        data-slot="whiteboard-tool"
        data-tool={tool}
        // A tooltip trigger overwrites `data-state`; `aria-checked` carries the state.
        className={cn("px-0 aria-checked:bg-accent aria-checked:text-accent-foreground", "size-8", className)}
        {...props}
      >
        {children ?? icon}
      </ToggleGroupItem>
    </ToolTooltip>
  );
}

export interface WhiteboardToolbarButtonProps extends React.ComponentProps<"button"> {
  /** The tooltip, and the accessible name of an icon-only button. */
  tooltip: string;
  shortcut?: string;
  asChild?: boolean;
}

/** An action (clear, fit, add a note): a quiet button with a tooltip. */
function WhiteboardToolbarButton({ tooltip, shortcut, asChild, className, ...props }: WhiteboardToolbarButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <ToolTooltip label={tooltip} shortcut={shortcut}>
      <Comp
        type={asChild ? undefined : "button"}
        aria-label={tooltip}
        data-slot="whiteboard-toolbar-button"
        className={cn(toggleVariants({ size: "sm" }), "size-8 px-0", className)}
        {...props}
      />
    </ToolTooltip>
  );
}

export {
  WhiteboardToolbar,
  WhiteboardToolbarButton,
  WhiteboardToolbarSeparator,
  WhiteboardToolItem,
  WhiteboardTools,
  whiteboardTools,
};
