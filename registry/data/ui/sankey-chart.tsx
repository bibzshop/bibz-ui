"use client";
/**
 * SankeyChart — interactive multi-column flow diagram rendered in pure SVG with
 * zero third-party charting dependencies. Auto-assigns topological columns,
 * relaxes crossings, highlights upstream/downstream paths on hover or keyboard
 * focus, supports animated flow glints and `mode="dot"` pattern fills.
 *
 *   <SankeyChart nodes={nodes} links={links} formatValue={(n) => `$${n}k`} />
 */

import * as React from "react";
import { cn, useActiveEffect } from "@/registry/core/lib/utils";

export type SankeyTone =
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5"
  | "cat-1"
  | "cat-2"
  | "cat-3"
  | "cat-4"
  | "cat-5"
  | "cat-6"
  | "cat-7"
  | "cat-8"
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "muted";

const DEFAULT_TONES: readonly SankeyTone[] = ["cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8"];

function toneColor(tone: SankeyTone): string {
  if (tone === "muted") return "var(--muted-foreground)";
  return `var(--${tone})`;
}

export interface SankeyNode {
  id: string;
  label: string;
  /** Optional explicit column index (0-based). Computed topologically if omitted. */
  column?: number;
  /** Theme color token for the node and its outgoing flows. */
  tone?: SankeyTone;
  /** Optional minimum/explicit node magnitude when not derived solely from links. */
  value?: number;
  /** Optional subtitle shown in the gliding readout tooltip. */
  description?: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
  label?: string;
}

export interface SankeyChartProps extends Omit<React.ComponentProps<"div">, "children"> {
  nodes: readonly SankeyNode[];
  links: readonly SankeyLink[];
  /** Visual fill style: solid translucent ribbons (`"default"`) or dot-matrix pattern (`"dot"`). */
  mode?: "default" | "dot";
  /** Formats numeric values in labels and tooltips. */
  formatValue?: (n: number) => string;
  /** Animates a subtle pulse glint along active flow ribbons. Default true. */
  animated?: boolean;
  /** SVG viewport height in px. Default 320. */
  height?: number;
  /** Width of each node bar in px. Default 12. */
  nodeWidth?: number;
  /** Minimum vertical gap between nodes in the same column. Default 16. */
  nodePadding?: number;
  /** Accessible description for screen readers. */
  label?: string;
  onNodeClick?: (node: SankeyNode) => void;
  onLinkClick?: (link: SankeyLink) => void;
}

interface LayoutNode {
  node: SankeyNode;
  index: number;
  col: number;
  value: number;
  color: string;
  patternId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  inIndices: number[];
  outIndices: number[];
}

interface LayoutLink {
  link: SankeyLink;
  index: number;
  sourceIdx: number;
  targetIdx: number;
  value: number;
  thickness: number;
  y0Top: number;
  y0Bottom: number;
  y1Top: number;
  y1Bottom: number;
  ribbonPath: string;
  centerPath: string;
  midX: number;
  midY: number;
  color: string;
  patternId: string;
}

interface SankeyLayout {
  nodes: LayoutNode[];
  links: LayoutLink[];
  columns: LayoutNode[][];
  totalFlow: number;
}

const defaultFormat = (n: number) => n.toLocaleString("en", { maximumFractionDigits: 1 });

function computeSankeyLayout(
  rawNodes: readonly SankeyNode[],
  rawLinks: readonly SankeyLink[],
  width: number,
  height: number,
  nodeWidth: number,
  nodePadding: number,
  uid: string,
): SankeyLayout {
  if (!rawNodes.length) {
    return { nodes: [], links: [], columns: [], totalFlow: 0 };
  }

  const indexById = new Map<string, number>();
  rawNodes.forEach((n, i) => {
    indexById.set(n.id, i);
  });

  const validLinks: { link: SankeyLink; index: number; sourceIdx: number; targetIdx: number }[] = [];
  rawLinks.forEach((link, idx) => {
    const s = indexById.get(link.source);
    const t = indexById.get(link.target);
    if (s !== undefined && t !== undefined && s !== t && link.value > 0) {
      validLinks.push({ link, index: idx, sourceIdx: s, targetIdx: t });
    }
  });

  const inAdj: number[][] = Array.from({ length: rawNodes.length }, () => []);
  const outAdj: number[][] = Array.from({ length: rawNodes.length }, () => []);
  for (let i = 0; i < validLinks.length; i++) {
    const l = validLinks[i]!;
    outAdj[l.sourceIdx]!.push(i);
    inAdj[l.targetIdx]!.push(i);
  }

  // Assign topological column depths when `column` is not explicitly specified.
  const rawCols = rawNodes.map((n) => (n.column !== undefined ? n.column : 0));
  const hasExplicit = rawNodes.map((n) => n.column !== undefined);
  for (let pass = 0; pass < rawNodes.length; pass++) {
    let changed = false;
    for (const l of validLinks) {
      if (!hasExplicit[l.targetIdx]) {
        const nextCol = rawCols[l.sourceIdx]! + 1;
        if (nextCol > rawCols[l.targetIdx]!) {
          rawCols[l.targetIdx] = nextCol;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Normalize column numbers to contiguous 0..colCount-1.
  const distinctCols = [...new Set(rawCols)].sort((a, b) => a - b);
  const colMap = new Map(distinctCols.map((c, i) => [c, i]));
  const colCount = Math.max(1, distinctCols.length);

  // Node totals.
  const nodeValues = rawNodes.map((n, i) => {
    const inSum = inAdj[i]!.reduce((acc, li) => acc + validLinks[li]!.link.value, 0);
    const outSum = outAdj[i]!.reduce((acc, li) => acc + validLinks[li]!.link.value, 0);
    return Math.max(inSum, outSum, n.value ?? 0, 0);
  });

  const padX = 12;
  const padY = 16;
  const innerW = Math.max(120, width - padX * 2);
  const innerH = Math.max(80, height - padY * 2);

  const columns: LayoutNode[][] = Array.from({ length: colCount }, () => []);
  const layoutNodes: LayoutNode[] = rawNodes.map((node, i) => {
    const col = colMap.get(rawCols[i]!) ?? 0;
    const tone = node.tone ?? DEFAULT_TONES[i % DEFAULT_TONES.length]!;
    const color = toneColor(tone);
    const x = colCount === 1 ? padX + (innerW - nodeWidth) / 2 : padX + (col / (colCount - 1)) * (innerW - nodeWidth);

    const ln: LayoutNode = {
      node,
      index: i,
      col,
      value: nodeValues[i]!,
      color,
      patternId: `${uid}-sankey-dot-${i}`,
      x,
      y: padY,
      width: nodeWidth,
      height: 8,
      inIndices: inAdj[i]!,
      outIndices: outAdj[i]!,
    };
    columns[col]!.push(ln);
    return ln;
  });

  // Shared vertical pixels-per-unit scale across all columns.
  let ky = Number.POSITIVE_INFINITY;
  for (const col of columns) {
    if (!col.length) continue;
    const sum = col.reduce((acc, n) => acc + n.value, 0);
    const gaps = Math.max(0, col.length - 1) * nodePadding;
    const avail = Math.max(24, innerH - gaps);
    if (sum > 0) {
      ky = Math.min(ky, avail / sum);
    }
  }
  if (!Number.isFinite(ky) || ky <= 0) ky = 1;

  const placeColumn = (col: LayoutNode[]) => {
    for (const n of col) {
      n.height = Math.max(6, n.value * ky);
    }
    const totalH = col.reduce((acc, n) => acc + n.height, 0) + Math.max(0, col.length - 1) * nodePadding;
    let cursor = padY + Math.max(0, (innerH - totalH) / 2);
    for (const n of col) {
      n.y = cursor;
      cursor += n.height + nodePadding;
    }
  };

  for (const col of columns) placeColumn(col);

  // Barycenter relaxation passes to reduce ribbon crossings.
  for (let iter = 0; iter < 3; iter++) {
    for (let c = 1; c < colCount; c++) {
      const col = columns[c]!;
      col.sort((a, b) => {
        const score = (ln: LayoutNode) => {
          if (!ln.inIndices.length) return ln.y + ln.height / 2;
          let num = 0;
          let den = 0;
          for (const li of ln.inIndices) {
            const vl = validLinks[li]!;
            const src = layoutNodes[vl.sourceIdx]!;
            num += (src.y + src.height / 2) * vl.link.value;
            den += vl.link.value;
          }
          return den > 0 ? num / den : ln.y + ln.height / 2;
        };
        return score(a) - score(b);
      });
      placeColumn(col);
    }
    for (let c = colCount - 2; c >= 0; c--) {
      const col = columns[c]!;
      col.sort((a, b) => {
        const score = (ln: LayoutNode) => {
          if (!ln.outIndices.length) return ln.y + ln.height / 2;
          let num = 0;
          let den = 0;
          for (const li of ln.outIndices) {
            const vl = validLinks[li]!;
            const dst = layoutNodes[vl.targetIdx]!;
            num += (dst.y + dst.height / 2) * vl.link.value;
            den += vl.link.value;
          }
          return den > 0 ? num / den : ln.y + ln.height / 2;
        };
        return score(a) - score(b);
      });
      placeColumn(col);
    }
  }

  // Stack link offsets along source right edges and target left edges.
  const srcOffsets = new Map<number, number>();
  const dstOffsets = new Map<number, number>();

  for (const n of layoutNodes) {
    const outSorted = [...n.outIndices].sort((ia, ib) => {
      const ta = layoutNodes[validLinks[ia]!.targetIdx]!;
      const tb = layoutNodes[validLinks[ib]!.targetIdx]!;
      return ta.y - tb.y;
    });
    const outTotal = outSorted.reduce((acc, li) => acc + validLinks[li]!.link.value, 0);
    const outScale = outTotal > 0 ? n.height / outTotal : 0;
    let cy = n.y;
    for (const li of outSorted) {
      srcOffsets.set(li, cy);
      cy += validLinks[li]!.link.value * outScale;
    }

    const inSorted = [...n.inIndices].sort((ia, ib) => {
      const sa = layoutNodes[validLinks[ia]!.sourceIdx]!;
      const sb = layoutNodes[validLinks[ib]!.sourceIdx]!;
      return sa.y - sb.y;
    });
    const inTotal = inSorted.reduce((acc, li) => acc + validLinks[li]!.link.value, 0);
    const inScale = inTotal > 0 ? n.height / inTotal : 0;
    let ty = n.y;
    for (const li of inSorted) {
      dstOffsets.set(li, ty);
      ty += validLinks[li]!.link.value * inScale;
    }
  }

  const layoutLinks: LayoutLink[] = validLinks.map((vl, li) => {
    const src = layoutNodes[vl.sourceIdx]!;
    const dst = layoutNodes[vl.targetIdx]!;
    const srcTotal = src.outIndices.reduce((a, i) => a + validLinks[i]!.link.value, 0);
    const dstTotal = dst.inIndices.reduce((a, i) => a + validLinks[i]!.link.value, 0);
    const t0 = Math.max(1.5, srcTotal > 0 ? (vl.link.value / srcTotal) * src.height : vl.link.value * ky);
    const t1 = Math.max(1.5, dstTotal > 0 ? (vl.link.value / dstTotal) * dst.height : vl.link.value * ky);
    const y0Top = srcOffsets.get(li) ?? src.y;
    const y0Bottom = y0Top + t0;
    const y1Top = dstOffsets.get(li) ?? dst.y;
    const y1Bottom = y1Top + t1;

    const x0 = src.x + src.width;
    const x1 = dst.x;
    const cx = (x0 + x1) / 2;

    const y0Mid = (y0Top + y0Bottom) / 2;
    const y1Mid = (y1Top + y1Bottom) / 2;

    const ribbonPath = [
      `M ${x0.toFixed(2)} ${y0Top.toFixed(2)}`,
      `C ${cx.toFixed(2)} ${y0Top.toFixed(2)}, ${cx.toFixed(2)} ${y1Top.toFixed(2)}, ${x1.toFixed(2)} ${y1Top.toFixed(2)}`,
      `L ${x1.toFixed(2)} ${y1Bottom.toFixed(2)}`,
      `C ${cx.toFixed(2)} ${y1Bottom.toFixed(2)}, ${cx.toFixed(2)} ${y0Bottom.toFixed(2)}, ${x0.toFixed(2)} ${y0Bottom.toFixed(2)}`,
      "Z",
    ].join(" ");

    const centerPath = `M ${x0.toFixed(2)} ${y0Mid.toFixed(2)} C ${cx.toFixed(2)} ${y0Mid.toFixed(2)}, ${cx.toFixed(2)} ${y1Mid.toFixed(2)}, ${x1.toFixed(2)} ${y1Mid.toFixed(2)}`;

    return {
      link: vl.link,
      index: li,
      sourceIdx: vl.sourceIdx,
      targetIdx: vl.targetIdx,
      value: vl.link.value,
      thickness: (t0 + t1) / 2,
      y0Top,
      y0Bottom,
      y1Top,
      y1Bottom,
      ribbonPath,
      centerPath,
      midX: cx,
      midY: (y0Mid + y1Mid) / 2,
      color: src.color,
      patternId: src.patternId,
    };
  });

  const firstColTotal = (columns[0] ?? []).reduce((acc, n) => acc + n.value, 0);
  const totalFlow = firstColTotal || Math.max(...layoutNodes.map((n) => n.value), 1);

  return { nodes: layoutNodes, links: layoutLinks, columns, totalFlow };
}

function collectConnected(
  layout: SankeyLayout,
  startNodeIdx: number | null,
  startLinkIdx: number | null,
): { nodes: Set<number>; links: Set<number> } | null {
  if (startNodeIdx === null && startLinkIdx === null) return null;

  const activeNodes = new Set<number>();
  const activeLinks = new Set<number>();

  const walkUpstream = (nodeIdx: number) => {
    const queue = [nodeIdx];
    const seen = new Set<number>([nodeIdx]);
    while (queue.length) {
      const curr = queue.shift()!;
      activeNodes.add(curr);
      const ln = layout.nodes[curr];
      if (!ln) continue;
      for (const li of ln.inIndices) {
        activeLinks.add(li);
        const srcIdx = layout.links[li]!.sourceIdx;
        if (!seen.has(srcIdx)) {
          seen.add(srcIdx);
          queue.push(srcIdx);
        }
      }
    }
  };

  const walkDownstream = (nodeIdx: number) => {
    const queue = [nodeIdx];
    const seen = new Set<number>([nodeIdx]);
    while (queue.length) {
      const curr = queue.shift()!;
      activeNodes.add(curr);
      const ln = layout.nodes[curr];
      if (!ln) continue;
      for (const li of ln.outIndices) {
        activeLinks.add(li);
        const dstIdx = layout.links[li]!.targetIdx;
        if (!seen.has(dstIdx)) {
          seen.add(dstIdx);
          queue.push(dstIdx);
        }
      }
    }
  };

  if (startNodeIdx !== null) {
    walkUpstream(startNodeIdx);
    walkDownstream(startNodeIdx);
  } else if (startLinkIdx !== null) {
    const link = layout.links[startLinkIdx];
    if (link) {
      activeLinks.add(startLinkIdx);
      walkUpstream(link.sourceIdx);
      walkDownstream(link.targetIdx);
    }
  }

  return { nodes: activeNodes, links: activeLinks };
}

type ActiveTarget = { kind: "node"; index: number } | { kind: "link"; index: number } | null;

function SankeyChart({
  nodes,
  links,
  mode: modeProp,
  formatValue = defaultFormat,
  animated = true,
  height = 320,
  nodeWidth = 12,
  nodePadding = 16,
  label = "Sankey flow diagram",
  onNodeClick,
  onLinkClick,
  className,
  ...props
}: SankeyChartProps) {
  const activeEffect = useActiveEffect();
  const mode = modeProp ?? (activeEffect === "dot" || activeEffect === "dither" ? "dot" : "default");
  const uid = React.useId().replace(/:/g, "");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const nodeRefs = React.useRef<Map<number, SVGGElement>>(new Map());
  const [width, setWidth] = React.useState(680);
  const [active, setActive] = React.useState<ActiveTarget>(null);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const next = Math.round(el.clientWidth);
      if (next > 0) setWidth(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = React.useMemo(
    () => computeSankeyLayout(nodes, links, width, height, nodeWidth, nodePadding, uid),
    [nodes, links, width, height, nodeWidth, nodePadding, uid],
  );

  const highlight = React.useMemo(
    () =>
      collectConnected(
        layout,
        active?.kind === "node" ? active.index : null,
        active?.kind === "link" ? active.index : null,
      ),
    [layout, active],
  );

  const focusNodeAt = (colIdx: number, rowIdx: number) => {
    const col = layout.columns[colIdx];
    if (!col || !col.length) return;
    const clamped = Math.max(0, Math.min(col.length - 1, rowIdx));
    const target = col[clamped];
    if (!target) return;
    setActive({ kind: "node", index: target.index });
    nodeRefs.current.get(target.index)?.focus();
  };

  const handleNodeKeyDown = (e: React.KeyboardEvent, ln: LayoutNode) => {
    const col = layout.columns[ln.col] ?? [];
    const rowIdx = col.findIndex((item) => item.index === ln.index);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusNodeAt(ln.col, rowIdx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusNodeAt(ln.col, rowIdx - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (ln.col + 1 < layout.columns.length) {
        focusNodeAt(ln.col + 1, rowIdx);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (ln.col - 1 >= 0) {
        focusNodeAt(ln.col - 1, rowIdx);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onNodeClick?.(ln.node);
    } else if (e.key === "Escape") {
      setActive(null);
    }
  };

  // Compute gliding readout tooltip state.
  const tooltip = React.useMemo(() => {
    if (!active) return null;
    if (active.kind === "node") {
      const ln = layout.nodes[active.index];
      if (!ln) return null;
      const pct = layout.totalFlow > 0 ? (ln.value / layout.totalFlow) * 100 : 0;
      return {
        x: ln.x + ln.width / 2,
        y: Math.max(12, ln.y),
        color: ln.color,
        title: ln.node.label,
        subtitle: ln.node.description,
        value: formatValue(ln.value),
        share: `${pct.toFixed(1)}% of total`,
      };
    }
    const ll = layout.links[active.index];
    if (!ll) return null;
    const src = layout.nodes[ll.sourceIdx]!;
    const dst = layout.nodes[ll.targetIdx]!;
    const pct = src.value > 0 ? (ll.value / src.value) * 100 : 0;
    return {
      x: ll.midX,
      y: Math.max(12, ll.midY),
      color: ll.color,
      title: ll.link.label ?? `${src.node.label} → ${dst.node.label}`,
      subtitle: ll.link.label ? `${src.node.label} → ${dst.node.label}` : undefined,
      value: formatValue(ll.value),
      share: `${pct.toFixed(1)}% of ${src.node.label}`,
    };
  }, [active, layout, formatValue]);

  const tooltipLeft = tooltip ? Math.max(8, Math.min(width - 188, tooltip.x - 90)) : 0;
  const tooltipTop = tooltip ? Math.max(8, tooltip.y - 62) : 0;

  return (
    <div
      ref={containerRef}
      data-slot="sankey-chart"
      data-mode={mode}
      className={cn(
        "relative w-full select-none overflow-hidden rounded-(--card-radius) border border-line bg-card p-3 text-card-foreground surface-card",
        className,
      )}
      onMouseLeave={() => setActive(null)}
      {...props}
    >
      {animated && (
        <style
          // biome-ignore lint/security/noDangerouslySetInnerHtml: scoped keyframe for Sankey flow pulse
          dangerouslySetInnerHTML={{
            __html: `@keyframes sankey-flow-${uid}{from{stroke-dashoffset:36}to{stroke-dashoffset:0}}.sankey-pulse-${uid}{animation:sankey-flow-${uid} 1.4s linear infinite}@media (prefers-reduced-motion:reduce){.sankey-pulse-${uid}{animation:none}}`,
          }}
        />
      )}
      <svg
        role="img"
        aria-label={label}
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block w-full overflow-visible"
      >
        <defs>
          {mode === "dot" &&
            layout.nodes.map((ln) => (
              <pattern key={ln.patternId} id={ln.patternId} width={6} height={6} patternUnits="userSpaceOnUse">
                <rect width={6} height={6} fill={ln.color} fillOpacity={0.14} />
                <circle cx={3} cy={3} r={1.45} fill={ln.color} />
              </pattern>
            ))}
        </defs>

        {/* Flow ribbons */}
        <g data-slot="sankey-chart-links">
          {layout.links.map((ll) => {
            const isHighlighted = !highlight || highlight.links.has(ll.index);
            const isDirect = active?.kind === "link" && active.index === ll.index;
            const fillValue = mode === "dot" ? `url(#${ll.patternId})` : ll.color;
            const baseOpacity =
              mode === "dot"
                ? isDirect
                  ? 0.95
                  : isHighlighted
                    ? 0.78
                    : 0.14
                : isDirect
                  ? 0.56
                  : isHighlighted
                    ? highlight
                      ? 0.44
                      : 0.28
                    : 0.07;

            return (
              <g
                key={`${ll.sourceIdx}-${ll.targetIdx}-${ll.index}`}
                data-slot="sankey-chart-link"
                data-active={isDirect ? "true" : undefined}
                className={cn(onLinkClick && "cursor-pointer")}
                onMouseEnter={() => setActive({ kind: "link", index: ll.index })}
                onClick={() => onLinkClick?.(ll.link)}
              >
                <path
                  d={ll.ribbonPath}
                  fill={fillValue}
                  fillOpacity={baseOpacity}
                  className="transition-[fill-opacity] duration-150 motion-reduced:transition-none"
                />
                {animated && highlight && isHighlighted && (
                  <path
                    d={ll.centerPath}
                    fill="none"
                    stroke={ll.color}
                    strokeWidth={Math.min(2.5, Math.max(1.25, ll.thickness * 0.28))}
                    strokeOpacity={0.85}
                    strokeDasharray="6 12"
                    strokeLinecap="round"
                    className={`pointer-events-none sankey-pulse-${uid}`}
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* Nodes */}
        <g data-slot="sankey-chart-nodes">
          {layout.nodes.map((ln) => {
            const isHighlighted = !highlight || highlight.nodes.has(ln.index);
            const isFocused = active?.kind === "node" && active.index === ln.index;
            const isLastCol = ln.col === layout.columns.length - 1 && layout.columns.length > 1;
            const labelX = isLastCol ? ln.x - 8 : ln.x + ln.width + 8;
            const textAnchor = isLastCol ? "end" : "start";
            const fillValue = mode === "dot" ? `url(#${ln.patternId})` : ln.color;

            return (
              <g
                key={ln.node.id}
                ref={(el) => {
                  if (el) nodeRefs.current.set(ln.index, el);
                  else nodeRefs.current.delete(ln.index);
                }}
                tabIndex={0}
                role="button"
                aria-label={`${ln.node.label}: ${formatValue(ln.value)}`}
                data-slot="sankey-chart-node"
                data-active={isFocused ? "true" : undefined}
                className={cn(
                  "outline-none transition-opacity duration-150 motion-reduced:transition-none",
                  onNodeClick && "cursor-pointer",
                  !isHighlighted && "opacity-30",
                )}
                onMouseEnter={() => setActive({ kind: "node", index: ln.index })}
                onFocus={() => setActive({ kind: "node", index: ln.index })}
                onBlur={() => setActive(null)}
                onKeyDown={(e) => handleNodeKeyDown(e, ln)}
                onClick={() => onNodeClick?.(ln.node)}
              >
                <rect
                  x={ln.x}
                  y={ln.y}
                  width={ln.width}
                  height={ln.height}
                  rx={3}
                  fill={fillValue}
                  stroke={isFocused ? "var(--ring)" : ln.color}
                  strokeWidth={isFocused ? 2 : mode === "dot" ? 1 : 0}
                />
                <text
                  x={labelX}
                  y={ln.y + ln.height / 2 - (ln.height > 26 ? 5 : 0)}
                  dy="0.35em"
                  textAnchor={textAnchor}
                  className="pointer-events-none fill-foreground text-xs font-medium"
                  style={{
                    paintOrder: "stroke",
                    stroke: "var(--card)",
                    strokeWidth: 3,
                    strokeLinejoin: "round",
                  }}
                >
                  {ln.node.label}
                </text>
                {ln.height > 26 && (
                  <text
                    x={labelX}
                    y={ln.y + ln.height / 2 + 9}
                    dy="0.35em"
                    textAnchor={textAnchor}
                    className="pointer-events-none fill-muted-foreground font-mono text-[10px] tabular-nums"
                    style={{
                      paintOrder: "stroke",
                      stroke: "var(--card)",
                      strokeWidth: 3,
                      strokeLinejoin: "round",
                    }}
                  >
                    {formatValue(ln.value)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Gliding readout tooltip */}
      <div
        data-slot="sankey-chart-tooltip"
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-10 w-44 rounded-(--overlay-radius) border border-line bg-popover px-2.5 py-2 text-xs text-popover-foreground shadow-(--overlay-shadow) surface-overlay transition-[transform,opacity] duration-150 ease-out motion-reduced:transition-none",
          tooltip ? "opacity-100" : "opacity-0",
        )}
        style={{
          transform: `translate3d(${tooltipLeft}px, ${tooltipTop}px, 0)`,
        }}
      >
        {tooltip && (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: tooltip.color }} />
              <span className="truncate font-medium text-foreground">{tooltip.title}</span>
            </div>
            {tooltip.subtitle && <span className="truncate text-[11px] text-muted-foreground">{tooltip.subtitle}</span>}
            <div className="mt-1 flex items-baseline justify-between gap-2 border-t border-line/60 pt-1">
              <span className="font-mono font-semibold text-foreground tabular-nums">{tooltip.value}</span>
              <span className="text-[10px] text-muted-foreground tabular-nums">{tooltip.share}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { SankeyChart };
