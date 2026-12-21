/**
 * The model viewer's toolbar, made of parts you can keep, drop or reorder:
 * views (a menu of preset cameras), fit, the three overlays (grid, build
 * volume, dimensions), the section plane and the exploded view. The section
 * and the explode factor open a small popover; nothing else takes room.
 * Parts: ModelViewerToolbar (default content when it has no children),
 * ModelViewerButton, ModelViewerToolbarSeparator, ModelViewerViews,
 * ModelViewerFrameButton, ModelViewerOverlayToggle, ModelViewerSectionControl,
 * ModelViewerExplodeControl.
 */
"use client";

import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { FlipVertical, Box, Expand, Focus, Grid3x3, Rotate3d, Ruler, Scissors } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { formatMillimetres, type ModelView } from "@/registry/three/ui/model-viewer/model-geometry";
import {
  type ModelAxis,
  type ModelOverlays,
  useModelViewer,
} from "@/registry/three/ui/model-viewer/model-viewer-context";
import { ModelViewerPanel, type ModelViewerPanelProps } from "@/registry/three/ui/model-viewer/model-viewer-panel";

export interface ModelViewerButtonProps extends React.ComponentProps<typeof Button> {
  /** The accessible name, also shown as a tooltip. */
  label: string;
  /** Pressed state (a toggle that is on, a popover's trigger while its tool is active). */
  active?: boolean;
  tooltipSide?: React.ComponentProps<typeof TooltipContent>["side"];
}

/** A ghost icon button with a tooltip. */
const ModelViewerButton = React.forwardRef<HTMLButtonElement, ModelViewerButtonProps>(function ModelViewerButton(
  { label, active, tooltipSide = "bottom", className, children, ...props },
  ref,
) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          data-slot="model-viewer-button"
          data-active={active ? "" : undefined}
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          aria-pressed={active}
          className={cn("data-active:bg-fill-selected data-active:text-fill-selected-text", className)}
          {...props}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{label}</TooltipContent>
    </Tooltip>
  );
});

function ModelViewerToolbarSeparator({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="model-viewer-toolbar-separator"
      className={cn("mx-0.5 h-5 w-px shrink-0 bg-border", className)}
      {...props}
    />
  );
}

const VIEW_LABELS: Record<ModelView, string> = {
  front: "Front",
  back: "Back",
  left: "Left",
  right: "Right",
  top: "Top",
  bottom: "Bottom",
  iso: "Iso",
};

export interface ModelViewerViewsProps {
  /** The views offered, in order. Default front, top, right, iso. */
  views?: readonly ModelView[];
}

/** Preset cameras behind one button. */
function ModelViewerViews({ views = ["front", "top", "right", "iso"] }: ModelViewerViewsProps) {
  const { setView } = useModelViewer();
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ModelViewerButton label="Views" active={open}>
          <Rotate3d />
        </ModelViewerButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-auto grid-cols-2 gap-0.5 p-1" data-slot="model-viewer-views">
        {views.map((view) => (
          <Button
            key={view}
            variant="ghost"
            size="xs"
            className="justify-start"
            onClick={() => {
              setView(view);
              setOpen(false);
            }}
          >
            {VIEW_LABELS[view]}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function ModelViewerFrameButton(props: Partial<ModelViewerButtonProps>) {
  const { frame } = useModelViewer();
  return (
    <ModelViewerButton label="Fit to content" onClick={() => frame()} {...props}>
      <Focus />
    </ModelViewerButton>
  );
}

const OVERLAYS: Record<keyof ModelOverlays, { label: string; icon: React.ComponentType }> = {
  grid: { label: "Bed grid", icon: Grid3x3 },
  volume: { label: "Build volume", icon: Box },
  dimensions: { label: "Dimensions", icon: Ruler },
};

/** Shows or hides one overlay; hidden when the viewer has nothing to draw it with. */
function ModelViewerOverlayToggle({
  overlay,
  ...props
}: { overlay: keyof ModelOverlays } & Partial<ModelViewerButtonProps>) {
  const { overlays, setOverlays, bed } = useModelViewer();
  if ((overlay === "grid" && !bed) || (overlay === "volume" && !bed?.z)) return null;
  const { label, icon: Icon } = OVERLAYS[overlay];
  const on = overlays[overlay];
  return (
    <ModelViewerButton label={label} active={on} onClick={() => setOverlays({ [overlay]: !on })} {...props}>
      <Icon />
    </ModelViewerButton>
  );
}

const AXIS_OPTIONS: { value: ModelAxis; label: string }[] = [
  { value: "x", label: "X" },
  { value: "y", label: "Y" },
  { value: "z", label: "Z" },
];

/** The section plane: axis, position and side, in a popover. Opening it cuts at the middle. */
function ModelViewerSectionControl() {
  const { section, setSection, bounds } = useModelViewer();
  const empty = bounds.isEmpty();
  const range = (axis: ModelAxis) => (empty ? [0, 1] : [bounds.min[axis], bounds.max[axis]]) as [number, number];
  const middle = (axis: ModelAxis) => {
    const [a, b] = range(axis);
    return (a + b) / 2;
  };
  const onOpenChange = (open: boolean) => {
    if (open && !section && !empty) setSection({ axis: "z", offset: middle("z") });
  };
  const axis = section?.axis ?? "z";
  const [min, max] = range(axis);
  const step = Math.max((max - min) / 400, 0.01);
  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <ModelViewerButton label="Section" active={!!section} disabled={empty}>
          <Scissors />
        </ModelViewerButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 space-y-3 p-3" data-slot="model-viewer-section">
        <div className="flex items-center justify-between gap-2">
          <SegmentedControl
            label="Section axis"
            size="sm"
            options={AXIS_OPTIONS}
            value={axis}
            onValueChange={(next) => setSection({ axis: next, offset: middle(next), flip: section?.flip })}
          />
          <div className="flex items-center gap-0.5">
            <ModelViewerButton
              label="Keep the other side"
              active={!!section?.flip}
              disabled={!section}
              onClick={() => section && setSection({ ...section, flip: !section.flip })}
            >
              <FlipVertical />
            </ModelViewerButton>
            <Button variant="ghost" size="xs" disabled={!section} onClick={() => setSection(null)}>
              Clear
            </Button>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Position</span>
            <span className="font-mono tabular-nums">{formatMillimetres(section?.offset ?? middle(axis))}</span>
          </div>
          <Slider
            min={min}
            max={max}
            step={step}
            value={[section?.offset ?? middle(axis)]}
            onValueChange={([offset = 0]) => setSection({ axis, offset, flip: section?.flip })}
            aria-label="Section position"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** The exploded view's factor, in a popover. */
function ModelViewerExplodeControl({ max = 1.5 }: { max?: number }) {
  const { explode, setExplode, parts } = useModelViewer();
  const several = parts.filter((p) => p.visible !== false).length > 1;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <ModelViewerButton label="Exploded view" active={explode > 0} disabled={!several}>
          <Expand />
        </ModelViewerButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 space-y-1.5 p-3" data-slot="model-viewer-explode">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Explode</span>
          <span className="font-mono tabular-nums">×{explode.toFixed(2)}</span>
        </div>
        <Slider
          min={0}
          max={max}
          step={0.01}
          value={[explode]}
          onValueChange={([v = 0]) => setExplode(v)}
          aria-label="Explode factor"
        />
      </PopoverContent>
    </Popover>
  );
}

export interface ModelViewerToolbarProps extends Omit<ModelViewerPanelProps, "asChild"> {}

/** A row of tools over the viewer; with no children: views, fit, overlays, section, explode. */
function ModelViewerToolbar({ position = "top-left", className, children, ...props }: ModelViewerToolbarProps) {
  const { webgl } = useModelViewer();
  if (!webgl) return null;
  return (
    <TooltipProvider delayDuration={300}>
      <ModelViewerPanel
        position={position}
        role="toolbar"
        aria-label="3D view tools"
        data-slot="model-viewer-toolbar"
        className={cn("flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-0.5 p-1", className)}
        {...props}
      >
        {children ?? (
          <>
            <ModelViewerViews />
            <ModelViewerFrameButton />
            <ModelViewerToolbarSeparator />
            <ModelViewerOverlayToggle overlay="grid" />
            <ModelViewerOverlayToggle overlay="volume" />
            <ModelViewerOverlayToggle overlay="dimensions" />
            <ModelViewerToolbarSeparator />
            <ModelViewerSectionControl />
            <ModelViewerExplodeControl />
          </>
        )}
      </ModelViewerPanel>
    </TooltipProvider>
  );
}

export {
  ModelViewerButton,
  ModelViewerExplodeControl,
  ModelViewerFrameButton,
  ModelViewerOverlayToggle,
  ModelViewerSectionControl,
  ModelViewerToolbar,
  ModelViewerToolbarSeparator,
  ModelViewerViews,
};
