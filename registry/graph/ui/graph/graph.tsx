/**
 * Graph — a network graph on Sigma.js (WebGL) and graphology, dressed in the
 * active style: up to five categories wear its series (`--chart-1…5`), more
 * the categorical roles (`--cat-1…8`, then `--cat-other`); links and labels
 * the text and line roles, at the weight of the style's lines, the hover halo
 * the overlay surface; all of it is re-read when the mode, the style or the
 * palette changes, on the page or on the `ThemeScope` around the graph. The
 * highlight fades in and out on the canvas, without a React render per frame. Client-only and lazy: until WebGL is up (and for good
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
  categoryInk,
  FALLBACK_THEME,
  type GraphTheme,
  readGraphTheme,
  watchGraphTheme,
} from "@/registry/graph/ui/graph/graph-theme";

export * from "@/registry/graph/ui/graph/graph-model";

/* ── context ─────────────────────────────────────────────────────────────── */

/** `dim` and `lift` go from 0 to 1 as the highlight fades: how far a mark steps back, how far it comes forward. */
type NodeState = { isSelected: boolean; mappedSize: number; dim: number; lift: number };
type EdgeState = { isFocused: boolean; dim: number; lift: number };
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
  /** Node centre when it was entered, px from the graph's top-left corner (`GraphTooltip` follows the camera by itself). */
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
  /** Categories brought forward while the rest steps back (the legend's hovered row). */
  spotlight: readonly string[] | null;
  setSpotlight: (categories: readonly string[] | null) => void;
  /** True while a `GraphTooltip` names the hovered node: the canvas then leaves its label out. */
  named: React.RefObject<boolean>;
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

/** Past this many marks to fade, the highlight is set at once: a frame must stay a frame. */
const FADE_LIMIT = 4000;

/** A thin ring in the canvas's own colour inside the node's edge: it parts it from the links and from its neighbours. */
const RING_GLSL = `
vec4 layer_ring(vec4 v_ringColor) {
  float width = context.pixelToUV * 1.25;
  return vec4(v_ringColor.rgb, v_ringColor.a * smoothstep(-width - context.aaWidth, -width, context.sdf));
}
`;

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
        : `var(${categorySlot(slotOf.get(String(value)) ?? 8, slotOf.size)})`,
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
  const [spotlight, setSpotlight] = React.useState<readonly string[] | null>(null);
  const named = React.useRef(false);
  const [layout, setLayout] = React.useState<GraphLayoutHandle | null>(null);

  /* the renderer */
  const [rendererState, setRenderer] = React.useState<GraphRenderer | null>(null);
  // On a new graph, the previous renderer is killed in this very commit: never hand it to the effects.
  const renderer = rendererState?.getGraph() === graph ? rendererState : null;
  const [theme, setTheme] = React.useState<GraphTheme>(FALLBACK_THEME);
  // The styles are given once; their functions read this, so a theme change is only a refresh.
  // `scale`: sizes are px on a full canvas; on a small one the dots shrink with the drawing, or they cover it.
  // `crowd`: the highlight holds more names than can be read at once. `ink`: the colour its links take.
  const env = React.useRef({ theme, slotOf, colorBy, labels, directed, edgeSizeOf, crowd: false, ink: "", scale: 1 });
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
      const [{ default: SigmaClass }, { extremityArrow, layerFill, layerPlain, pathLine, sdfCircle }] =
        await Promise.all([import("sigma"), import("sigma/rendering")]);
      if (cancelled) return;
      const e = env.current;
      const colorOfNode = (a: Attributes) => {
        const value = a[e.colorBy];
        const none = value === undefined || value === null || value === "";
        return categoryInk(e.theme, none ? -1 : (e.slotOf.get(String(value)) ?? 8), e.slotOf.size);
      };
      try {
        instance = new SigmaClass<Attributes, Attributes, Attributes, NodeState, EdgeState, StageState>(
          graph,
          container,
          {
            customNodeState: { isSelected: false, mappedSize: 6, dim: 0, lift: 0 },
            customEdgeState: { isFocused: false, dim: 0, lift: 0 },
            customGraphState: { focused: false },
            primitives: {
              nodes: {
                shapes: [sdfCircle()],
                variables: { ringColor: { type: "color", default: "rgba(0,0,0,0)" } },
                layers: [
                  layerFill(),
                  {
                    name: "ring",
                    uniforms: [],
                    attributes: [
                      {
                        name: "ringColor",
                        size: 4,
                        type: WebGL2RenderingContext.UNSIGNED_BYTE,
                        normalized: true,
                        source: "ringColor",
                      },
                    ],
                    glsl: RING_GLSL,
                  },
                ],
              },
              edges: { paths: [pathLine()], extremities: [extremityArrow()], layers: [layerPlain()] },
            },
            settings: {
              itemSizesReference: "screen",
              stagePadding: 32,
              labelDensity: 0.4,
              labelGridCellSize: 150,
              labelRenderedSizeThreshold: 7,
              minCameraRatio: 0.03,
              maxCameraRatio: 4,
              zoomDuration: Math.round(motion.duration.base * 1000),
            },
            styles: {
              nodes: {
                x: { attribute: "x" },
                y: { attribute: "y" },
                // The ring is drawn inside the shape, so the shape makes room for it.
                size: (_a, s) => s.mappedSize * e.scale * (1 + 0.2 * s.lift) + 1.25,
                color: (a) => colorOfNode(a),
                // A variable of our own layer: sigma's types only follow it through a wider generic.
                ...({ ringColor: () => e.theme.ground } as object),
                opacity: (_a, s) => 1 - 0.84 * s.dim,
                visibility: (_a, s) => (s.isHidden ? "hidden" : "visible"),
                depth: (_a, s) => (s.isHovered || s.isSelected || s.isHighlighted ? "topNodes" : "nodes"),
                label: (a) => (a.label === undefined ? "" : String(a.label)),
                labelColor: (_a, s, g) => (g.focused && !s.isHighlighted ? e.theme.labelMuted : e.theme.label),
                labelFont: () => `500 ${e.theme.font}`,
                labelSize: 12,
                labelBackgroundColor: () => e.theme.labelPlate,
                labelBackgroundPadding: 2,
                labelVisibility: (_a, s, g) => {
                  if (s.isHovered && named.current) return "hidden";
                  if (s.isHovered || s.isSelected) return "visible";
                  if (e.labels === "none") return "hidden";
                  if (g.focused) return s.isHighlighted ? (e.crowd ? "auto" : "visible") : "hidden";
                  return e.labels === "all" ? "visible" : "auto";
                },
                backdropVisibility: (_a, s) => (s.isHovered || s.isSelected ? "visible" : "hidden"),
                backdropColor: () => e.theme.halo,
                backdropShadowColor: () => e.theme.haloShadow,
                backdropShadowBlur: 6,
                backdropPadding: 3,
                backdropArea: (_a, s) => (s.isHovered && named.current ? "node" : "both"),
                backdropBorderColor: (_a, s) => (s.isSelected ? e.theme.accent : e.theme.haloBorder),
                backdropBorderWidth: (_a, s) => (s.isSelected ? 2 : 1),
                backdropCornerRadius: () => e.theme.radius,
                cursor: "pointer",
              },
              edges: {
                size: (a, s) => e.edgeSizeOf(a) * e.theme.weight * (1 + 0.6 * s.lift),
                color: (_a, s) => (s.isFocused ? e.ink || e.theme.edgeActive : e.theme.edge),
                opacity: (_a, s) => 1 - 0.92 * s.dim,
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
      const created = instance;
      const measure = () => {
        const { width, height } = created.getDimensions();
        const scale = Math.min(1, Math.max(0.55, Math.min(width, height) / 480));
        if (Math.abs(scale - e.scale) < 0.02) return;
        e.scale = scale;
        created.refresh({ schedule: true });
      };
      measure();
      instance.on("resize", measure);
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

  // The hovered node first, then the legend's row, then the selection.
  const focusNode = hover?.node ?? (spotlight ? null : selected);
  const spotlightKey = !hover && spotlight ? spotlight.join("\u0000") : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` — new nodes need their focus state.
  React.useEffect(() => {
    if (!renderer) return;
    const members = spotlightKey === null ? null : new Set(spotlightKey.split("\u0000"));
    const centre = focusNode && graph.hasNode(focusNode) ? focusNode : null;
    const near =
      highlight !== "neighbors"
        ? null
        : members
          ? new Set(graph.filterNodes((_, a) => members.has(String(a[colorBy] ?? ""))))
          : centre
            ? new Set([centre, ...graph.neighbors(centre)])
            : null;
    env.current.crowd = (near?.size ?? 0) > 6;
    env.current.ink = "";
    if (centre) {
      const value = graph.getNodeAttribute(centre, colorBy);
      const none = value === undefined || value === null || value === "";
      env.current.ink = categoryInk(theme, none ? -1 : (slotOf.get(String(value)) ?? 8), slotOf.size);
    }
    renderer.setGraphState({ focused: !!near });

    // What changes, from where it is now: a pointer crossing the graph turns the fade round, it never restarts it.
    type Fade = { key: string; edge: boolean; dim: [number, number]; lift: [number, number] };
    const fades: Fade[] = [];
    graph.forEachNode((node) => {
      const state = renderer.getNodeState(node);
      const lit = !!near?.has(node);
      const dim = near && !lit ? 1 : 0;
      const lift = node === centre ? 1 : 0;
      renderer.setNodeState(node, { isHighlighted: lit, isSelected: node === selected });
      if (state.dim !== dim || state.lift !== lift)
        fades.push({ key: node, edge: false, dim: [state.dim, dim], lift: [state.lift, lift] });
    });
    graph.forEachEdge((edge, _a, source, target) => {
      const state = renderer.getEdgeState(edge);
      const lit = members
        ? !!near?.has(source) && near.has(target)
        : !!centre && (source === centre || target === centre);
      const dim = near && !lit ? 1 : 0;
      const lift = lit && !members ? 1 : 0;
      renderer.setEdgeState(edge, { isFocused: lit && !members });
      if (state.dim !== dim || state.lift !== lift)
        fades.push({ key: edge, edge: true, dim: [state.dim, dim], lift: [state.lift, lift] });
    });
    const set = (t: number) => {
      for (const { key, edge, dim, lift } of fades) {
        const state = { dim: dim[0] + (dim[1] - dim[0]) * t, lift: lift[0] + (lift[1] - lift[0]) * t };
        if (edge) {
          if (graph.hasEdge(key)) renderer.setEdgeState(key, state);
        } else if (graph.hasNode(key)) renderer.setNodeState(key, state);
      }
    };
    // Coming forward answers the pointer; settling back can take its time.
    const time =
      motion.reduced || fades.length > FADE_LIMIT ? 0 : (near ? motion.duration.fast : motion.duration.base) * 1000;
    if (!time) {
      set(1);
      return;
    }
    let frame = 0;
    const from = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - from) / time));
      set(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [renderer, graph, focusNode, spotlightKey, selected, highlight, colorBy, slotOf, theme, version, motion.reduced]);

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
      spotlight,
      setSpotlight,
      named,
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
      spotlight,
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
      // The corner of a bar 40px tall at most, and its keys nested inside it.
      floating:
        "rounded-[min(var(--overlay-radius),1.375rem)] border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay [--button-radius:max(0px,calc(min(var(--overlay-radius),1.375rem)-5px))]",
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
