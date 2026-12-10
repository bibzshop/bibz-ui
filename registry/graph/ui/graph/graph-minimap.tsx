/**
 * Graph minimap — the whole graph in miniature with the camera's view as a
 * frame; click or drag in it to move there. Drawn on a 2D canvas in the
 * style's colours (re-read on theme change), redrawn after each frame of the
 * surrounding `Graph`; it only follows the camera once WebGL is up.
 *
 * Main props: `width` and `height` (px, default 168 × 112), plus
 * `GraphPanel`'s `position` (default `"bottom-right"`) and `variant`.
 */
"use client";

import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { GraphPanel, type GraphPanelProps, useGraph } from "@/registry/graph/ui/graph/graph";
import { type GraphTheme, readGraphTheme, watchGraphTheme } from "@/registry/graph/ui/graph/graph-theme";

export interface GraphMinimapProps extends Omit<GraphPanelProps, "children" | "asChild"> {
  width?: number;
  height?: number;
}

function GraphMinimap({
  width = 168,
  height = 112,
  position = "bottom-right",
  className,
  ...props
}: GraphMinimapProps) {
  const { graph, renderer, colorBy, categories, hidden, version } = useGraph();
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const frame = React.useRef<{ minX: number; minY: number; k: number; ox: number; oy: number } | null>(null);
  const [theme, setTheme] = React.useState<GraphTheme | null>(null);

  React.useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const read = () => setTheme(readGraphTheme(el.parentElement ?? el));
    read();
    return watchGraphTheme(el, read);
  }, []);

  const draw = React.useCallback(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !theme) return;
    const dpr = window.devicePixelRatio || 1;
    if (el.width !== width * dpr) {
      el.width = width * dpr;
      el.height = height * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    graph.forEachNode((_, a) => {
      const x = Number(a.x) || 0;
      const y = -(Number(a.y) || 0);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    });
    if (!Number.isFinite(minX)) return;
    const pad = 6;
    const k = Math.min(
      (width - pad * 2) / Math.max(maxX - minX, 1e-6),
      (height - pad * 2) / Math.max(maxY - minY, 1e-6),
    );
    const ox = (width - (maxX - minX) * k) / 2;
    const oy = (height - (maxY - minY) * k) / 2;
    frame.current = { minX, minY, k, ox, oy };
    const slot = new Map(categories.map((c, i) => [c, i]));
    graph.forEachNode((_, a) => {
      const value = a[colorBy];
      if (value !== undefined && hidden.has(String(value))) return;
      const i = value === undefined ? -1 : (slot.get(String(value)) ?? 8);
      ctx.fillStyle = i < 0 ? theme.node : i < 8 ? (theme.categories[i] ?? theme.other) : theme.other;
      ctx.fillRect(ox + ((Number(a.x) || 0) - minX) * k - 1, oy + (-(Number(a.y) || 0) - minY) * k - 1, 2, 2);
    });
    if (!renderer) return;
    const { width: w, height: h } = renderer.getDimensions();
    const p = renderer.viewportToGraph({ x: 0, y: 0 });
    const q = renderer.viewportToGraph({ x: w, y: h });
    const x0 = ox + (Math.min(p.x, q.x) - minX) * k;
    const y0 = oy + (Math.min(-p.y, -q.y) - minY) * k;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, y0, Math.abs(q.x - p.x) * k, Math.abs(q.y - p.y) * k);
  }, [graph, renderer, theme, width, height, colorBy, categories, hidden]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` stands for the graph's content.
  React.useEffect(() => {
    draw();
    let raf = 0;
    const schedule = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          draw();
        });
    };
    renderer?.on("afterRender", schedule);
    graph.on("eachNodeAttributesUpdated", schedule);
    return () => {
      cancelAnimationFrame(raf);
      renderer?.off("afterRender", schedule);
      graph.off("eachNodeAttributesUpdated", schedule);
    };
  }, [draw, renderer, graph, version]);

  const moveTo = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const f = frame.current;
    if (!renderer || !f) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left - f.ox) / f.k + f.minX;
    const y = -((event.clientY - box.top - f.oy) / f.k + f.minY);
    const target = renderer.graphToFramedGraph({ x, y });
    renderer.getCamera().setState({ x: target.x, y: target.y });
  };

  return (
    <GraphPanel position={position} className={cn("overflow-hidden p-0", className)} {...props}>
      <canvas
        ref={canvas}
        data-slot="graph-minimap"
        role="img"
        aria-label="Minimap"
        style={{ width, height }}
        className={cn("block touch-none", renderer && "cursor-crosshair")}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          moveTo(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) moveTo(e);
        }}
      />
    </GraphPanel>
  );
}

export { GraphMinimap };
