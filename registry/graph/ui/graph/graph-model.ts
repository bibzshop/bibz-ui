/**
 * The data side of `Graph`: plain nodes and edges to a graphology instance,
 * the category order (which `--cat-*` slot a value wears), the size mapping
 * (by degree, by an attribute or fixed) and a seeded random for layouts and
 * fixtures that must come out the same on every render.
 */
import Graph from "graphology";
import type { AbstractGraph, Attributes } from "graphology-types";

export type GraphInstance = AbstractGraph<Attributes, Attributes, Attributes>;

export interface GraphNodeInput {
  id: string;
  label?: string;
  /** The value the colour and the legend follow (see `colorBy`). */
  category?: string;
  /** A fixed size in px; `nodeSize` mappings ignore it. */
  size?: number;
  x?: number;
  y?: number;
  [attribute: string]: unknown;
}

export interface GraphEdgeInput {
  id?: string;
  source: string;
  target: string;
  /** Strength of the tie: ForceAtlas2, Louvain and `edgeSize` read it. */
  weight?: number;
  label?: string;
  [attribute: string]: unknown;
}

export type GraphSizeMapping =
  | number
  | {
      /** `"degree"` (links), or a numeric node attribute such as `"weight"` or `"citations"`. */
      by: "degree" | (string & {});
      /** Smallest and largest size, px. Default `[2.5, 12]`. */
      range?: [number, number];
    };

export type GraphEdgeSizeMapping = number | { by: "weight" | (string & {}); range?: [number, number] };

/** A small, fast, seeded PRNG (mulberry32): same seed, same sequence. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds a graphology graph from plain arrays. Missing positions get a seeded spot on a disc. */
export function toGraph(
  nodes: readonly GraphNodeInput[],
  edges: readonly GraphEdgeInput[] = [],
  { directed = false, seed = 1 }: { directed?: boolean; seed?: number } = {},
): GraphInstance {
  const graph = new Graph({ type: directed ? "directed" : "undirected", multi: false, allowSelfLoops: false });
  const random = seededRandom(seed);
  for (const { id, ...attributes } of nodes) {
    if (graph.hasNode(id)) continue;
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 100;
    graph.addNode(id, {
      ...attributes,
      x: attributes.x ?? Math.cos(angle) * radius,
      y: attributes.y ?? Math.sin(angle) * radius,
    });
  }
  for (const { id, source, target, ...attributes } of edges) {
    if (source === target || !graph.hasNode(source) || !graph.hasNode(target)) continue;
    if (graph.hasEdge(source, target)) continue;
    if (id && !graph.hasEdge(id)) graph.addEdgeWithKey(id, source, target, attributes);
    else graph.addEdge(source, target, attributes);
  }
  return graph;
}

/** Gives every node without a numeric `x`/`y` a seeded position, so a renderer can draw it. */
export function ensurePositions(graph: GraphInstance, seed = 1): void {
  const random = seededRandom(seed);
  graph.forEachNode((node, a) => {
    if (typeof a.x === "number" && typeof a.y === "number") return;
    graph.mergeNodeAttributes(node, { x: random() * 200 - 100, y: random() * 200 - 100 });
  });
}

/**
 * The distinct values of `attribute`, in the order given, then by how many
 * nodes carry them (largest first): the first eight get `--cat-1…8`, the
 * rest fold into `--cat-other`.
 */
export function categoriesOf(graph: GraphInstance, attribute: string, order: readonly string[] = []): string[] {
  const counts = new Map<string, number>();
  graph.forEachNode((_, a) => {
    const value = a[attribute];
    if (value === undefined || value === null || value === "") return;
    const key = String(value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  const known = order.filter((c) => counts.has(c));
  const rest = [...counts.keys()]
    .filter((c) => !order.includes(c))
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
  return [...known, ...rest];
}

export function countByCategory(graph: GraphInstance, attribute: string): Map<string, number> {
  const counts = new Map<string, number>();
  graph.forEachNode((_, a) => {
    const key = a[attribute] === undefined ? "" : String(a[attribute]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return counts;
}

/**
 * The role of category `index` out of `count`. Up to five categories wear the
 * style's own series (`--chart-1…5`), so a monochrome style stays one; past
 * five, the first eight get `--cat-1…8` and the rest `--cat-other` (never cycled).
 */
export function categorySlot(index: number, count = Number.POSITIVE_INFINITY): string {
  if (count <= 5 && index >= 0 && index < 5) return `--chart-${index + 1}`;
  return index >= 0 && index < 8 ? `--cat-${index + 1}` : "--cat-other";
}

function numeric(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function scaler(values: number[], [min, max]: [number, number]): (v: number) => number {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const v of values) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (!Number.isFinite(lo) || hi === lo) return () => (min + max) / 2;
  // Square root: area, not radius, grows with the value.
  const span = Math.sqrt(hi - lo);
  return (v) => min + ((max - min) * Math.sqrt(Math.max(0, v - lo))) / span;
}

/** One size per node, px. */
export function nodeSizes(graph: GraphInstance, mapping: GraphSizeMapping = 6): Map<string, number> {
  const sizes = new Map<string, number>();
  if (typeof mapping === "number") {
    graph.forEachNode((node, a) => sizes.set(node, numeric(a.size) ?? mapping));
    return sizes;
  }
  const raw = new Map<string, number>();
  graph.forEachNode((node, a) => {
    raw.set(node, mapping.by === "degree" ? graph.degree(node) : (numeric(a[mapping.by]) ?? 0));
  });
  const scale = scaler([...raw.values()], mapping.range ?? [2.5, 12]);
  for (const [node, v] of raw) sizes.set(node, scale(v));
  return sizes;
}

/** A function from edge attributes to a thickness, px. */
export function edgeSizer(graph: GraphInstance, mapping: GraphEdgeSizeMapping = 1): (a: Attributes) => number {
  if (typeof mapping === "number") return (a) => numeric(a.size) ?? mapping;
  const values: number[] = [];
  graph.forEachEdge((_, a) => {
    const v = numeric(a[mapping.by]);
    if (v !== undefined) values.push(v);
  });
  const scale = scaler(values, mapping.range ?? [0.5, 4]);
  return (a) => scale(numeric(a[mapping.by]) ?? 0);
}
