/**
 * Graph minimap — the whole graph in miniature, what the camera sees in full
 * ink and framed, the rest veiled; click or drag in it to move there. Drawn on a 2D canvas in the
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
import { categoryInk, type GraphTheme, readGraphTheme, watchGraphTheme } from "@/registry/graph/ui/graph/graph-theme";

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
    const pad = 10;
    const k = Math.min(
      (width - pad * 2) / Math.max(maxX - minX, 1e-6),
      (height - pad * 2) / Math.max(maxY - minY, 1e-6),
    );
    const ox = (width - (maxX - minX) * k) / 2;
    const oy = (height - (maxY - minY) * k) / 2;
    frame.current = { minX, minY, k, ox, oy };
    // A few large dots or many small ones: the miniature keeps the same grey.
    const dot = Math.min(2.25, Math.max(0.9, 26 / Math.sqrt(Math.max(1, graph.order))));
    const slot = new Map(categories.map((c, i) => [c, i]));
    graph.forEachNode((_, a) => {
      const value = a[colorBy];
      if (value !== undefined && hidden.has(String(value))) return;
      const i = value === undefined ? -1 : (slot.get(String(value)) ?? 8);
      ctx.fillStyle = categoryInk(theme, i, categories.length);
      ctx.beginPath();
      ctx.arc(ox + ((Number(a.x) || 0) - minX) * k, oy + (-(Number(a.y) || 0) - minY) * k, dot, 0, Math.PI * 2);
      ctx.fill();
    });
    if (!renderer) return;
    const { width: w, height: h } = renderer.getDimensions();
    const p = renderer.viewportToGraph({ x: 0, y: 0 });
    const q = renderer.viewportToGraph({ x: w, y: h });
    // Kept inside the pane: zoomed out, the frame is the pane's own edge.
    const x0 = Math.max(1, ox + (Math.min(p.x, q.x) - minX) * k);
    const y0 = Math.max(1, oy + (Math.min(-p.y, -q.y) - minY) * k);
    const x1 = Math.min(width - 1, ox + (Math.max(p.x, q.x) - minX) * k);
    const y1 = Math.min(height - 1, oy + (Math.max(-p.y, -q.y) - minY) * k);
    if (x1 <= x0 || y1 <= y0 || (x0 <= 1 && y0 <= 1 && x1 >= width - 1 && y1 >= height - 1)) return;
    const round = Math.min(theme.radius, 6, (x1 - x0) / 2, (y1 - y0) / 2);
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, round);
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = theme.halo;
    ctx.fill("evenodd");
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.roundRect(x0, y0, x1 - x0, y1 - y0, round);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.5 * theme.weight;
    ctx.stroke();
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
    <GraphPanel
      position={position}
      className={cn("overflow-hidden max-sm:hidden rounded-[min(var(--overlay-radius),1rem)] p-0", className)}
      {...props}
    >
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
