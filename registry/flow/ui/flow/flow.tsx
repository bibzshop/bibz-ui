/**
 * Flow — a React Flow canvas (@xyflow/react) dressed in the active style: a
 * sunken ground with a pattern drawn in the style's lines (or in its own
 * trame), themed edges, handles and selection, and the style's tempo for
 * every move. It follows the light and dark mode of the page by itself.
 * Import `flow.css` once (it also brings React Flow's structural sheet).
 *
 * Main props: every `ReactFlow` prop, plus `background` ("dots" | "lines" |
 * "cross" | "grid" | "texture" | "none"), `backgroundGap`, `snap` (snap to a
 * grid, and line the ground up with it), `controls` and `minimap` (`true`, or
 * the overlay's props). `minZoom` defaults to 0.1 so large graphs fit.
 * Children render inside the canvas, so a `FlowPanel`
 * lands on top of it. Parts: Flow, FlowPanel, FlowControls,
 * FlowControlButton, FlowControlSeparator, FlowZoomSlider, FlowMiniMap.
 */
"use client";

import {
  Background,
  BackgroundVariant,
  type Edge,
  type FitViewOptions,
  getViewportForBounds,
  MiniMap,
  type MiniMapProps,
  type Node,
  Panel,
  type PanelProps,
  ReactFlow,
  type ReactFlowProps,
  useNodesInitialized,
  useOptionsStore,
  useReactFlow,
  useReactFlowStoreApi,
  useViewportStore,
} from "@xyflow/react";
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Slider } from "@/registry/base/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Lock, LockOpen, Maximize, Minus, Plus } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import type { EffectPattern } from "@/registry/core/lib/roles";
import { cn } from "@/registry/core/lib/utils";
import {
  FlowConnectionLine,
  FlowRolesContext,
  useFlowRoles,
  useFlowRolesProbe,
} from "@/registry/flow/ui/flow/flow-edge";

export type FlowBackground = "dots" | "lines" | "cross" | "grid" | "texture" | "none";

export type FlowProps<N extends Node = Node, E extends Edge = Edge> = ReactFlowProps<N, E> & {
  ref?: React.Ref<HTMLDivElement>;
  /** The ground pattern. `"texture"` draws the style's trame. Default `"dots"`. */
  background?: FlowBackground;
  /** Pattern spacing in flow units. Defaults to the snap step, else the pattern's own. */
  backgroundGap?: number;
  /** Snap nodes to a grid: `true` for 16, or the step. */
  snap?: boolean | number;
  /** Show `FlowControls` (bottom-left), or pass its props. */
  controls?: boolean | FlowControlsProps;
  /** Show `FlowMiniMap` (bottom-right), or pass its props. */
  minimap?: boolean | MiniMapProps;
};

const DEFAULT_GAP: Record<Exclude<FlowBackground, "none">, number> = {
  dots: 20,
  lines: 32,
  cross: 32,
  grid: 16,
  texture: 16,
};

/** A canvas narrower than this is a phone: a thinner margin, and a zoom that keeps the text legible. */
const PHONE = 480;
/** Fitting never shrinks a graph past legible text: a big graph opens readable, on its first nodes, and pans. */
const fitDefaults = (width: number): { padding: "24px" | "48px"; minZoom: number } =>
  width < PHONE ? { padding: "24px", minZoom: 0.75 } : { padding: "48px", minZoom: 0.45 };

/** Set while a first automatic layout runs: the graph stays hidden until its nodes have a place. */
const FlowPlacingContext = React.createContext<(placing: boolean) => void>(() => {});

const FitContext = React.createContext<FitViewOptions | undefined>(undefined);

/** The fit-view options of the canvas, merged with the style's tempo. */
function useFitOptions(override?: FitViewOptions): FitViewOptions {
  const m = useMotionPreset();
  const base = React.useContext(FitContext);
  return { duration: m.duration.slower * 1000, ...base, ...override };
}

export type FlowFitOptions = FitViewOptions & {
  /** The edge kept in view when the graph is too big to fit: `"start"` (default) or `"end"`, per axis. */
  anchor?: { x?: "start" | "end"; y?: "start" | "end" };
};

/**
 * Fits the graph like React Flow's `fitView`, but a graph too big for its legible minimum
 * opens on its first nodes and pans from there, instead of on its middle with both ends cut.
 */
function useFlowFit() {
  const { fitView, getNodes, getNodesBounds, setViewport } = useReactFlow();
  const { viewportStore, optionsStore } = useReactFlowStoreApi();
  return React.useCallback(
    ({ anchor, ...given }: FlowFitOptions = {}) => {
      const { width, height } = viewportStore.getState();
      const options = { ...fitDefaults(width), ...given };
      const nodes = getNodes().filter((n) => !n.hidden);
      if (options.nodes || !width || !height || nodes.length === 0) return fitView(options);
      const limits = optionsStore.getState();
      const bounds = getNodesBounds(nodes);
      const minZoom = Math.max(options.minZoom, limits.minZoom);
      const maxZoom = Math.min(options.maxZoom ?? limits.maxZoom, limits.maxZoom);
      const view = getViewportForBounds(bounds, width, height, minZoom, maxZoom, options.padding);
      const place = (at: number, from: number, size: number, room: number, side: "start" | "end" = "start") => {
        const span = size * view.zoom;
        const edge = 24;
        if (span <= room) return at;
        return side === "start" ? edge - from * view.zoom : room - edge - span - from * view.zoom;
      };
      return setViewport(
        {
          zoom: view.zoom,
          x: place(view.x, bounds.x, bounds.width, width, anchor?.x),
          y: place(view.y, bounds.y, bounds.height, height, anchor?.y),
        },
        { duration: options.duration },
      );
    },
    [fitView, getNodes, getNodesBounds, setViewport, viewportStore, optionsStore],
  );
}

/** The first fit of a `fitView` canvas, once its nodes are measured. */
function FlowInitialFit({ options }: { options?: FitViewOptions }) {
  const fitNow = useFlowFit();
  const ready = useNodesInitialized();
  const done = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    void fitNow({ ...options, duration: 0 });
  }, [ready, fitNow, options]);
  return null;
}

function Flow<N extends Node = Node, E extends Edge = Edge>({
  ref,
  background = "dots",
  backgroundGap,
  snap,
  controls = false,
  minimap = false,
  className,
  children,
  fitViewOptions,
  proOptions,
  snapGrid,
  snapToGrid,
  minZoom = 0.1,
  connectionLineComponent = FlowConnectionLine,
  ...props
}: FlowProps<N, E>) {
  const m = useMotionPreset();
  const container = React.useRef<HTMLDivElement | null>(null);
  const [placing, setPlacing] = React.useState(false);
  const roles = useFlowRolesProbe(container);
  const step = snap === true ? 16 : typeof snap === "number" ? snap : undefined;
  const gap = backgroundGap ?? step ?? (background === "none" ? 0 : DEFAULT_GAP[background]);

  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      container.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  return (
    <FlowRolesContext value={roles}>
      <FitContext value={fitViewOptions}>
        <ReactFlow<N, E>
          ref={setRef}
          data-slot="flow"
          data-background={background}
          data-placing={placing || undefined}
          className={cn("bg-surface-sunken surface-sunken text-foreground", className)}
          fitViewOptions={{ duration: m.duration.slower * 1000, ...fitDefaults(PHONE), ...fitViewOptions }}
          proOptions={{ hideAttribution: true, ...proOptions }}
          connectionLineComponent={connectionLineComponent}
          snapToGrid={snapToGrid ?? step !== undefined}
          snapGrid={snapGrid ?? (step ? [step, step] : undefined)}
          minZoom={minZoom}
          nodeDragThreshold={2}
          {...props}
        >
          <FlowGround pattern={background} gap={gap} trame={roles.trame} />
          {controls ? <FlowControls {...(controls === true ? {} : controls)} /> : null}
          {minimap ? <FlowMiniMap {...(minimap === true ? {} : minimap)} /> : null}
          {props.fitView ? <FlowInitialFit options={fitViewOptions} /> : null}
          <FlowPlacingContext value={setPlacing}>{children}</FlowPlacingContext>
        </ReactFlow>
      </FitContext>
    </FlowRolesContext>
  );
}

/* ── the ground ─────────────────────────────────────────────────────────── */

function FlowGround({ pattern, gap, trame }: { pattern: FlowBackground; gap: number; trame: EffectPattern }) {
  switch (pattern) {
    case "none":
      return null;
    case "texture":
      return <FlowTexture gap={gap} trame={trame} />;
    case "grid":
      return (
        <>
          <Background id="minor" variant={BackgroundVariant.Lines} gap={gap} className="flow-ground-minor" />
          <Background id="major" variant={BackgroundVariant.Lines} gap={gap * 5} className="flow-ground-major" />
        </>
      );
    case "lines":
      return <Background variant={BackgroundVariant.Lines} gap={gap} />;
    case "cross":
      return <Background variant={BackgroundVariant.Cross} gap={gap} size={6} />;
    default:
      return <Background variant={BackgroundVariant.Dots} gap={gap} size={1.5} />;
  }
}

/** The style's trame as a ground that pans and zooms with the canvas. */
function FlowTexture({ gap, trame }: { gap: number; trame: EffectPattern }) {
  const id = `flow-texture-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [tx, ty, zoom] = useViewportStore((s) => s.transform);
  // LED panels light one cell in four, so their tile is two cells wide.
  const cell = gap * zoom;
  const tile = trame === "led" ? cell * 2 : cell;
  const half = cell / 2;
  const dot = Math.max(0.6, zoom * 1.1);

  return (
    <svg aria-hidden data-slot="flow-texture" data-trame={trame} className="react-flow__background flow-texture">
      <pattern
        id={id}
        x={tx % tile}
        y={ty % tile}
        width={tile}
        height={tile}
        patternUnits="userSpaceOnUse"
        patternTransform={`translate(-${half},-${half})`}
      >
        {trame === "block" ? (
          <>
            <rect x={half - dot} y={half - dot} width={dot * 2} height={dot * 2} />
            <rect x={-dot} y={-dot} width={dot * 2} height={dot * 2} data-dim="" />
          </>
        ) : trame === "ascii" ? (
          <text
            x={half}
            y={half}
            fontSize={Math.max(6, gap * 0.6 * zoom)}
            textAnchor="middle"
            dominantBaseline="central"
          >
            +
          </text>
        ) : trame === "led" ? (
          <>
            <circle cx={half} cy={half} r={dot * 1.3} />
            <circle cx={half + cell} cy={half} r={dot * 1.3} data-dim="" />
            <circle cx={half} cy={half + cell} r={dot * 1.3} data-dim="" />
            <circle cx={half + cell} cy={half + cell} r={dot * 1.3} data-dim="" />
          </>
        ) : (
          <circle cx={half} cy={half} r={dot} />
        )}
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/* ── panels ─────────────────────────────────────────────────────────────── */

const panelVariants = cva("m-3 text-sm animate-enter", {
  variants: {
    variant: {
      // The corner of a bar 40px tall at most, and its keys nested inside it.
      floating:
        "rounded-[min(var(--overlay-radius),1.375rem)] border bg-popover shadow-(--overlay-shadow) surface-overlay [--button-radius:max(0px,calc(min(var(--overlay-radius),1.375rem)-5px))]",
      raised: "rounded-(--card-radius) border bg-card shadow-(--card-shadow) surface-card",
      plain: "",
    },
  },
  defaultVariants: { variant: "floating" },
});

export type FlowPanelProps = PanelProps & VariantProps<typeof panelVariants>;

/** A surface pinned to a corner or an edge of the canvas: a menu-level overlay by default, or a card. */
function FlowPanel({ className, variant, ...props }: FlowPanelProps) {
  return (
    <Panel
      data-slot="flow-panel"
      data-variant={variant ?? "floating"}
      className={cn(panelVariants({ variant }), className)}
      {...props}
    />
  );
}

/* ── controls ───────────────────────────────────────────────────────────── */

export type FlowControlButtonProps = React.ComponentProps<typeof Button> & {
  /** The accessible name, also shown as a tooltip. */
  label: string;
  tooltipSide?: React.ComponentProps<typeof TooltipContent>["side"];
};

/** A ghost icon button with a tooltip, for `FlowControls` or any panel; it brings its own tooltip provider. */
function FlowControlButton({ label, tooltipSide = "top", children, ...props }: FlowControlButtonProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button data-slot="flow-control-button" variant="ghost" size="icon-sm" aria-label={label} {...props}>
            {children}
          </Button>
        </TooltipTrigger>
        <TooltipContent side={tooltipSide}>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function FlowControlSeparator({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="flow-control-separator"
      className={cn(
        "shrink-0 bg-line",
        "group-data-[orientation=horizontal]/controls:mx-1.5 group-data-[orientation=horizontal]/controls:h-4 group-data-[orientation=horizontal]/controls:w-px",
        "group-data-[orientation=vertical]/controls:my-1.5 group-data-[orientation=vertical]/controls:h-px group-data-[orientation=vertical]/controls:w-4",
        className,
      )}
      {...props}
    />
  );
}

export interface FlowControlsProps extends Omit<PanelProps, "children">, VariantProps<typeof panelVariants> {
  orientation?: "horizontal" | "vertical";
  /** Show the lock that freezes dragging, connecting and selecting. Default `true`. */
  showLock?: boolean;
  /** Show the zoom readout (click it to go back to 100%). Default `true`. */
  showZoom?: boolean;
  /** Show the fit-view button. Default `true`. */
  showFitView?: boolean;
  /** Overrides the canvas's fit-view options for the fit button. */
  fitViewOptions?: FitViewOptions;
  /** Extra buttons (`FlowControlButton`), after the built-in ones. */
  children?: React.ReactNode;
}

const sideOf = (position: PanelProps["position"], vertical: boolean) =>
  vertical
    ? String(position).includes("right")
      ? "left"
      : "right"
    : String(position).startsWith("top")
      ? "bottom"
      : "top";

/** Zoom out, a live zoom readout, zoom in, fit view and lock — themed, animated. */
function FlowControls({
  position = "bottom-left",
  orientation = "horizontal",
  variant,
  showLock = true,
  showZoom = true,
  showFitView = true,
  fitViewOptions,
  className,
  children,
  ...props
}: FlowControlsProps) {
  const m = useMotionPreset();
  const fit = useFitOptions(fitViewOptions);
  const { zoomIn, zoomOut, zoomTo } = useReactFlow();
  const fitGraph = useFlowFit();
  const { optionsStore } = useReactFlowStoreApi();
  const zoom = useViewportStore((s) => s.transform[2]);
  const minZoom = useOptionsStore((s) => s.minZoom);
  const maxZoom = useOptionsStore((s) => s.maxZoom);
  const interactive = useOptionsStore((s) => s.nodesDraggable || s.nodesConnectable || s.elementsSelectable);
  const duration = m.duration.slow * 1000;
  const percent = Math.round(zoom * 100);
  const vertical = orientation === "vertical";
  const side = sideOf(position, vertical);

  const zoomInButton = (
    <FlowControlButton
      label="Zoom in"
      tooltipSide={side}
      onClick={() => zoomIn({ duration })}
      disabled={zoom >= maxZoom}
    >
      <Plus />
    </FlowControlButton>
  );
  const zoomOutButton = (
    <FlowControlButton
      label="Zoom out"
      tooltipSide={side}
      onClick={() => zoomOut({ duration })}
      disabled={zoom <= minZoom}
    >
      <Minus />
    </FlowControlButton>
  );

  const toggleLock = () =>
    optionsStore.setState({
      nodesDraggable: !interactive,
      nodesConnectable: !interactive,
      elementsSelectable: !interactive,
    });

  return (
    <FlowPanel
      position={position}
      variant={variant}
      data-orientation={orientation}
      className={cn("group/controls flex items-center gap-0.5 p-1", vertical && "flex-col", className)}
      aria-label="Canvas controls"
      {...props}
    >
      <TooltipProvider delayDuration={300}>
        {vertical ? zoomInButton : zoomOutButton}
        {showZoom ? (
          <button
            type="button"
            onClick={() => zoomTo(1, { duration })}
            aria-label={`Zoom ${percent}%, reset to 100%`}
            className={cn(
              "h-8 rounded-(--button-radius) font-mono text-xs text-muted-foreground tabular-nums press outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
              vertical ? "w-8 text-2xs" : "w-12",
            )}
          >
            {percent}%
          </button>
        ) : null}
        {vertical ? zoomOutButton : zoomInButton}
        {showFitView || showLock || children ? <FlowControlSeparator /> : null}
        {showFitView ? (
          <FlowControlButton label="Fit view" tooltipSide={side} onClick={() => fitGraph(fit)}>
            <Maximize />
          </FlowControlButton>
        ) : null}
        {showLock ? (
          <FlowControlButton
            label={interactive ? "Lock canvas" : "Unlock canvas"}
            tooltipSide={side}
            aria-pressed={!interactive}
            onClick={toggleLock}
            className={cn(!interactive && "text-(--primary-ink)")}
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
          </FlowControlButton>
        ) : null}
        {children}
      </TooltipProvider>
    </FlowPanel>
  );
}

export interface FlowZoomSliderProps extends Omit<PanelProps, "children">, VariantProps<typeof panelVariants> {
  orientation?: "horizontal" | "vertical";
  fitViewOptions?: FitViewOptions;
}

/** A continuous zoom slider panel with fit-view and reset-to-100% readout. */
function FlowZoomSlider({
  position = "bottom-left",
  orientation = "horizontal",
  variant,
  fitViewOptions,
  className,
  ...props
}: FlowZoomSliderProps) {
  const m = useMotionPreset();
  const fit = useFitOptions(fitViewOptions);
  const { zoomIn, zoomOut, zoomTo } = useReactFlow();
  const fitGraph = useFlowFit();
  const zoom = useViewportStore((s) => s.transform[2]);
  const minZoom = useOptionsStore((s) => s.minZoom);
  const maxZoom = useOptionsStore((s) => s.maxZoom);
  const duration = m.duration.slow * 1000;
  const percent = Math.round(zoom * 100);
  const vertical = orientation === "vertical";
  const side = sideOf(position, vertical);
  const zoomInButton = (
    <FlowControlButton
      label="Zoom in"
      tooltipSide={side}
      onClick={() => zoomIn({ duration })}
      disabled={zoom >= maxZoom}
    >
      <Plus />
    </FlowControlButton>
  );
  const zoomOutButton = (
    <FlowControlButton
      label="Zoom out"
      tooltipSide={side}
      onClick={() => zoomOut({ duration })}
      disabled={zoom <= minZoom}
    >
      <Minus />
    </FlowControlButton>
  );

  return (
    <FlowPanel
      position={position}
      variant={variant}
      data-orientation={orientation}
      className={cn("group/controls flex items-center gap-1 p-1", vertical && "flex-col", className)}
      aria-label="Zoom controls"
      {...props}
    >
      <TooltipProvider delayDuration={300}>
        {vertical ? zoomInButton : zoomOutButton}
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
        {vertical ? zoomOutButton : zoomInButton}
        <FlowControlSeparator />
        <button
          type="button"
          onClick={() => zoomTo(1, { duration })}
          aria-label={`Zoom ${percent}%, reset to 100%`}
          className="h-8 min-w-11 rounded-(--button-radius) px-1.5 font-mono text-xs text-muted-foreground tabular-nums press outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {percent}%
        </button>
        <FlowControlButton label="Fit view" tooltipSide={side} onClick={() => fitGraph(fit)}>
          <Maximize />
        </FlowControlButton>
      </TooltipProvider>
    </FlowPanel>
  );
}

/* ── minimap ────────────────────────────────────────────────────────────── */

const MINIMAP_TONE: Record<string, string> = {
  running: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  error: "var(--destructive)",
  disabled: "var(--line-subtle)",
};

const statusNodeColor = (node: Node): string => {
  const status = (node.data as { status?: string } | undefined)?.status;
  if (status && MINIMAP_TONE[status]) return MINIMAP_TONE[status];
  if (node.selected) return "var(--primary)";
  return "var(--flow-map-node)";
};

/** React Flow's minimap on an overlay surface; nodes take their status tone and the style's corner. */
function FlowMiniMap({
  className,
  position = "bottom-right",
  nodeColor = statusNodeColor,
  nodeBorderRadius,
  style,
  ...props
}: MiniMapProps) {
  const roles = useFlowRoles();
  return (
    <MiniMap
      data-slot="flow-minimap"
      position={position}
      pannable
      zoomable
      nodeBorderRadius={nodeBorderRadius ?? roles.radius}
      nodeColor={nodeColor}
      nodeStrokeColor="transparent"
      // The view's frame is a hint, not a second border around the map.
      maskStrokeColor="color-mix(in oklab, var(--primary) 65%, transparent)"
      maskStrokeWidth={1}
      style={{ width: 168, height: 112, ...style }}
      className={cn(
        "m-3! max-sm:hidden overflow-hidden rounded-[min(var(--overlay-radius),1rem)] border bg-popover shadow-(--overlay-shadow) surface-overlay animate-enter",
        className,
      )}
      {...props}
    />
  );
}

export {
  Flow,
  FlowControlButton,
  FlowControlSeparator,
  FlowControls,
  FlowMiniMap,
  FlowPanel,
  FlowPlacingContext,
  FlowZoomSlider,
  useFitOptions,
  useFlowFit,
};
