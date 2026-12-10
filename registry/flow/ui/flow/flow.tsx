/**
 * Flow — a React Flow canvas (@xyflow/react) dressed in the Bibz theme: a
 * dotted sunken ground, themed edges, handles and selection, and the style's
 * tempo for every move. Import `flow.css` once (it also brings React Flow's
 * structural sheet).
 *
 * Main props: every `ReactFlow` prop, plus `background` ("dots" | "lines" |
 * "cross" | "none"), `controls` and `minimap` (show the themed overlays).
 * Children render inside the canvas, so a `FlowPanel` lands on top of it.
 * Parts: Flow, FlowControls, FlowZoomSlider, FlowMiniMap, FlowPanel.
 */
"use client";

import {
  Background,
  BackgroundVariant,
  type Edge,
  MiniMap,
  type MiniMapProps,
  type Node,
  Panel,
  type PanelProps,
  ReactFlow,
  type ReactFlowProps,
  useOptionsStore,
  useReactFlow,
  useReactFlowStoreApi,
  useViewportStore,
} from "@xyflow/react";
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Slider } from "@/registry/base/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Lock, LockOpen, Maximize, Minus, Plus } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { FlowConnectionLine } from "@/registry/flow/ui/flow/flow-edge";

export type FlowBackground = "dots" | "lines" | "cross" | "none";

export type FlowProps<N extends Node = Node, E extends Edge = Edge> = ReactFlowProps<N, E> & {
  /** The ground pattern. Default `"dots"`. */
  background?: FlowBackground;
  /** Show `FlowControls` bottom-left. */
  controls?: boolean;
  /** Show `FlowMiniMap` bottom-right. */
  minimap?: boolean;
  /** Material surface effect modifier applied to the canvas & built-in panels. */
  effect?: EffectProp;
};

const PATTERN = {
  dots: { variant: BackgroundVariant.Dots, gap: 20, size: 1.5 },
  lines: { variant: BackgroundVariant.Lines, gap: 32, size: 1 },
  cross: { variant: BackgroundVariant.Cross, gap: 32, size: 6 },
} as const;

function Flow<N extends Node = Node, E extends Edge = Edge>({
  background = "dots",
  controls = false,
  minimap = false,
  effect,
  className,
  children,
  fitViewOptions,
  proOptions,
  connectionLineComponent = FlowConnectionLine,
  ...props
}: FlowProps<N, E>) {
  const m = useMotionPreset();
  const pattern = background === "none" ? undefined : PATTERN[background];
  return (
    <ReactFlow<N, E>
      data-slot="flow"
      {...effectProps(effect)}
      className={cn("bg-surface-sunken text-foreground", effectClass(effect), className)}
      fitViewOptions={{ padding: 48, duration: m.duration.slower * 1000, ...fitViewOptions }}
      proOptions={{ hideAttribution: true, ...proOptions }}
      connectionLineComponent={connectionLineComponent}
      nodeDragThreshold={2}
      {...props}
    >
      {pattern ? <Background variant={pattern.variant} gap={pattern.gap} size={pattern.size} /> : null}
      {controls ? <FlowControls effect={effect} /> : null}
      {minimap ? <FlowMiniMap effect={effect} /> : null}
      {children}
    </ReactFlow>
  );
}

export interface FlowPanelProps extends PanelProps {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

/** A floating surface pinned to a corner or an edge of the canvas. */
function FlowPanel({ className, effect, ...props }: FlowPanelProps) {
  return (
    <Panel
      data-slot="flow-panel"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "m-3 rounded-(--card-radius) border bg-surface-floating text-sm shadow-(--card-shadow) surface-floating animate-enter",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function ControlButton({ label, children, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

export interface FlowControlsProps extends Omit<FlowPanelProps, "children"> {
  /** Show the lock that freezes dragging, connecting and selecting. Default `true`. */
  showLock?: boolean;
  /** Show the zoom readout (click it to go back to 100%). Default `true`. */
  showZoom?: boolean;
}

/** Zoom out, a live zoom readout, zoom in, fit view and lock — themed, animated. */
function FlowControls({
  position = "bottom-left",
  showLock = true,
  showZoom = true,
  className,
  ...props
}: FlowControlsProps) {
  const m = useMotionPreset();
  const { zoomIn, zoomOut, zoomTo, fitView } = useReactFlow();
  const { optionsStore } = useReactFlowStoreApi();
  const zoom = useViewportStore((s) => s.transform[2]);
  const minZoom = useOptionsStore((s) => s.minZoom);
  const maxZoom = useOptionsStore((s) => s.maxZoom);
  const interactive = useOptionsStore((s) => s.nodesDraggable || s.nodesConnectable || s.elementsSelectable);
  const duration = m.duration.slow * 1000;
  const percent = Math.round(zoom * 100);

  const toggleLock = () =>
    optionsStore.setState({
      nodesDraggable: !interactive,
      nodesConnectable: !interactive,
      elementsSelectable: !interactive,
    });

  return (
    <FlowPanel
      position={position}
      className={cn("flex items-center gap-0.5 p-1", className)}
      aria-label="Canvas controls"
      {...props}
    >
      <TooltipProvider delayDuration={300}>
        <ControlButton label="Zoom out" onClick={() => zoomOut({ duration })} disabled={zoom <= minZoom}>
          <Minus />
        </ControlButton>
        {showZoom ? (
          <button
            type="button"
            onClick={() => zoomTo(1, { duration })}
            aria-label="Reset zoom to 100%"
            className="relative h-8 w-12 overflow-hidden rounded-(--button-radius) font-mono text-xs text-muted-foreground tabular-nums press outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={percent}
                className="absolute inset-0 grid place-items-center"
                initial={{ opacity: 0, y: m.distance * 0.75 }}
                animate={{ opacity: 1, y: 0, transition: m.transition.fast }}
                exit={{ opacity: 0, y: -m.distance * 0.75, transition: m.transition.fast }}
              >
                {percent}%
              </motion.span>
            </AnimatePresence>
          </button>
        ) : null}
        <ControlButton label="Zoom in" onClick={() => zoomIn({ duration })} disabled={zoom >= maxZoom}>
          <Plus />
        </ControlButton>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
        <ControlButton label="Fit view" onClick={() => fitView({ padding: 48, duration: m.duration.slower * 1000 })}>
          <Maximize />
        </ControlButton>
        {showLock ? (
          <ControlButton
            label={interactive ? "Lock canvas" : "Unlock canvas"}
            aria-pressed={!interactive}
            onClick={toggleLock}
            className={cn(!interactive && "text-primary")}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={interactive ? "open" : "locked"}
                className="grid place-items-center"
                variants={m.variants.pop}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                {interactive ? <LockOpen /> : <Lock />}
              </motion.span>
            </AnimatePresence>
          </ControlButton>
        ) : null}
      </TooltipProvider>
    </FlowPanel>
  );
}

export interface FlowZoomSliderProps extends Omit<FlowPanelProps, "children"> {
  orientation?: "horizontal" | "vertical";
}

/** A continuous zoom slider panel with fit-view and reset-to-100% readout. */
function FlowZoomSlider({
  position = "bottom-left",
  orientation = "horizontal",
  className,
  ...props
}: FlowZoomSliderProps) {
  const m = useMotionPreset();
  const { zoomIn, zoomOut, zoomTo, fitView } = useReactFlow();
  const zoom = useViewportStore((s) => s.transform[2]);
  const minZoom = useOptionsStore((s) => s.minZoom);
  const maxZoom = useOptionsStore((s) => s.maxZoom);
  const duration = m.duration.slow * 1000;
  const percent = Math.round(zoom * 100);
  const vertical = orientation === "vertical";

  return (
    <FlowPanel
      position={position}
      className={cn("flex items-center gap-1 p-1", vertical && "flex-col", className)}
      aria-label="Zoom controls"
      {...props}
    >
      <TooltipProvider delayDuration={300}>
        <ControlButton label="Zoom out" onClick={() => zoomOut({ duration })} disabled={zoom <= minZoom}>
          <Minus />
        </ControlButton>
        <Slider
          aria-label="Zoom level"
          orientation={orientation}
          min={minZoom}
          max={maxZoom}
          step={0.01}
          value={[zoom]}
          onValueChange={(values) => {
            const next = values[0];
            if (next !== undefined) void zoomTo(next);
          }}
          className={cn(vertical ? "my-1 h-24" : "mx-1 w-28")}
        />
        <ControlButton label="Zoom in" onClick={() => zoomIn({ duration })} disabled={zoom >= maxZoom}>
          <Plus />
        </ControlButton>
        <span aria-hidden className={cn("bg-border", vertical ? "my-0.5 h-px w-5" : "mx-0.5 h-5 w-px")} />
        <button
          type="button"
          onClick={() => zoomTo(1, { duration })}
          aria-label="Reset zoom to 100%"
          className="h-8 min-w-11 rounded-(--button-radius) px-1.5 font-mono text-xs text-muted-foreground tabular-nums press outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {percent}%
        </button>
        <ControlButton label="Fit view" onClick={() => fitView({ padding: 48, duration: m.duration.slower * 1000 })}>
          <Maximize />
        </ControlButton>
      </TooltipProvider>
    </FlowPanel>
  );
}

const statusNodeColor = (node: Node): string => {
  const status = (node.data as { status?: string } | undefined)?.status;
  if (status === "running") return "var(--primary)";
  if (status === "success") return "var(--success)";
  if (status === "error") return "var(--destructive)";
  if (node.selected) return "var(--primary)";
  return "var(--line-strong)";
};

/** React Flow's minimap on a floating surface; nodes take their status tone. */
function FlowMiniMap({
  className,
  position = "bottom-right",
  nodeColor = statusNodeColor,
  effect,
  ...props
}: MiniMapProps & { effect?: EffectProp }) {
  return (
    <MiniMap
      data-slot="flow-minimap"
      data-fx-surface=""
      {...effectProps(effect)}
      position={position}
      pannable
      zoomable
      nodeBorderRadius={4}
      nodeColor={nodeColor}
      className={cn(
        "m-3! overflow-hidden rounded-(--card-radius) border bg-surface-floating shadow-(--card-shadow) animate-enter",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

export { Flow, FlowControls, FlowMiniMap, FlowPanel, FlowZoomSlider };
