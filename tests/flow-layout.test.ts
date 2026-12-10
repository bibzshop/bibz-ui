/**
 * `layoutFlow` with both engines: no overlap, the direction is honoured, and
 * ELK sizes a group around its children (positions stay relative to it).
 */
import type { Edge, Node } from "@xyflow/react";
import { describe, expect, it } from "vitest";

import { layoutFlow } from "@/registry/flow/ui/flow/flow-layout";

const node = (id: string, parentId?: string): Node => ({
  id,
  position: { x: 0, y: 0 },
  data: {},
  measured: { width: 120, height: 40 },
  ...(parentId ? { parentId } : {}),
});
const edge = (source: string, target: string): Edge => ({ id: `${source}-${target}`, source, target });

const NODES = [node("a"), node("b"), node("c"), node("d")];
const EDGES = [edge("a", "b"), edge("a", "c"), edge("b", "d"), edge("c", "d")];

const overlaps = (nodes: Node[]) =>
  nodes.some((p, i) =>
    nodes.some(
      (q, j) => i < j && Math.abs(p.position.x - q.position.x) < 120 && Math.abs(p.position.y - q.position.y) < 40,
    ),
  );

describe.each(["dagre", "elk"] as const)("layoutFlow (%s)", (engine) => {
  it("lays a DAG out top to bottom without overlap", async () => {
    const out = await layoutFlow(NODES, EDGES, { engine, direction: "TB" });
    const y = Object.fromEntries(out.map((n) => [n.id, n.position.y]));
    expect(overlaps(out)).toBe(false);
    expect(y.a).toBeLessThan(y.b ?? 0);
    expect(y.b).toBeLessThan(y.d ?? 0);
    expect(out[0]?.sourcePosition).toBe("bottom");
  });

  it("lays it out left to right", async () => {
    const out = await layoutFlow(NODES, EDGES, { engine, direction: "LR" });
    const x = Object.fromEntries(out.map((n) => [n.id, n.position.x]));
    expect(x.a).toBeLessThan(x.d ?? 0);
    expect(out[0]?.targetPosition).toBe("left");
  });

  it("wraps a group around its children", async () => {
    const nodes = [node("g"), node("x", "g"), node("y", "g"), node("z")];
    const out = await layoutFlow(nodes, [edge("x", "y"), edge("y", "z")], { engine, direction: "LR" });
    const g = out.find((n) => n.id === "g");
    expect(g?.width).toBeGreaterThan(240);
    for (const id of ["x", "y"]) {
      const c = out.find((n) => n.id === id);
      expect(c?.position.x).toBeGreaterThanOrEqual(0);
      expect((c?.position.x ?? 0) + 120).toBeLessThanOrEqual(g?.width ?? 0);
    }
  });
});
