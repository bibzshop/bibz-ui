/**
 * Graph layouts — where the nodes go, inside a `Graph`.
 *
 * `GraphLayout` places the nodes: `"force"` runs ForceAtlas2 in a web worker
 * (start/stop, auto-stop after `duration`, paused while the graph is off
 * screen or the tab hidden; a still frame of synchronous iterations under
 * reduced motion or without workers), `"circular"`, `"random"` and
 * `"circlepack"` (packed by the colour attribute, so communities sit
 * together) move there with the style's tempo. It registers itself, so
 * `GraphControls` can play, pause and switch it.
 *
 * `GraphCommunities` finds communities with Louvain and writes them on the
 * nodes (`community` by default): give `colorBy="community"` to the `Graph`
 * to colour and filter by them. Plain functions too: `applyLayout`,
 * `detectCommunities`.
 */
"use client";

import forceAtlas2, { type ForceAtlas2Settings } from "graphology-layout-forceatlas2";
import type FA2LayoutSupervisor from "graphology-layout-forceatlas2/worker";
import louvain from "graphology-communities-louvain";
import circlepack from "graphology-layout/circlepack";
import circular from "graphology-layout/circular";
import random from "graphology-layout/random";
import type { Attributes } from "graphology-types";
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import {
  type GraphInstance,
  type GraphLayoutHandle,
  type GraphLayoutType,
  seededRandom,
  useGraph,
} from "@/registry/graph/ui/graph/graph";

export type { GraphLayoutHandle, GraphLayoutType };

const ALL_TYPES: readonly GraphLayoutType[] = ["force", "circular", "circlepack", "random"];
const weightOf = (_: string, a: Attributes) => (typeof a.weight === "number" ? a.weight : 1);

/** Target positions for a non-force layout (or a still ForceAtlas2 frame). */
export function computeLayout(
  graph: GraphInstance,
  type: GraphLayoutType,
  { seed = 1, groupBy = "category", iterations = 150, settings }: LayoutOptions = {},
): Record<string, { x: number; y: number }> {
  const scale = 100 * Math.sqrt(Math.max(graph.order, 1) / 50);
  switch (type) {
    case "circular":
      return circular(graph, { scale }) as Record<string, { x: number; y: number }>;
    case "random":
      return random(graph, { scale: scale * 2, center: 0, rng: seededRandom(seed) }) as Record<
        string,
        { x: number; y: number }
      >;
    case "circlepack":
      return circlepack(graph, { hierarchyAttributes: [groupBy], rng: seededRandom(seed), scale });
    default:
      return forceAtlas2(graph, {
        iterations,
        getEdgeWeight: weightOf,
        settings: { ...forceAtlas2.inferSettings(graph), ...settings },
      });
  }
}

export interface LayoutOptions {
  seed?: number;
  /** The attribute `"circlepack"` groups by. */
  groupBy?: string;
  /** Synchronous ForceAtlas2 iterations. */
  iterations?: number;
  settings?: ForceAtlas2Settings;
}

/** Moves the nodes to a layout at once. */
export function applyLayout(graph: GraphInstance, type: GraphLayoutType, options?: LayoutOptions): void {
  const target = computeLayout(graph, type, options);
  graph.updateEachNodeAttributes((node, a) => ({ ...a, ...target[node] }), { attributes: ["x", "y"] });
}

export interface CommunityOptions {
  /** Where the community goes. Default `"community"`. */
  attribute?: string;
  /** Higher finds more, smaller communities. Default 1. */
  resolution?: number;
  seed?: number;
  /** The value written for the n-th largest community (0-based). Default `Group n+1`. */
  name?: (index: number) => string;
}

/** Louvain communities, renumbered largest first and written on the nodes. */
export function detectCommunities(
  graph: GraphInstance,
  { attribute = "community", resolution = 1, seed = 1, name = (i) => `Group ${i + 1}` }: CommunityOptions = {},
): { count: number; modularity: number } {
  if (graph.size === 0) {
    graph.updateEachNodeAttributes((_, a) => ({ ...a, [attribute]: name(0) }), { attributes: [attribute] });
    return { count: graph.order ? 1 : 0, modularity: 0 };
  }
  const result = louvain.detailed(graph, { resolution, rng: seededRandom(seed), getEdgeWeight: weightOf });
  const sizes = new Map<number, number>();
  for (const c of Object.values(result.communities)) sizes.set(c, (sizes.get(c) ?? 0) + 1);
  const rank = new Map(
    [...sizes.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([c], i) => [c, name(i)] as const),
  );
  graph.updateEachNodeAttributes(
    (node, a) => ({ ...a, [attribute]: rank.get(result.communities[node] ?? -1) ?? name(0) }),
    { attributes: [attribute] },
  );
  return { count: result.count, modularity: result.modularity };
}

/* ── GraphLayout ─────────────────────────────────────────────────────────── */

export interface GraphLayoutProps extends LayoutOptions {
  /** Controlled layout. */
  type?: GraphLayoutType;
  defaultType?: GraphLayoutType;
  onTypeChange?: (type: GraphLayoutType) => void;
  /** The layouts `GraphControls` offers. Default all four. */
  types?: readonly GraphLayoutType[];
  /** Start ForceAtlas2 on mount. Default `true`. */
  autoStart?: boolean;
  /** ForceAtlas2 stops by itself after this many ms; `null` runs until stopped. Default 4000. */
  duration?: number | null;
}

/** Places the nodes of the surrounding `Graph`. Renders nothing. */
function GraphLayout({
  type: typeProp,
  defaultType = "force",
  onTypeChange,
  types = ALL_TYPES,
  autoStart = true,
  duration = 4000,
  seed,
  groupBy,
  iterations,
  settings,
}: GraphLayoutProps) {
  const { graph, live, reduced, setLayout, invalidate, colorBy } = useGraph();
  const motion = useMotionPreset();
  const [typeState, setTypeState] = React.useState(defaultType);
  const type = typeProp ?? typeState;
  const [running, setRunning] = React.useState(false);
  // The worker belongs to one graph: a new graph gets a new worker.
  const worker = React.useRef<{ graph: GraphInstance; supervisor: FA2LayoutSupervisor } | null>(null);
  // ms of ForceAtlas2 left before it stops by itself; counted only while it really runs.
  const remaining = React.useRef<number | null>(null);
  const resumedAt = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tween = React.useRef(0);
  const options = { seed, groupBy: groupBy ?? colorBy, iterations, settings };
  const optionsRef = React.useRef(options);
  optionsRef.current = options;
  const liveRef = React.useRef(live);
  liveRef.current = live;
  const disposed = React.useRef(false);
  const graphRef = React.useRef(graph);
  graphRef.current = graph;
  const placed = React.useRef(false);

  const stop = React.useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    remaining.current = null;
    worker.current?.supervisor.stop();
    setRunning(false);
  }, []);

  /** Runs the worker now, and arms the auto-stop for the time still left. */
  const resume = React.useCallback(() => {
    const w = worker.current?.supervisor;
    if (!w) return;
    if (!w.isRunning()) w.start();
    clearTimeout(timer.current);
    resumedAt.current = performance.now();
    if (remaining.current !== null) timer.current = setTimeout(stop, remaining.current);
  }, [stop]);

  /** Off screen: stops the worker and keeps the time left. */
  const pause = React.useCallback(() => {
    const w = worker.current?.supervisor;
    if (w?.isRunning()) w.stop();
    if (timer.current !== undefined && remaining.current !== null) {
      remaining.current = Math.max(0, remaining.current - (performance.now() - resumedAt.current));
    }
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  const start = React.useCallback(async () => {
    cancelAnimationFrame(tween.current);
    const canAnimate = !reduced && typeof Worker !== "undefined";
    if (!canAnimate) {
      applyLayout(graph, "force", optionsRef.current);
      invalidate();
      return;
    }
    if (worker.current && worker.current.graph !== graph) {
      worker.current.supervisor.kill();
      worker.current = null;
    }
    if (!worker.current) {
      const { default: Supervisor } = await import("graphology-layout-forceatlas2/worker");
      if (disposed.current || graphRef.current !== graph) return;
      worker.current = {
        graph,
        supervisor: new Supervisor(graph, {
          getEdgeWeight: weightOf,
          settings: { ...forceAtlas2.inferSettings(graph), ...optionsRef.current.settings },
        }),
      };
    }
    remaining.current = duration;
    setRunning(true);
    if (liveRef.current) resume();
  }, [graph, reduced, duration, invalidate, resume]);

  const moveTo = React.useCallback(
    (next: GraphLayoutType) => {
      stop();
      if (next === "force") return;
      const target = computeLayout(graph, next, optionsRef.current);
      const ms = reduced ? 0 : motion.duration.slower * 1000;
      if (!ms) {
        graph.updateEachNodeAttributes((node, a) => ({ ...a, ...target[node] }), { attributes: ["x", "y"] });
        invalidate();
        return;
      }
      const from = new Map<string, { x: number; y: number }>();
      graph.forEachNode((node, a) => from.set(node, { x: Number(a.x) || 0, y: Number(a.y) || 0 }));
      const t0 = performance.now();
      cancelAnimationFrame(tween.current);
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
        graph.updateEachNodeAttributes(
          (node, a) => {
            const p = from.get(node);
            const q = target[node];
            if (!p || !q) return a;
            return { ...a, x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e };
          },
          { attributes: ["x", "y"] },
        );
        if (k < 1) tween.current = requestAnimationFrame(step);
        else invalidate();
      };
      tween.current = requestAnimationFrame(step);
    },
    [graph, reduced, motion.duration.slower, stop, invalidate],
  );

  // A new graph or a new layout: place the nodes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `start` and `moveTo` follow the graph; `autoStart` is read on change only.
  React.useEffect(() => {
    if (type !== "force") moveTo(type);
    else if (autoStart || placed.current) void start();
    placed.current = true;
  }, [graph, type]);

  // Off screen or hidden tab: pause the worker, resume when back.
  React.useEffect(() => {
    if (!worker.current || !running) return;
    if (live) resume();
    else pause();
  }, [live, running, resume, pause]);

  React.useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      clearTimeout(timer.current);
      cancelAnimationFrame(tween.current);
      worker.current?.supervisor.kill();
      worker.current = null;
    };
  }, []);

  const setType = React.useCallback(
    (next: GraphLayoutType) => {
      setTypeState(next);
      onTypeChange?.(next);
      if (next === "force" && next === type) void start();
    },
    [onTypeChange, type, start],
  );

  React.useEffect(() => {
    setLayout({ type, types, running, setType, start: () => void start(), stop });
  }, [setLayout, type, types, running, setType, start, stop]);
  React.useEffect(() => () => setLayout(null), [setLayout]);

  return null;
}

/* ── GraphCommunities ────────────────────────────────────────────────────── */

export interface GraphCommunitiesProps extends CommunityOptions {
  onDetect?: (result: { count: number; modularity: number }) => void;
}

/** Runs Louvain on the surrounding graph's nodes and writes the community on each. Renders nothing. */
function GraphCommunities({
  attribute = "community",
  resolution = 1,
  seed = 1,
  name,
  onDetect,
}: GraphCommunitiesProps) {
  const { graph, invalidate } = useGraph();
  const onDetectRef = React.useRef(onDetect);
  onDetectRef.current = onDetect;
  const nameRef = React.useRef(name);
  nameRef.current = name;
  // Runs during render's commit, before the first paint, so the first colours are the communities'.
  React.useLayoutEffect(() => {
    const result = detectCommunities(graph, {
      attribute,
      resolution,
      seed,
      ...(nameRef.current ? { name: nameRef.current } : {}),
    });
    onDetectRef.current?.(result);
    invalidate();
  }, [graph, attribute, resolution, seed, invalidate]);
  return null;
}

export { GraphCommunities, GraphLayout };
