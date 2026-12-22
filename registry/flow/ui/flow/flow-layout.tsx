/**
 * Flow layout — automatic layout for a React Flow graph, measured and
 * animated. Two engines, both lazy-loaded on the first run:
 *  - Dagre: small and fast, layered graphs in four directions;
 *  - ELK: layered, mrtree, force, stress, radial, box and rectpacking, with
 *    groups (`parentId`) laid out as sub-flows. It runs on the main thread from
 *    `elkjs/lib/elk.bundled.js`, or in a web worker when `elkWorkerUrl` points
 *    to `elkjs/lib/elk-worker.min.js`.
 *
 * `useFlowLayout(options)` (inside a `Flow`) waits for the nodes to be
 * measured, lays them out, moves them with the style's tempo, then fits the
 * view; it runs again when the options or the graph change. `layoutFlow()` is
 * the same layout as a pure async function. `FlowLayout` holds the options in
 * state for `FlowLayoutControls`, a toolbar for engine, direction, algorithm
 * and re-run. Nodes get `sourcePosition`/`targetPosition` from the direction:
 * custom nodes read them from their props to place their handles.
 */
"use client";

import {
  type Edge,
  type FitViewOptions,
  type Node,
  type PanelProps,
  Position,
  useEdgesStore,
  useNodesInitialized,
  useNodesStore,
  useReactFlow,
  useUpdateNodeInternals,
} from "@xyflow/react";
import type { ELK, ElkExtendedEdge, ElkNode } from "elkjs/lib/elk-api";
import { type AnimationPlaybackControls, animate } from "motion/react";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LoaderCircle, WandSparkles } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { FlowPanel, FlowPlacingContext, useFitOptions, useFlowFit } from "@/registry/flow/ui/flow/flow";

export type FlowLayoutEngine = "dagre" | "elk";
export type FlowLayoutDirection = "TB" | "LR" | "BT" | "RL";
export type FlowLayoutAlgorithm = "layered" | "mrtree" | "force" | "stress" | "radial" | "box" | "rectpacking";

export interface FlowLayoutOptions {
  /** Default `"dagre"`. */
  engine?: FlowLayoutEngine;
  /** Where the graph flows. Default `"TB"`. */
  direction?: FlowLayoutDirection;
  /** ELK only. Default `"layered"`. */
  algorithm?: FlowLayoutAlgorithm;
  /** Gap between neighbouring nodes, px. Default 40. */
  spacing?: number;
  /** Gap between layers, px. Default `spacing × 1.5`. */
  rankSpacing?: number;
  /** Inner padding of a group: `[top, right, bottom, left]`. Default `[52, 24, 24, 24]`. */
  groupPadding?: readonly [number, number, number, number];
  /** Extra ELK layout options, merged last. */
  elkOptions?: Record<string, string>;
  /** URL of `elkjs/lib/elk-worker.min.js`: run ELK in a web worker. */
  elkWorkerUrl?: string;
}

export interface UseFlowLayoutOptions extends FlowLayoutOptions {
  /** Lay out once the nodes are measured, and again when the options or the graph change. Default `true`. */
  auto?: boolean;
  /** Move the nodes to their new place (off under reduced motion). Default `true`. */
  animate?: boolean;
  /**
   * Fit the view after a layout. Default `true`: with the canvas's `fitViewOptions`, else a margin and
   * a smallest zoom that follow its width. Pass options (`{ padding, minZoom, maxZoom }`) to override.
   */
  fitView?: boolean | FitViewOptions;
  /** Nodes left out of the layout besides hidden ones (a backdrop, a legend); `transform` may still move them. */
  ignore?: (node: Node) => boolean;
  /** Last word on the laid-out nodes, before they move (snap to lanes, pin a node…). */
  transform?: (nodes: Node[]) => Node[];
}

const HANDLES: Record<FlowLayoutDirection, { targetPosition: Position; sourcePosition: Position }> = {
  TB: { targetPosition: Position.Top, sourcePosition: Position.Bottom },
  BT: { targetPosition: Position.Bottom, sourcePosition: Position.Top },
  LR: { targetPosition: Position.Left, sourcePosition: Position.Right },
  RL: { targetPosition: Position.Right, sourcePosition: Position.Left },
};

const ELK_DIRECTION: Record<FlowLayoutDirection, string> = { TB: "DOWN", BT: "UP", LR: "RIGHT", RL: "LEFT" };

const sizeOf = (node: Node) => ({
  width: node.measured?.width ?? node.width ?? node.initialWidth ?? 160,
  height: node.measured?.height ?? node.height ?? node.initialHeight ?? 48,
});

type Rect = { x: number; y: number; width: number; height: number };

async function layoutDagre(nodes: Node[], edges: Edge[], o: Required<FlowLayoutOptions>): Promise<Map<string, Rect>> {
  const { Graph, layout } = await import("@dagrejs/dagre");
  const ids = new Set(nodes.map((n) => n.id));
  const parents = new Set(nodes.flatMap((n) => (n.parentId && ids.has(n.parentId) ? [n.parentId] : [])));
  const g = new Graph({ compound: true, multigraph: true });
  g.setGraph({ rankdir: o.direction, nodesep: o.spacing, ranksep: o.rankSpacing, edgesep: o.spacing / 2 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const n of nodes) g.setNode(n.id, parents.has(n.id) ? {} : sizeOf(n));
  for (const n of nodes) if (n.parentId && ids.has(n.parentId)) g.setParent(n.id, n.parentId);
  for (const e of edges)
    if (ids.has(e.source) && ids.has(e.target) && !parents.has(e.source) && !parents.has(e.target))
      g.setEdge(e.source, e.target, {}, e.id);
  layout(g);

  // Absolute rects: leaves from Dagre (centres), groups wrap their children with padding.
  const abs = new Map<string, Rect>();
  const [top, right, bottom, left] = o.groupPadding;
  const rectOf = (id: string): Rect => {
    const known = abs.get(id);
    if (known) return known;
    let rect: Rect;
    if (parents.has(id)) {
      const kids = nodes.filter((n) => n.parentId === id).map((n) => rectOf(n.id));
      const x0 = Math.min(...kids.map((r) => r.x));
      const y0 = Math.min(...kids.map((r) => r.y));
      const x1 = Math.max(...kids.map((r) => r.x + r.width));
      const y1 = Math.max(...kids.map((r) => r.y + r.height));
      rect = { x: x0 - left, y: y0 - top, width: x1 - x0 + left + right, height: y1 - y0 + top + bottom };
    } else {
      const p = g.node(id) as Rect;
      rect = { x: p.x - p.width / 2, y: p.y - p.height / 2, width: p.width, height: p.height };
    }
    abs.set(id, rect);
    return rect;
  };
  const out = new Map<string, Rect>();
  for (const n of nodes) {
    const r = rectOf(n.id);
    const p = n.parentId && ids.has(n.parentId) ? rectOf(n.parentId) : { x: 0, y: 0 };
    out.set(n.id, { ...r, x: r.x - p.x, y: r.y - p.y });
  }
  return out;
}

let elkCache: { url: string | undefined; elk: Promise<ELK> } | undefined;

function getElk(url: string | undefined): Promise<ELK> {
  if (elkCache && elkCache.url === url) return elkCache.elk;
  elkCache?.elk.then((elk) => elk.terminateWorker()).catch(() => {});
  const elk = url
    ? import("elkjs/lib/elk-api.js").then(({ default: Elk }) => new Elk({ workerUrl: url }))
    : import("elkjs/lib/elk.bundled.js").then(({ default: Elk }) => new Elk());
  elkCache = { url, elk };
  return elk;
}

async function layoutElk(nodes: Node[], edges: Edge[], o: Required<FlowLayoutOptions>): Promise<Map<string, Rect>> {
  const elk = await getElk(o.elkWorkerUrl || undefined);
  const ids = new Set(nodes.map((n) => n.id));
  const parentOf = (n: Node) => (n.parentId && ids.has(n.parentId) ? n.parentId : undefined);
  const hasGroups = nodes.some(parentOf);
  const layered = o.algorithm === "layered";
  const [top, right, bottom, left] = o.groupPadding;
  const base: Record<string, string> = {
    "elk.algorithm": o.algorithm,
    "elk.direction": ELK_DIRECTION[o.direction],
    "elk.spacing.nodeNode": String(o.spacing),
    "elk.layered.spacing.nodeNodeBetweenLayers": String(o.rankSpacing),
    "elk.stress.desiredEdgeLength": String(o.rankSpacing + 120),
    "elk.force.repulsion": "3",
    "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
    "elk.hierarchyHandling": hasGroups && layered ? "INCLUDE_CHILDREN" : "SEPARATE_CHILDREN",
    ...o.elkOptions,
  };

  const elkNodes = new Map<string, ElkNode>();
  for (const n of nodes) {
    const isGroup = nodes.some((c) => parentOf(c) === n.id);
    elkNodes.set(n.id, {
      id: n.id,
      ...(isGroup ? {} : sizeOf(n)),
      layoutOptions: isGroup
        ? { ...(layered ? {} : base), "elk.padding": `[top=${top},left=${left},bottom=${bottom},right=${right}]` }
        : {},
      children: [],
      edges: [],
    });
  }
  const root: ElkNode = { id: "__root", layoutOptions: base, children: [], edges: [] };
  for (const n of nodes) {
    const parent = parentOf(n);
    (parent ? elkNodes.get(parent) : root)?.children?.push(elkNodes.get(n.id) as ElkNode);
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const e of edges) {
    const s = byId.get(e.source);
    const t = byId.get(e.target);
    if (!s || !t) continue;
    const container = parentOf(s) === parentOf(t) ? parentOf(s) : undefined;
    // Only the layered algorithm routes an edge across groups.
    if (!layered && parentOf(s) !== parentOf(t)) continue;
    const edge: ElkExtendedEdge = { id: e.id, sources: [e.source], targets: [e.target] };
    (container && !layered ? elkNodes.get(container) : root)?.edges?.push(edge);
  }

  const laid = await elk.layout(root);
  const out = new Map<string, Rect>();
  const walk = (list: ElkNode[] | undefined) => {
    for (const c of list ?? []) {
      out.set(c.id, { x: c.x ?? 0, y: c.y ?? 0, width: c.width ?? 0, height: c.height ?? 0 });
      walk(c.children);
    }
  };
  walk(laid.children);
  return out;
}

const resolve = (o: FlowLayoutOptions): Required<FlowLayoutOptions> => {
  const spacing = o.spacing ?? 40;
  return {
    engine: o.engine ?? "dagre",
    direction: o.direction ?? "TB",
    algorithm: o.algorithm ?? "layered",
    spacing,
    rankSpacing: o.rankSpacing ?? Math.round(spacing * 1.5),
    groupPadding: o.groupPadding ?? [52, 24, 24, 24],
    elkOptions: o.elkOptions ?? {},
    elkWorkerUrl: o.elkWorkerUrl ?? "",
  };
};

/** Lays out `nodes` (pure, async): new positions, group sizes, and handle sides from the direction. */
async function layoutFlow<N extends Node>(nodes: N[], edges: Edge[], options: FlowLayoutOptions = {}): Promise<N[]> {
  const o = resolve(options);
  const rects = await (o.engine === "elk" ? layoutElk : layoutDagre)(nodes, edges, o);
  const groups = new Set(nodes.flatMap((n) => (n.parentId ? [n.parentId] : [])));
  return nodes.map((n) => {
    const r = rects.get(n.id);
    if (!r) return n;
    const size = groups.has(n.id) ? { width: r.width, height: r.height } : {};
    return { ...n, ...HANDLES[o.direction], ...size, position: { x: r.x, y: r.y } };
  });
}

/** Lays the graph of the enclosing `Flow` out; returns `run` (lay out now) and `running`. */
function useFlowLayout(options: UseFlowLayoutOptions = {}) {
  const m = useMotionPreset();
  const { getNodes, getEdges, setNodes } = useReactFlow();
  const fitGraph = useFlowFit();
  const fit = useFitOptions(typeof options.fitView === "object" ? options.fitView : undefined);
  const setPlacing = React.useContext(FlowPlacingContext);
  const updateNodeInternals = useUpdateNodeInternals();
  const initialized = useNodesInitialized();
  const nodesKey = useNodesStore((s) =>
    s.nodes.map((n) => `${n.id}<${n.parentId ?? ""}${n.hidden ? "~" : ""}`).join(","),
  );
  const edgesKey = useEdgesStore((s) => s.edges.map((e) => `${e.source}>${e.target}`).join(","));
  const [running, setRunning] = React.useState(false);
  const latest = React.useRef({ options, m, fit });
  latest.current = { options, m, fit };
  const runId = React.useRef(0);
  const motion = React.useRef<AnimationPlaybackControls | null>(null);
  const frame = React.useRef(0);
  const settled = React.useRef(false);
  const show = React.useCallback(() => setPlacing(false), [setPlacing]);
  const run = React.useCallback(async () => {
    const id = ++runId.current;
    const { options: opts, m: preset } = latest.current;
    // Nodes have no place before the first layout: it lands at once, and only then shows.
    const first = !settled.current;
    // The previous move stops now, not after the layout below resolves.
    motion.current?.stop();
    motion.current = null;
    cancelAnimationFrame(frame.current);
    setRunning(true);
    try {
      const current = getNodes();
      const ignored = (n: Node) => n.hidden || (opts.ignore?.(n) ?? false);
      const kept = current.filter((n) => !ignored(n));
      const laid = new Map((await layoutFlow(kept, getEdges(), opts)).map((n) => [n.id, n]));
      if (id !== runId.current) return;
      const merged = current.map((n) => laid.get(n.id) ?? n);
      const targets = new Map((opts.transform ? opts.transform(merged) : merged).map((n) => [n.id, n]));
      const from = new Map(current.map((n) => [n.id, n]));
      const step = (t: number) =>
        setNodes((ns) =>
          ns.map((n) => {
            const to = targets.get(n.id);
            const a = from.get(n.id);
            if (!to || !a) return n;
            const mix = (p: number | undefined, q: number | undefined) =>
              p === undefined || q === undefined ? q : p + (q - p) * t;
            return {
              ...n,
              sourcePosition: to.sourcePosition,
              targetPosition: to.targetPosition,
              width: to.width === undefined ? n.width : mix(a.width ?? a.measured?.width, to.width),
              height: to.height === undefined ? n.height : mix(a.height ?? a.measured?.height, to.height),
              position: { x: mix(a.position.x, to.position.x) ?? 0, y: mix(a.position.y, to.position.y) ?? 0 },
            };
          }),
        );
      const done = () => {
        if (id !== runId.current) return;
        setRunning(false);
        // A controlled graph gets its new positions a render later: fit once they are in.
        const placed = () =>
          getNodes().every((n) => {
            const to = targets.get(n.id);
            return !to || (n.position.x === to.position.x && n.position.y === to.position.y);
          });
        const land = (tries: number) => {
          if (tries > 0 && !placed()) {
            frame.current = requestAnimationFrame(() => land(tries - 1));
            return;
          }
          updateNodeInternals([...targets.keys()]);
          if (opts.fitView ?? true) {
            const direction = opts.direction ?? "TB";
            void fitGraph({
              ...latest.current.fit,
              ...(first && { duration: 0 }),
              anchor: { x: direction === "RL" ? "end" : "start", y: direction === "BT" ? "end" : "start" },
            });
          }
          settled.current = true;
          show();
        };
        frame.current = requestAnimationFrame(() => land(30));
      };
      if ((opts.animate ?? true) && !preset.reduced && !first) {
        motion.current = animate(0, 1, {
          duration: preset.duration.slower,
          ease: preset.ease.emphasized,
          onUpdate: step,
          onComplete: done,
        });
      } else {
        step(1);
        done();
      }
    } catch (error) {
      if (id === runId.current) setRunning(false);
      show();
      console.warn("flow-layout:", error);
    }
  }, [fitGraph, getEdges, getNodes, setNodes, updateNodeInternals, show]);

  const auto = options.auto ?? true;
  React.useLayoutEffect(() => {
    if (auto && !settled.current) setPlacing(true);
    return show;
  }, [auto, setPlacing, show]);
  const optionsKey = JSON.stringify(resolve(options));
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run on a new graph or new options
  React.useEffect(() => {
    if (auto && initialized) void run();
  }, [auto, initialized, nodesKey, edgesKey, optionsKey, run]);

  React.useEffect(
    () => () => {
      runId.current++;
      motion.current?.stop();
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  return { run, running };
}

type FlowLayoutContextValue = {
  options: UseFlowLayoutOptions;
  setOptions: (patch: Partial<UseFlowLayoutOptions>) => void;
  run: () => Promise<void>;
  running: boolean;
};

const FlowLayoutContext = React.createContext<FlowLayoutContextValue | null>(null);

function useFlowLayoutContext() {
  const ctx = React.useContext(FlowLayoutContext);
  if (!ctx) throw new Error("FlowLayoutControls must be inside <FlowLayout>.");
  return ctx;
}

export interface FlowLayoutProps extends UseFlowLayoutOptions {
  /** Called when a control changes the options. */
  onOptionsChange?: (options: UseFlowLayoutOptions) => void;
  children?: React.ReactNode;
}

/** Lays out the enclosing `Flow`; its props are the initial options, the controls inside change them. */
function FlowLayout({ onOptionsChange, children, ...initial }: FlowLayoutProps) {
  const [options, setState] = React.useState<UseFlowLayoutOptions>(initial);
  const { run, running } = useFlowLayout(options);
  const latest = React.useRef(options);
  latest.current = options;
  // The callback runs once, outside the state updater (which React may call twice).
  const setOptions = React.useCallback(
    (patch: Partial<UseFlowLayoutOptions>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setState(next);
      onOptionsChange?.(next);
    },
    [onOptionsChange],
  );
  const value = React.useMemo(() => ({ options, setOptions, run, running }), [options, setOptions, run, running]);
  return <FlowLayoutContext.Provider value={value}>{children}</FlowLayoutContext.Provider>;
}

const DIRECTIONS: { value: FlowLayoutDirection; label: string; icon: React.ComponentType }[] = [
  { value: "TB", label: "Top to bottom", icon: ArrowDown },
  { value: "LR", label: "Left to right", icon: ArrowRight },
  { value: "BT", label: "Bottom to top", icon: ArrowUp },
  { value: "RL", label: "Right to left", icon: ArrowLeft },
];

const ALGORITHMS: Record<FlowLayoutAlgorithm, string> = {
  layered: "Layered",
  mrtree: "Tree",
  force: "Force",
  stress: "Stress",
  radial: "Radial",
  box: "Box",
  rectpacking: "Packing",
};

export interface FlowLayoutControlsProps extends PanelProps {
  /** Engines offered; one or none hides the switch. Default both. */
  engines?: readonly FlowLayoutEngine[];
  /** Directions offered; one or none hides them. Default all four. */
  directions?: readonly FlowLayoutDirection[];
  /** ELK algorithms offered; one or none hides the picker. */
  algorithms?: readonly FlowLayoutAlgorithm[];
}

/** A floating toolbar for the enclosing `FlowLayout`: engine, direction, ELK algorithm and re-run. */
function FlowLayoutControls({
  position = "top-right",
  engines = ["dagre", "elk"],
  directions = ["TB", "LR", "BT", "RL"],
  algorithms = ["layered", "mrtree", "force", "stress", "radial", "box"],
  className,
  children,
  ...props
}: FlowLayoutControlsProps) {
  const { options, setOptions, run, running } = useFlowLayoutContext();
  const engine = options.engine ?? "dagre";
  const direction = options.direction ?? "TB";
  const algorithm = options.algorithm ?? "layered";
  const directional = engine === "dagre" || algorithm === "layered" || algorithm === "mrtree";
  return (
    <FlowPanel
      position={position}
      data-slot="flow-layout-controls"
      aria-label="Layout"
      className={cn("flex items-center gap-1 p-1", className)}
      {...props}
    >
      {engines.length > 1 ? (
        <ToggleGroup
          type="single"
          size="sm"
          value={engine}
          onValueChange={(v) => v && setOptions({ engine: v as FlowLayoutEngine })}
          aria-label="Layout engine"
        >
          {engines.map((e) => (
            <ToggleGroupItem key={e} value={e} className="px-2.5 text-xs">
              {e === "elk" ? "ELK" : "Dagre"}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      {engine === "elk" && algorithms.length > 1 ? (
        <Select value={algorithm} onValueChange={(v) => setOptions({ algorithm: v as FlowLayoutAlgorithm })}>
          <SelectTrigger size="sm" aria-label="ELK algorithm" className="h-8 min-w-24 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {algorithms.map((a) => (
              <SelectItem key={a} value={a} className="text-xs">
                {ALGORITHMS[a]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      {directions.length > 1 ? (
        <ToggleGroup
          type="single"
          size="sm"
          value={direction}
          onValueChange={(v) => v && setOptions({ direction: v as FlowLayoutDirection })}
          aria-label="Direction"
          disabled={!directional}
        >
          {DIRECTIONS.filter((d) => directions.includes(d.value)).map((d) => (
            <ToggleGroupItem key={d.value} value={d.value} aria-label={d.label} title={d.label}>
              <d.icon />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      {children}
      <Button variant="ghost" size="icon-sm" aria-label="Lay out again" title="Lay out again" onClick={() => run()}>
        {running ? <LoaderCircle className="animate-spin" /> : <WandSparkles />}
      </Button>
    </FlowPanel>
  );
}

export { FlowLayout, FlowLayoutControls, layoutFlow, useFlowLayout, useFlowLayoutContext };
