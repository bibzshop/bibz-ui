/**
 * Graph — a network graph on Sigma.js (WebGL) and graphology, dressed in the
 * active style: nodes wear the categorical roles (`--cat-1…8`, then
 * `--cat-other`), edges and labels the text and line roles, the hover halo
 * the overlay surface; every colour is re-read when the mode, the style or
 * the palette changes. Client-only and lazy: until WebGL is up (and for good
 * in a test DOM or without WebGL) it draws a static SVG of the same graph.
 *
 * Main props: `graph` (a graphology instance) or `nodes` + `edges`;
 * `colorBy` (the node attribute the colours and the legend follow, default
 * `"category"`); `nodeSize` (`{ by: "degree" | <attribute> }` or px) and
 * `edgeSize` (`{ by: "weight" }` or px); `highlight` (`"neighbors"` dims the
 * rest around the hovered or selected node); `labels`; `selected` /
 * `onSelectedChange`. Children render over the canvas: `GraphPanel`,
 * `GraphControls`, `GraphLegend`, `GraphSearch`, `GraphTooltip`,
 * `GraphNodeDetails`, `GraphMinimap`, `GraphLayout`.
 * Parts: Graph, GraphPanel; hooks: useGraph, useGraphEvent.
 */
"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { Attributes, AttributeUpdatePayload } from "graphology-types";
import * as React from "react";
import type Sigma from "sigma";
import type { SigmaEvents } from "sigma/types";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";
import {
  categoriesOf,
  categorySlot,
  edgeSizer,
  ensurePositions,
  type GraphEdgeInput,
  type GraphEdgeSizeMapping,
  type GraphInstance,
  type GraphNodeInput,
  type GraphSizeMapping,
  nodeSizes,
  toGraph,
} from "@/registry/graph/ui/graph/graph-model";
import { GraphStatic } from "@/registry/graph/ui/graph/graph-static";
import {
  FALLBACK_THEME,
  type GraphTheme,
  readGraphTheme,
  watchGraphTheme,
} from "@/registry/graph/ui/graph/graph-theme";

export * from "@/registry/graph/ui/graph/graph-model";

/* ── context ─────────────────────────────────────────────────────────────── */

type NodeState = { isSelected: boolean; mappedSize: number };
type EdgeState = { isFocused: boolean };
type StageState = { focused: boolean };

export type GraphRenderer = Sigma<Attributes, Attributes, Attributes, NodeState, EdgeState, StageState>;

export type GraphLayoutType = "force" | "circular" | "random" | "circlepack";

/** What `GraphLayout` exposes, so `GraphControls` can drive it. */
export interface GraphLayoutHandle {
  type: GraphLayoutType;
  types: readonly GraphLayoutType[];
  running: boolean;
  setType: (type: GraphLayoutType) => void;
  start: () => void;
  stop: () => void;
}

export interface GraphHover {
  node: string;
  /** Node centre, px from the graph's top-left corner. */
  x: number;
  y: number;
}

export interface GraphContextValue {
  graph: GraphInstance;
  /** The WebGL renderer, once it is up; `null` while the static fallback shows. */
  renderer: GraphRenderer | null;
  root: React.RefObject<HTMLDivElement | null>;
  colorBy: string;
  /** Distinct `colorBy` values, slot order. */
  categories: readonly string[];
  /** `var(--cat-n)` for a category, for DOM parts (legend, tooltip, panel). */
  colorOf: (category: unknown) => string;
  hidden: ReadonlySet<string>;
  setHidden: (next: ReadonlySet<string>) => void;
  selected: string | null;
  select: (node: string | null) => void;
  hover: GraphHover | null;
  setHover: (hover: GraphHover | null) => void;
  /** Moves the camera onto a node. */
  focus: (node: string) => void;
  sizes: ReadonlyMap<string, number>;
  /** Bumped when nodes, edges or categories change. */
  version: number;
  /** Tell the graph that attributes changed outside its watch (a layout, communities). */
  invalidate: () => void;
  /** On screen and the tab visible: worth spending frames. */
  live: boolean;
  reduced: boolean;
  layout: GraphLayoutHandle | null;
  setLayout: (handle: GraphLayoutHandle | null) => void;
  directed: boolean;
}

const GraphContext = React.createContext<GraphContextValue | null>(null);

export function useGraph(): GraphContextValue {
  const ctx = React.useContext(GraphContext);
  if (!ctx) throw new Error("useGraph must be used inside <Graph>");
  return ctx;
}

/** Subscribes to a renderer event while the WebGL renderer is up. */
export function useGraphEvent<K extends keyof SigmaEvents>(event: K, handler: SigmaEvents[K]): void {
  const { renderer } = useGraph();
  const ref = React.useRef(handler);
  ref.current = handler;
  React.useEffect(() => {
    if (!renderer) return;
    const listener = ((...args: Parameters<SigmaEvents[K]>) =>
      (ref.current as (...a: Parameters<SigmaEvents[K]>) => void)(...args)) as SigmaEvents[K];
    renderer.on(event, listener);
    return () => {
      renderer.off(event, listener);
    };
  }, [renderer, event]);
}

/* ── liveness ────────────────────────────────────────────────────────────── */

function useLive(ref: React.RefObject<Element | null>): boolean {
  const [visible, setVisible] = React.useState(true);
  const [hidden, setHidden] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    let io: IntersectionObserver | undefined;
    if (el && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => setVisible(entries.some((e) => e.isIntersecting)));
      io.observe(el);
    }
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ref]);
  return visible && !hidden;
}

/** Keeps the previous arrays while their content is the same, so an inline `nodes={data.map(…)}` does not rebuild the graph. */
function useSameContent<T>(value: T): T {
  const kept = React.useRef<{ value: T; key: string } | null>(null);
  if (kept.current?.value === value) return value;
  const key = JSON.stringify(value) ?? "";
  if (kept.current && kept.current.key === key) return kept.current.value;
  kept.current = { value, key };
  return value;
}

function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/* ── root ────────────────────────────────────────────────────────────────── */

export interface GraphProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** A graphology graph. The renderer reads `x`, `y`, `label` and the `colorBy` attribute; missing positions are filled in. */
  graph?: GraphInstance;
  /** Plain nodes, when no `graph` is given. */
  nodes?: readonly GraphNodeInput[];
  edges?: readonly GraphEdgeInput[];
  /** Arrows on edges, and a directed graph from `nodes`/`edges`. Default: the graph's own type. */
  directed?: boolean;
  /** The node attribute colours and the legend follow. Default `"category"`. */
  colorBy?: string;
  /** Category order: the first eight get `--cat-1…8`. Default: by node count. */
  categories?: readonly string[];
  /** px, or `{ by: "degree" | <numeric attribute>, range }`. Default `{ by: "degree" }`. */
  nodeSize?: GraphSizeMapping;
  /** px, or `{ by: "weight" | <numeric attribute>, range }`. Default 1. */
  edgeSize?: GraphEdgeSizeMapping;
  /** `"neighbors"` dims everything but the hovered or selected node and its neighbours. Default `"neighbors"`. */
  highlight?: "neighbors" | "none";
  /** `"auto"` shows as many as fit, `"all"` every one, `"none"` only on hover. Default `"auto"`. */
  labels?: "auto" | "all" | "none";
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (node: string | null) => void;
  /** Categories hidden at first (the legend toggles them). */
  defaultHidden?: readonly string[];
  /** `"static"` never starts WebGL (print, thumbnails). Default `"auto"`. */
  renderer?: "auto" | "static";
  children?: React.ReactNode;
}

function Graph({
  graph: graphProp,
  nodes,
  edges,
  directed: directedProp,
  colorBy = "category",
  categories: order,
  nodeSize = { by: "degree" },
  edgeSize = 1,
  highlight = "neighbors",
  labels = "auto",
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  defaultHidden,
  renderer: rendererMode = "auto",
  className,
  children,
  ref,
  ...props
}: GraphProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const setRoot = React.useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
    [ref],
  );
  const stage = React.useRef<HTMLDivElement>(null);
  const motion = useMotionPreset();
  const live = useLive(root);

  const data = useSameContent(graphProp ? null : { nodes, edges });
  const graph = React.useMemo(() => {
    const g = graphProp ?? toGraph(data?.nodes ?? [], data?.edges ?? [], { directed: directedProp ?? false });
    ensurePositions(g);
    return g;
  }, [graphProp, data, directedProp]);
  const directed = directedProp ?? graph.type === "directed";

  const [version, setVersion] = React.useState(0);
  const pending = React.useRef(0);
  const invalidate = React.useCallback(() => {
    if (pending.current) return;
    pending.current = requestAnimationFrame(() => {
      pending.current = 0;
      setVersion((v) => v + 1);
    });
  }, []);
  React.useEffect(
    () => () => {
      cancelAnimationFrame(pending.current);
      pending.current = 0;
    },
    [],
  );
  React.useEffect(() => {
    const structural = ["nodeAdded", "nodeDropped", "edgeAdded", "edgeDropped", "cleared"] as const;
    const onAttributes = (payload: AttributeUpdatePayload) => {
      const touched =
        payload.type === "set" || payload.type === "remove"
          ? payload.name === colorBy
          : payload.type === "merge"
            ? colorBy in payload.data
            : true;
      if (touched) invalidate();
    };
    const onEach = ({ hints }: { hints: { attributes?: (string | number)[] } }) => {
      // No hints is a layout tick (ForceAtlas2 gives none): positions only, nothing to recount.
      if (hints?.attributes?.includes(colorBy)) invalidate();
    };
    graph.on("eachNodeAttributesUpdated", onEach);
    for (const e of structural) graph.on(e, invalidate);
    graph.on("nodeAttributesUpdated", onAttributes);
    return () => {
      for (const e of structural) graph.off(e, invalidate);
      graph.off("nodeAttributesUpdated", onAttributes);
      graph.off("eachNodeAttributesUpdated", onEach);
    };
  }, [graph, colorBy, invalidate]);

  const orderKey = order?.join("\u0000") ?? "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` and `orderKey` stand for the graph's content and the order.
  const categories = React.useMemo(
    () => categoriesOf(graph, colorBy, order ?? []),
    [graph, colorBy, orderKey, version],
  );
  const slotOf = React.useMemo(() => new Map(categories.map((c, i) => [c, i])), [categories]);
  const colorOf = React.useCallback(
    (value: unknown) =>
      value === undefined || value === null || value === ""
        ? "var(--text-subtle)"
        : `var(${categorySlot(slotOf.get(String(value)) ?? 8)})`,
    [slotOf],
  );

  const sizeKey = JSON.stringify(nodeSize);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `sizeKey` is `nodeSize` by value.
  const sizes = React.useMemo(() => nodeSizes(graph, nodeSize), [graph, sizeKey, version]);
  const edgeKey = JSON.stringify(edgeSize);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `edgeKey` is `edgeSize` by value.
  const edgeSizeOf = React.useMemo(() => edgeSizer(graph, edgeSize), [graph, edgeKey, version]);

  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(() => new Set(defaultHidden ?? []));
  const [selectedState, setSelectedState] = React.useState<string | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : selectedState;
  const selectedRef = React.useRef(selected);
  selectedRef.current = selected;
  const select = React.useCallback(
    (node: string | null) => {
      if (node === selectedRef.current) return;
      setSelectedState(node);
      onSelectedChange?.(node);
    },
    [onSelectedChange],
  );
  const [hover, setHover] = React.useState<GraphHover | null>(null);
  const [layout, setLayout] = React.useState<GraphLayoutHandle | null>(null);

  /* the renderer */
  const [rendererState, setRenderer] = React.useState<GraphRenderer | null>(null);
  // On a new graph, the previous renderer is killed in this very commit: never hand it to the effects.
  const renderer = rendererState?.getGraph() === graph ? rendererState : null;
  const [theme, setTheme] = React.useState<GraphTheme>(FALLBACK_THEME);
  // The styles are given once; their functions read this, so a theme change is only a refresh.
  const env = React.useRef({ theme, slotOf, colorBy, labels, directed, edgeSizeOf });
  Object.assign(env.current, { theme, slotOf, colorBy, labels, directed, edgeSizeOf });

  React.useEffect(() => {
    const host = root.current;
    if (!host) return;
    const read = () => setTheme(readGraphTheme(host));
    read();
    return watchGraphTheme(host, read);
  }, []);

  React.useEffect(() => {
    const container = stage.current;
    if (rendererMode === "static" || !container || !hasWebGL2()) return;
    let instance: GraphRenderer | null = null;
    let cancelled = false;
    (async () => {
      const [{ default: SigmaClass }, { extremityArrow, layerPlain, pathLine }] = await Promise.all([
        import("sigma"),
        import("sigma/rendering"),
      ]);
      if (cancelled) return;
      const e = env.current;
      const colorOfNode = (a: Attributes) => {
        const value = a[e.colorBy];
        if (value === undefined || value === null || value === "") return e.theme.node;
        const slot = e.slotOf.get(String(value)) ?? 8;
        return slot < 8 ? (e.theme.categories[slot] ?? e.theme.other) : e.theme.other;
      };
      try {
        instance = new SigmaClass<Attributes, Attributes, Attributes, NodeState, EdgeState, StageState>(
          graph,
          container,
          {
            customNodeState: { isSelected: false, mappedSize: 6 },
            customEdgeState: { isFocused: false },
            customGraphState: { focused: false },
            primitives: { edges: { paths: [pathLine()], extremities: [extremityArrow()], layers: [layerPlain()] } },
            settings: {
              itemSizesReference: "screen",
              stagePadding: 32,
              labelDensity: 0.5,
              labelGridCellSize: 110,
              labelRenderedSizeThreshold: 7,
              minCameraRatio: 0.03,
              maxCameraRatio: 4,
              zoomDuration: Math.round(motion.duration.base * 1000),
            },
            styles: {
              nodes: {
                x: { attribute: "x" },
                y: { attribute: "y" },
                size: (_a, s) => s.mappedSize * (s.isHovered ? 1.2 : 1),
                color: (a) => colorOfNode(a),
                opacity: (_a, s, g) => (g.focused && !s.isHighlighted ? 0.14 : 1),
                visibility: (_a, s) => (s.isHidden ? "hidden" : "visible"),
                depth: (_a, s) => (s.isHovered || s.isSelected || s.isHighlighted ? "topNodes" : "nodes"),
                label: (a) => (a.label === undefined ? "" : String(a.label)),
                labelColor: (_a, s, g) => (g.focused && !s.isHighlighted ? e.theme.labelMuted : e.theme.label),
                labelFont: () => e.theme.font,
                labelSize: 12,
                labelBackgroundColor: () => e.theme.labelPlate,
                labelBackgroundPadding: 2,
                labelVisibility: (_a, s, g) => {
                  if (s.isHovered || s.isSelected) return "visible";
                  if (e.labels === "none") return "hidden";
                  if (g.focused) return s.isHighlighted ? "auto" : "hidden";
                  return e.labels === "all" ? "visible" : "auto";
                },
                backdropVisibility: (_a, s) => (s.isHovered || s.isSelected ? "visible" : "hidden"),
                backdropColor: () => e.theme.halo,
                backdropShadowColor: () => e.theme.haloShadow,
                backdropShadowBlur: 10,
                backdropPadding: 4,
                backdropBorderColor: (_a, s) => (s.isSelected ? e.theme.accent : e.theme.haloBorder),
                backdropBorderWidth: (_a, s) => (s.isSelected ? 2 : 1),
                backdropCornerRadius: () => e.theme.radius,
                cursor: "pointer",
              },
              edges: {
                size: (a, s) => e.edgeSizeOf(a) * (s.isFocused ? 1.6 : 1),
                color: (_a, s) => (s.isFocused ? e.theme.edgeActive : e.theme.edge),
                opacity: (_a, s, g) => (g.focused && !s.isFocused ? 0.06 : 1),
                visibility: (_a, s) => (s.isHidden ? "hidden" : "visible"),
                depth: (_a, s) => (s.isFocused ? "topEdges" : "edges"),
                head: () => (e.directed ? "arrow" : "none"),
              },
            },
          },
        );
      } catch {
        instance = null;
        return;
      }
      instance.on("webglContextLost", () => setRenderer(null));
      setRenderer(instance);
    })();
    return () => {
      cancelled = true;
      instance?.kill();
      setRenderer(null);
    };
  }, [graph, rendererMode, motion.duration.base]);

  /* state → renderer */
  React.useEffect(() => {
    if (!renderer) return;
    for (const [node, size] of sizes) if (graph.hasNode(node)) renderer.setNodeState(node, { mappedSize: size });
    renderer.refresh({ skipIndexation: true });
  }, [renderer, graph, sizes]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` — new nodes need their hidden state.
  React.useEffect(() => {
    if (!renderer) return;
    graph.forEachNode((node, a) => {
      renderer.setNodeState(node, { isHidden: hidden.has(String(a[colorBy] ?? "")) });
    });
    graph.forEachEdge((edge, _a, source, target) => {
      renderer.setEdgeState(edge, {
        isHidden: renderer.getNodeState(source).isHidden || renderer.getNodeState(target).isHidden,
      });
    });
    renderer.refresh({ skipIndexation: true });
  }, [renderer, graph, hidden, colorBy, version]);

  const focusNode = hover?.node ?? selected;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` — new nodes need their focus state.
  React.useEffect(() => {
    if (!renderer) return;
    const near =
      focusNode && highlight === "neighbors" && graph.hasNode(focusNode)
        ? new Set([focusNode, ...graph.neighbors(focusNode)])
        : null;
    graph.forEachNode((node) => {
      renderer.setNodeState(node, { isHighlighted: !!near?.has(node), isSelected: node === selected });
    });
    graph.forEachEdge((edge, _a, source, target) => {
      renderer.setEdgeState(edge, { isFocused: !!focusNode && (source === focusNode || target === focusNode) });
    });
    renderer.setGraphState({ focused: !!near });
    renderer.refresh({ skipIndexation: true });
  }, [renderer, graph, focusNode, selected, highlight, version]);

  // A new theme, label mode or slot order: the styles' functions read `env`, so every item is re-evaluated
  // (a state-only refresh keeps the colours it already computed).
  // biome-ignore lint/correctness/useExhaustiveDependencies: the dependencies are what `env` carries.
  React.useEffect(() => {
    renderer?.refresh();
  }, [renderer, theme, labels, slotOf, edgeSizeOf]);

  /* renderer events → state */
  React.useEffect(() => {
    if (!renderer) return;
    const at = (node: string) => {
      const a = graph.getNodeAttributes(node);
      const p = renderer.graphToViewport({ x: a.x as number, y: a.y as number });
      return { node, x: p.x, y: p.y };
    };
    const enter = ({ node }: { node: string }) => setHover(at(node));
    const leave = () => setHover(null);
    const click = ({ node }: { node: string }) => select(node === selectedRef.current ? null : node);
    const clickStage = () => select(null);
    renderer.on("enterNode", enter);
    renderer.on("leaveNode", leave);
    renderer.on("clickNode", click);
    renderer.on("clickStage", clickStage);
    return () => {
      renderer.off("enterNode", enter);
      renderer.off("leaveNode", leave);
      renderer.off("clickNode", click);
      renderer.off("clickStage", clickStage);
    };
  }, [renderer, graph, select]);

  // Keep the hover anchor on its node while the camera moves.
  const hoveredNode = hover?.node;
  React.useEffect(() => {
    if (!renderer || !hoveredNode) return;
    const camera = renderer.getCamera();
    const update = () => {
      if (!graph.hasNode(hoveredNode)) return;
      const a = graph.getNodeAttributes(hoveredNode);
      const p = renderer.graphToViewport({ x: a.x as number, y: a.y as number });
      setHover((h) => (h && h.node === hoveredNode ? { node: hoveredNode, x: p.x, y: p.y } : h));
    };
    camera.on("updated", update);
    return () => {
      camera.off("updated", update);
    };
  }, [renderer, graph, hoveredNode]);

  const duration = motion.reduced ? 0 : Math.round(motion.duration.slow * 1000);
  const focus = React.useCallback(
    (node: string) => {
      if (!renderer || !graph.hasNode(node)) return;
      const d = renderer.getNodeDisplayData(node);
      if (!d) return;
      const camera = renderer.getCamera();
      void camera.animate({ x: d.x, y: d.y, ratio: Math.min(camera.ratio, 0.4) }, { duration });
    },
    [renderer, graph, duration],
  );

  const value = React.useMemo<GraphContextValue>(
    () => ({
      graph,
      renderer,
      root,
      colorBy,
      categories,
      colorOf,
      hidden,
      setHidden,
      selected,
      select,
      hover,
      setHover,
      focus,
      sizes,
      version,
      invalidate,
      live,
      reduced: motion.reduced,
      layout,
      setLayout,
      directed,
    }),
    [
      graph,
      renderer,
      colorBy,
      categories,
      colorOf,
      hidden,
      selected,
      select,
      hover,
      focus,
      sizes,
      version,
      invalidate,
      live,
      motion.reduced,
      layout,
      directed,
    ],
  );

  return (
    <GraphContext.Provider value={value}>
      <div
        ref={setRoot}
        data-slot="graph"
        data-renderer={renderer ? "webgl" : "static"}
        role="figure"
        aria-label={props["aria-label"] ?? "Network graph"}
        className={cn(
          "relative isolate min-h-64 overflow-hidden rounded-(--card-radius) border bg-surface-sunken surface-sunken font-sans text-foreground",
          className,
        )}
        {...props}
      >
        <div ref={stage} data-slot="graph-stage" className="absolute inset-0" />
        {renderer ? null : <GraphStatic />}
        {children}
      </div>
    </GraphContext.Provider>
  );
}

/* ── panel ───────────────────────────────────────────────────────────────── */

const graphPanelVariants = cva("absolute z-10 m-3 text-sm animate-enter", {
  variants: {
    position: {
      "top-left": "top-0 left-0",
      "top-right": "top-0 right-0",
      "bottom-left": "bottom-0 left-0",
      "bottom-right": "bottom-0 right-0",
      top: "top-0 left-1/2 -translate-x-1/2",
      bottom: "bottom-0 left-1/2 -translate-x-1/2",
    },
    variant: {
      floating: "rounded-(--overlay-radius) border bg-popover shadow-(--overlay-shadow) surface-overlay",
      raised: "rounded-(--card-radius) border bg-card shadow-(--card-shadow) surface-card",
      plain: "",
    },
  },
  defaultVariants: { position: "top-left", variant: "floating" },
});

export interface GraphPanelProps extends React.ComponentProps<"div">, VariantProps<typeof graphPanelVariants> {
  asChild?: boolean;
}

/** A surface pinned to a corner or an edge of the graph: a menu-level overlay by default, or a card. */
function GraphPanel({ className, position, variant, asChild, ...props }: GraphPanelProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="graph-panel"
      data-position={position ?? "top-left"}
      className={cn(graphPanelVariants({ position, variant }), className)}
      {...props}
    />
  );
}

export { Graph, GraphPanel, graphPanelVariants };
