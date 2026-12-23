/**
 * The graph as a still SVG: what `Graph` shows before WebGL is up, in a test
 * DOM, without WebGL, or with `renderer="static"`. Same positions, colours
 * from the same roles (`var(--cat-n)` straight in the SVG, so the style
 * applies without JS), the largest labels, hidden categories and the
 * neighbour highlight around the hovered or selected node; a click selects.
 */
"use client";

import * as React from "react";

import { useGraph } from "@/registry/graph/ui/graph/graph";

const MAX_LABELS = 12;

export function GraphStatic() {
  const {
    graph,
    colorBy,
    colorOf,
    hidden,
    selected,
    select,
    sizes,
    version,
    directed,
    hover,
    setHover,
    spotlight,
    root,
  } = useGraph();
  const [moved, setMoved] = React.useState(0);
  const arrowId = `graph-arrow-${React.useId().replace(/:/g, "")}`;

  React.useEffect(() => {
    let frame = 0;
    const onMove = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setMoved((n) => n + 1);
      });
    };
    graph.on("eachNodeAttributesUpdated", onMove);
    graph.on("nodeAttributesUpdated", onMove);
    return () => {
      cancelAnimationFrame(frame);
      graph.off("eachNodeAttributesUpdated", onMove);
      graph.off("nodeAttributesUpdated", onMove);
    };
  }, [graph]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `moved` and `version` stand for positions and structure.
  const scene = React.useMemo(() => {
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    const nodes: { key: string; x: number; y: number; r: number; color: string; label: string; off: boolean }[] = [];
    graph.forEachNode((key, a) => {
      const x = Number(a.x) || 0;
      const y = -(Number(a.y) || 0);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      nodes.push({
        key,
        x,
        y,
        r: sizes.get(key) ?? 6,
        color: colorOf(a[colorBy]),
        label: a.label === undefined ? "" : String(a.label),
        off: hidden.has(String(a[colorBy] ?? "")),
      });
    });
    if (!nodes.length) return null;
    const span = Math.max(maxX - minX, maxY - minY, 1);
    // Sizes are px on a ~600px wide canvas.
    const unit = span / 600;
    const pad = span * 0.06;
    const byKey = new Map(nodes.map((n) => [n.key, n]));
    const edges: { key: string; x1: number; y1: number; x2: number; y2: number; s: string; t: string }[] = [];
    graph.forEachEdge((key, _a, s, t) => {
      const a = byKey.get(s);
      const b = byKey.get(t);
      if (!a || !b || a.off || b.off) return;
      edges.push({ key, x1: a.x, y1: a.y, x2: b.x, y2: b.y, s, t });
    });
    const labelled = new Set(
      [...nodes]
        .filter((n) => n.label && !n.off)
        .sort((a, b) => b.r - a.r)
        .slice(0, MAX_LABELS)
        .map((n) => n.key),
    );
    return {
      viewBox: `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`,
      unit,
      nodes,
      edges,
      labelled,
    };
  }, [graph, colorBy, colorOf, hidden, sizes, version, moved]);

  if (!scene) return null;
  const centre = hover?.node ?? (spotlight ? null : selected);
  const near =
    centre && graph.hasNode(centre)
      ? new Set([centre, ...graph.neighbors(centre)])
      : !hover && spotlight
        ? new Set(graph.filterNodes((_, a) => spotlight.includes(String(a[colorBy] ?? ""))))
        : null;
  const lit = (s: string, t: string) => (centre ? s === centre || t === centre : near?.has(s) && near.has(t));
  const fade = "transition-opacity duration-fast motion-reduced:transition-none";
  const { unit } = scene;

  return (
    <svg
      data-slot="graph-static"
      viewBox={scene.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 size-full"
      onClick={(event) => {
        if (event.target === event.currentTarget) select(null);
      }}
    >
      {directed ? (
        <defs>
          <marker id={arrowId} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 10 5 0 10z" style={{ fill: "var(--text-subtle)" }} />
          </marker>
        </defs>
      ) : null}
      <g style={{ stroke: "color-mix(in oklab, var(--text-subtle) 45%, transparent)" }} strokeWidth={unit}>
        {scene.edges.map((e) => (
          <line
            key={e.key}
            x1={e.x1}
            y1={e.y1}
            x2={e.x2}
            y2={e.y2}
            className={fade}
            style={
              near && centre && lit(e.s, e.t) ? { stroke: colorOf(graph.getNodeAttribute(centre, colorBy)) } : undefined
            }
            strokeWidth={near && centre && lit(e.s, e.t) ? unit * 1.6 : undefined}
            opacity={near && !lit(e.s, e.t) ? 0.08 : 1}
            markerEnd={directed ? `url(#${arrowId})` : undefined}
          />
        ))}
      </g>
      {scene.nodes.map((n) =>
        n.off ? null : (
          <circle
            key={n.key}
            data-node={n.key}
            cx={n.x}
            cy={n.y}
            r={n.r * unit}
            opacity={near && !near.has(n.key) ? 0.16 : 1}
            style={{
              fill: n.color,
              stroke: n.key === selected ? "var(--primary)" : "var(--surface-sunken)",
            }}
            strokeWidth={(n.key === selected ? 3 : 1.25) * unit}
            className={`cursor-pointer ${fade}`}
            onClick={() => select(n.key === selected ? null : n.key)}
            onPointerEnter={(event) => {
              const box = root.current?.getBoundingClientRect();
              if (box) setHover({ node: n.key, x: event.clientX - box.left, y: event.clientY - box.top });
            }}
            onPointerLeave={() => setHover(null)}
          />
        ),
      )}
      <g className="pointer-events-none" style={{ fill: "var(--text)" }} fontSize={12 * unit} fontWeight={500}>
        {scene.nodes.map((n) =>
          scene.labelled.has(n.key) || n.key === selected || n.key === centre ? (
            <text
              key={n.key}
              x={n.x + (n.r + 3) * unit}
              y={n.y}
              dominantBaseline="middle"
              className={fade}
              // The canvas's ground around the letters, so a link never crosses a name.
              style={{ stroke: "var(--surface-sunken)", paintOrder: "stroke" }}
              strokeWidth={3 * unit}
              strokeLinejoin="round"
              opacity={near && !near.has(n.key) ? 0.2 : 1}
            >
              {n.label}
            </text>
          ) : null,
        )}
      </g>
    </svg>
  );
}
