"use client";

import type { AppState } from "@excalidraw/excalidraw/types";
import * as React from "react";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Kbd } from "@/registry/base/ui/kbd";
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
 * tooltip and shortcut), WhiteboardToolbarButton (an action), WhiteboardToolbarSeparator,
 * WhiteboardStrokeColors (`colors`) and WhiteboardStrokeWidths (`widths`): what the pen
 * draws with, and what the selected shapes wear.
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
          "flex items-center gap-0.5 rounded-[min(var(--overlay-radius),1.375rem)] border border-line surface-overlay bg-surface-overlay p-1 text-foreground shadow-(--overlay-shadow)",
          // Its keys are nested: their corner is the bar's, less the padding between the two.
          "[--button-radius:max(0px,calc(min(var(--overlay-radius),1.375rem)-5px))]",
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
        "in-data-[orientation=horizontal]:mx-1.5 in-data-[orientation=horizontal]:h-4 in-data-[orientation=horizontal]:w-px",
        "in-data-[orientation=vertical]:my-1.5 in-data-[orientation=vertical]:h-px in-data-[orientation=vertical]:w-4",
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
        {shortcut ? <Kbd>{shortcut}</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}

export interface WhiteboardToolsProps
  extends Omit<React.ComponentProps<typeof ToggleGroup>, "type" | "value" | "defaultValue" | "onValueChange"> {
  /** Defaults to every Excalidraw tool. */
  tools?: readonly WhiteboardToolDef[];
}

/**
 * The mark that travels to the chosen key. A tooltip trigger overwrites `data-state`:
 * `aria-checked` carries the choice.
 */
function TravellingMark() {
  return (
    <SelectionMark
      active='[aria-checked="true"]'
      watch={["aria-checked"]}
      className="rounded-(--button-radius) bg-selected"
    />
  );
}

/** A key over the mark: it takes the mark's own colour only until the mark is placed. */
const markedItem =
  "z-10 shrink-0 px-0 aria-checked:bg-transparent! aria-checked:text-selected-foreground! not-in-data-indicator:aria-checked:bg-selected!";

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
      className={cn("gap-0.5 in-data-[orientation=vertical]:flex-col", className)}
      {...props}
    >
      <TravellingMark />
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
        className={cn(markedItem, "size-8", className)}
        {...props}
      >
        {children ?? icon}
      </ToggleGroupItem>
    </ToolTooltip>
  );
}

type StrokeKey = "strokeColor" | "strokeWidth";
const CURRENT = { strokeColor: "currentItemStrokeColor", strokeWidth: "currentItemStrokeWidth" } as const;

/**
 * What the canvas draws with, or what the whole selection wears; `undefined` when it is mixed.
 * The canvas reports every pointer move: the state is one plain value, so React only renders
 * when that value changes.
 */
function useStroke<Value extends string | number>(key: StrokeKey) {
  const { api, module } = useWhiteboard();
  const [value, setValue] = React.useState<Value | undefined>();

  React.useEffect(() => {
    if (!api) return;
    const read = () => {
      const state = api.getAppState();
      const ids = state.selectedElementIds;
      let next = state[CURRENT[key]] as string | number as Value | undefined;
      if (Object.keys(ids).length) {
        const worn = new Set(
          api.getSceneElements().flatMap((el) => (ids[el.id] ? [el[key] as string | number as Value] : [])),
        );
        if (worn.size) next = worn.size === 1 ? [...worn][0] : undefined;
      }
      setValue(() => next);
    };
    read();
    return api.onChange(read);
  }, [api, key]);

  const set = React.useCallback(
    (next: Value) => {
      if (!api || !module) return;
      const ids = api.getAppState().selectedElementIds;
      const chosen = (id: string | null | undefined) => id != null && ids[id];
      const elements = api.getSceneElementsIncludingDeleted();
      const touched = elements.some((el) => chosen(el.id));
      api.updateScene({
        // A shape's label follows its shape, as in Excalidraw.
        elements: touched
          ? elements.map((el) =>
              chosen(el.id) || (key === "strokeColor" && el.type === "text" && chosen(el.containerId))
                ? module.newElementWith(el, { [key]: next })
                : el,
            )
          : undefined,
        appState: { [CURRENT[key]]: next } as unknown as Pick<AppState, (typeof CURRENT)[StrokeKey]>,
        captureUpdate: touched ? module.CaptureUpdateAction.IMMEDIATELY : module.CaptureUpdateAction.NEVER,
      });
    },
    [api, module, key],
  );
  return [value, set] as const;
}

export interface WhiteboardStrokeColor {
  /** The colour as the drawing stores it; the dark board shows it as Excalidraw draws it there. */
  value: string;
  label: string;
}

/** Excalidraw's own first five: drawing content, kept in the file, not a colour of the interface. */
const whiteboardStrokeColors: readonly WhiteboardStrokeColor[] = [
  { value: "#1e1e1e", label: "Ink" },
  { value: "#e03131", label: "Red" },
  { value: "#2f9e44", label: "Green" },
  { value: "#1971c2", label: "Blue" },
  { value: "#f08c00", label: "Orange" },
];

type StrokeGroupProps = Omit<
  React.ComponentProps<typeof ToggleGroup>,
  "type" | "value" | "defaultValue" | "onValueChange"
>;

export interface WhiteboardStrokeColorsProps extends StrokeGroupProps {
  colors?: readonly WhiteboardStrokeColor[];
}

/** The stroke colour, as swatches: of the next shape, and of the selected ones. */
function WhiteboardStrokeColors({ colors = whiteboardStrokeColors, className, ...props }: WhiteboardStrokeColorsProps) {
  const { status, viewMode, dark } = useWhiteboard();
  const [value, setValue] = useStroke<string>("strokeColor");
  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={1}
      aria-label="Stroke color"
      value={value ?? ""}
      onValueChange={(next) => next && setValue(next)}
      disabled={status !== "ready" || viewMode === true}
      data-slot="whiteboard-stroke-colors"
      className={cn("gap-0 in-data-[orientation=vertical]:flex-col", className)}
      {...props}
    >
      <TravellingMark />
      {colors.map((color) => (
        <ToolTooltip key={color.value} label={color.label}>
          <ToggleGroupItem
            value={color.value}
            aria-label={color.label}
            data-slot="whiteboard-stroke-color"
            className={cn(markedItem, "group/swatch size-8 min-w-0 sm:size-7")}
          >
            <span
              aria-hidden
              // On its mark the swatch keeps a ring of the bar: orange on an orange mark is still a swatch.
              className="ring-surface-overlay group-aria-checked/swatch:ring-2 size-3.5 rounded-full bg-(--swatch) inset-ring inset-ring-foreground/15"
              style={
                {
                  "--swatch": color.value,
                  // The filter Excalidraw puts on its dark canvas: the swatch shows what will be drawn.
                  filter: dark ? "invert(93%) hue-rotate(180deg)" : undefined,
                } as React.CSSProperties
              }
            />
          </ToggleGroupItem>
        </ToolTooltip>
      ))}
    </ToggleGroup>
  );
}

export interface WhiteboardStrokeWidth {
  value: number;
  label: string;
}

/** Excalidraw's three pens. */
const whiteboardStrokeWidths: readonly WhiteboardStrokeWidth[] = [
  { value: 1, label: "Thin" },
  { value: 2, label: "Bold" },
  { value: 4, label: "Extra bold" },
];

export interface WhiteboardStrokeWidthsProps extends StrokeGroupProps {
  widths?: readonly WhiteboardStrokeWidth[];
}

/** The stroke width, each shown at its own weight. */
function WhiteboardStrokeWidths({ widths = whiteboardStrokeWidths, className, ...props }: WhiteboardStrokeWidthsProps) {
  const { status, viewMode } = useWhiteboard();
  const [value, setValue] = useStroke<number>("strokeWidth");
  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={1}
      aria-label="Stroke width"
      value={value === undefined ? "" : String(value)}
      onValueChange={(next) => next && setValue(Number(next))}
      disabled={status !== "ready" || viewMode === true}
      data-slot="whiteboard-stroke-widths"
      className={cn("gap-0 in-data-[orientation=vertical]:flex-col", className)}
      {...props}
    >
      <TravellingMark />
      {widths.map((width) => (
        <ToolTooltip key={width.value} label={width.label}>
          <ToggleGroupItem
            value={String(width.value)}
            aria-label={width.label}
            data-slot="whiteboard-stroke-width"
            className={cn(markedItem, "size-8 min-w-0 sm:size-7")}
          >
            <span aria-hidden className="w-3.5 rounded-full bg-current" style={{ height: width.value }} />
          </ToggleGroupItem>
        </ToolTooltip>
      ))}
    </ToggleGroup>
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
        className={cn(toggleVariants({ size: "sm" }), "size-8 shrink-0 px-0", className)}
        {...props}
      />
    </ToolTooltip>
  );
}

export {
  WhiteboardStrokeColors,
  WhiteboardStrokeWidths,
  WhiteboardToolbar,
  WhiteboardToolbarButton,
  WhiteboardToolbarSeparator,
  WhiteboardToolItem,
  WhiteboardTools,
  whiteboardStrokeColors,
  whiteboardStrokeWidths,
  whiteboardTools,
};
