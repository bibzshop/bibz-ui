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
import { Box, Expand, FlipVertical, Focus, Grid3x3, Rotate3d, Ruler, Scissors } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { type ModelView, sectionRange } from "@/registry/three/ui/model-viewer/model-geometry";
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

export interface ModelViewerViewsProps {
  /** The views offered, in order. Default front, top, right, iso. */
  views?: readonly ModelView[];
}

/** Preset cameras behind one button. */
function ModelViewerViews({ views = ["front", "top", "right", "iso"] }: ModelViewerViewsProps) {
  const { setView, labels } = useModelViewer();
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ModelViewerButton label={labels.views} active={open}>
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
            {labels.view[view]}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function ModelViewerFrameButton(props: Partial<ModelViewerButtonProps>) {
  const { frame, labels } = useModelViewer();
  return (
    <ModelViewerButton label={labels.frame} onClick={() => frame()} {...props}>
      <Focus />
    </ModelViewerButton>
  );
}

const OVERLAY_ICONS: Record<keyof ModelOverlays, React.ComponentType> = {
  grid: Grid3x3,
  volume: Box,
  dimensions: Ruler,
};

/** Shows or hides one overlay; hidden when the viewer has nothing to draw it with. */
function ModelViewerOverlayToggle({
  overlay,
  ...props
}: { overlay: keyof ModelOverlays } & Partial<ModelViewerButtonProps>) {
  const { overlays, setOverlays, bed, labels } = useModelViewer();
  if ((overlay === "grid" && !bed) || (overlay === "volume" && !bed?.z)) return null;
  const Icon = OVERLAY_ICONS[overlay];
  const label = labels[overlay];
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
  const { section, setSection, bounds, parts, offsets, labels } = useModelViewer();
  const empty = bounds.isEmpty();
  const range = (axis: ModelAxis) => sectionRange(parts, offsets, axis);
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
        <ModelViewerButton label={labels.section} active={!!section} disabled={empty}>
          <Scissors />
        </ModelViewerButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 space-y-3 p-3" data-slot="model-viewer-section">
        <div className="flex items-center justify-between gap-2">
          <SegmentedControl
            label={labels.sectionAxis}
            size="sm"
            options={AXIS_OPTIONS}
            value={axis}
            // Seen from the front, where the camera starts: each axis opens on the near side.
            onValueChange={(next) => setSection({ axis: next, offset: middle(next), flip: next === "y" })}
          />
          <div className="flex items-center gap-0.5">
            <ModelViewerButton
              label={labels.flipSection}
              active={!!section?.flip}
              disabled={!section}
              onClick={() => section && setSection({ ...section, flip: !section.flip })}
            >
              <FlipVertical />
            </ModelViewerButton>
            <Button variant="ghost" size="xs" disabled={!section} onClick={() => setSection(null)}>
              {labels.clearSection}
            </Button>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{labels.position}</span>
            <span className="font-mono tabular-nums">{labels.length(section?.offset ?? middle(axis))}</span>
          </div>
          <Slider
            min={min}
            max={max}
            step={step}
            value={[section?.offset ?? middle(axis)]}
            onValueChange={([offset = 0]) => setSection({ axis, offset, flip: section?.flip })}
            aria-label={labels.sectionPosition}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** The exploded view's factor, in a popover. */
function ModelViewerExplodeControl({ max = 1.5 }: { max?: number }) {
  const { explode, setExplode, parts, labels } = useModelViewer();
  const several = parts.filter((p) => p.visible !== false).length > 1;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <ModelViewerButton label={labels.explode} active={explode > 0} disabled={!several}>
          <Expand />
        </ModelViewerButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 space-y-1.5 p-3" data-slot="model-viewer-explode">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{labels.explodeAmount}</span>
          <span className="font-mono tabular-nums">{labels.factor(explode)}</span>
        </div>
        <Slider
          min={0}
          max={max}
          step={0.01}
          value={[explode]}
          onValueChange={([v = 0]) => setExplode(v)}
          aria-label={labels.explodeFactor}
        />
      </PopoverContent>
    </Popover>
  );
}

export interface ModelViewerToolbarProps extends Omit<ModelViewerPanelProps, "asChild"> {}

/** A row of tools over the viewer; with no children: views, fit, overlays, section, explode. */
function ModelViewerToolbar({ position = "top-left", className, children, ...props }: ModelViewerToolbarProps) {
  const { webgl, labels } = useModelViewer();
  if (!webgl) return null;
  return (
    <TooltipProvider delayDuration={300}>
      <ModelViewerPanel
        position={position}
        role="toolbar"
        aria-label={labels.toolbar}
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
