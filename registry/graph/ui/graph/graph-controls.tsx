/**
 * Graph controls — zoom out, zoom in, fit, fullscreen, and the layout of the
 * surrounding `Graph` (play/pause ForceAtlas2, switch layout) when it has a
 * `GraphLayout`. A themed panel of ghost icon buttons with tooltips; the
 * camera moves with the style's tempo.
 *
 * Main props: `position`, `variant` and `orientation` of the panel;
 * `showZoom`, `showFit`, `showFullscreen`, `showLayout`; children are extra
 * buttons (`GraphControlButton`). Parts: GraphControls, GraphControlButton,
 * GraphControlSeparator.
 */
"use client";

import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import {
  Boxes,
  Circle,
  Maximize,
  Minimize,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  Scan,
  Shuffle,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { GraphPanel, type GraphPanelProps, type GraphLayoutType, useGraph } from "@/registry/graph/ui/graph/graph";

export type GraphControlButtonProps = React.ComponentProps<typeof Button> & {
  /** The accessible name, also shown as a tooltip. */
  label: string;
  tooltipSide?: React.ComponentProps<typeof TooltipContent>["side"];
};

/** A ghost icon button with a tooltip, for `GraphControls` or any `GraphPanel`. */
function GraphControlButton({ label, tooltipSide = "top", children, ...props }: GraphControlButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button data-slot="graph-control-button" variant="ghost" size="icon-sm" aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{label}</TooltipContent>
    </Tooltip>
  );
}

function GraphControlSeparator({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="graph-control-separator"
      className={cn(
        "shrink-0 bg-border",
        "group-data-[orientation=horizontal]/controls:mx-0.5 group-data-[orientation=horizontal]/controls:h-5 group-data-[orientation=horizontal]/controls:w-px",
        "group-data-[orientation=vertical]/controls:my-0.5 group-data-[orientation=vertical]/controls:h-px group-data-[orientation=vertical]/controls:w-5",
        className,
      )}
      {...props}
    />
  );
}

const LAYOUTS: Record<GraphLayoutType, { label: string; icon: React.ComponentType }> = {
  force: { label: "Force layout", icon: Orbit },
  circular: { label: "Circular layout", icon: Circle },
  circlepack: { label: "Packed by group", icon: Boxes },
  random: { label: "Random layout", icon: Shuffle },
};

export interface GraphControlsProps extends Omit<GraphPanelProps, "children" | "asChild"> {
  orientation?: "horizontal" | "vertical";
  showZoom?: boolean;
  showFit?: boolean;
  showFullscreen?: boolean;
  /** Play/pause and the layout switch, when the graph has a `GraphLayout`. Default `true`. */
  showLayout?: boolean;
  children?: React.ReactNode;
}

function useFullscreen(root: React.RefObject<HTMLElement | null>) {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const sync = () => setOn(!!root.current && document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [root]);
  const toggle = React.useCallback(() => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement === el) void document.exitFullscreen?.();
    else void el.requestFullscreen?.();
  }, [root]);
  return [on, toggle] as const;
}

/** Zoom, fit, fullscreen and layout for the surrounding `Graph`. */
function GraphControls({
  position = "bottom-left",
  orientation = "horizontal",
  showZoom = true,
  showFit = true,
  showFullscreen = true,
  showLayout = true,
  className,
  children,
  ...props
}: GraphControlsProps) {
  const { renderer, root, layout } = useGraph();
  const m = useMotionPreset();
  const [fullscreen, toggleFullscreen] = useFullscreen(root);
  const duration = m.reduced ? 0 : m.duration.base * 1000;
  const vertical = orientation === "vertical";
  const side = vertical
    ? String(position).includes("right")
      ? "left"
      : "right"
    : String(position).startsWith("top")
      ? "bottom"
      : "top";
  const camera = renderer?.getCamera();
  const canFullscreen = typeof document !== "undefined" && !!document.fullscreenEnabled;

  return (
    <GraphPanel
      position={position}
      data-orientation={orientation}
      role="toolbar"
      aria-label="Graph controls"
      aria-orientation={orientation}
      className={cn("group/controls flex items-center gap-0.5 p-1", vertical && "flex-col", className)}
      {...props}
    >
      <TooltipProvider delayDuration={300}>
        {showZoom ? (
          <>
            <GraphControlButton
              label="Zoom out"
              tooltipSide={side}
              disabled={!camera}
              onClick={() => void camera?.zoomOut({ duration })}
            >
              <Minus />
            </GraphControlButton>
            <GraphControlButton
              label="Zoom in"
              tooltipSide={side}
              disabled={!camera}
              onClick={() => void camera?.zoomIn({ duration })}
            >
              <Plus />
            </GraphControlButton>
          </>
        ) : null}
        {showFit ? (
          <GraphControlButton
            label="Fit to view"
            tooltipSide={side}
            disabled={!camera}
            onClick={() => void camera?.reset({ duration })}
          >
            <Scan />
          </GraphControlButton>
        ) : null}
        {showFullscreen && canFullscreen ? (
          <GraphControlButton
            label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            tooltipSide={side}
            aria-pressed={fullscreen}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <Minimize /> : <Maximize />}
          </GraphControlButton>
        ) : null}
        {showLayout && layout ? (
          <>
            <GraphControlSeparator />
            {layout.type === "force" ? (
              <GraphControlButton
                label={layout.running ? "Pause layout" : "Run layout"}
                tooltipSide={side}
                aria-pressed={layout.running}
                onClick={layout.running ? layout.stop : layout.start}
              >
                {layout.running ? <Pause /> : <Play />}
              </GraphControlButton>
            ) : null}
            {layout.types.length > 1
              ? layout.types.map((type) => {
                  const { label, icon: Icon } = LAYOUTS[type];
                  const active = layout.type === type;
                  return (
                    <GraphControlButton
                      key={type}
                      label={label}
                      tooltipSide={side}
                      aria-pressed={active}
                      data-active={active || undefined}
                      className="data-active:bg-accent data-active:text-accent-foreground"
                      onClick={() => layout.setType(type)}
                    >
                      <Icon />
                    </GraphControlButton>
                  );
                })
              : null}
          </>
        ) : null}
        {children ? (
          <>
            <GraphControlSeparator />
            {children}
          </>
        ) : null}
      </TooltipProvider>
    </GraphPanel>
  );
}

export { GraphControlButton, GraphControlSeparator, GraphControls };
