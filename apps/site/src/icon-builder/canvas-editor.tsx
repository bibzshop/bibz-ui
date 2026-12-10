/**
 * Interactive Pixel & Pattern Grid Canvas.
 * Supports smooth drag painting (Bresenham interpolated), right-click erase,
 * Line & Rect ghost overlays, Onion Skin previous frame, Symmetry axis guides,
 * and live Cell Render Style preview directly inside the canvas.
 */

import { type PointerEvent as ReactPointerEvent, useCallback, useMemo, useRef, useState } from "react";
import { cn } from "@/registry/core/lib/utils";
import { applyPoints, countActiveCells, floodFill, linePoints, rectPoints } from "./grid-ops";
import { frameToPrimitives, type SvgPrimitive } from "./svg-export";
import type { DrawTool, GridSize, RenderStyle, SymmetryMode } from "./types";

function renderPrim(p: SvgPrimitive, key: number) {
  switch (p.kind) {
    case "rect":
      return <rect key={key} x={p.x} y={p.y} width={p.width} height={p.height} rx={p.rx} />;
    case "circle":
      return <circle key={key} cx={p.cx} cy={p.cy} r={p.r} />;
    case "polygon":
      return <polygon key={key} points={p.points} />;
    case "path":
      return <path key={key} d={p.d} />;
  }
}

export interface CanvasEditorProps {
  grid: readonly boolean[];
  previousGrid: readonly boolean[] | null;
  size: GridSize;
  tool: DrawTool;
  symmetry: SymmetryMode;
  renderStyle: RenderStyle;
  onionSkin: boolean;
  showGridLines: boolean;
  /** Live update during drag without pushing undo history every move. */
  onLiveChange: (next: boolean[]) => void;
  /** Finalize stroke onto undo history. */
  onCommitChange: (next: boolean[]) => void;
}

export function CanvasEditor({
  grid,
  previousGrid,
  size,
  tool,
  symmetry,
  renderStyle,
  onionSkin,
  showGridLines,
  onLiveChange,
  onCommitChange,
}: CanvasEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [shapeOrigin, setShapeOrigin] = useState<[number, number] | null>(null);
  const [shapeCurrent, setShapeCurrent] = useState<[number, number] | null>(null);

  const draggingRef = useRef(false);
  const paintValRef = useRef(true);
  const lastCellRef = useRef<[number, number] | null>(null);
  const workingGridRef = useRef<boolean[]>(grid.slice());

  const pointToCell = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const el = svgRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const x = Math.floor(((clientX - rect.left) / rect.width) * size);
      const y = Math.floor(((clientY - rect.top) / rect.height) * size);
      if (x < 0 || x >= size || y < 0 || y >= size) return null;
      return [x, y];
    },
    [size],
  );

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    const cell = pointToCell(e.clientX, e.clientY);
    if (!cell) return;
    const [x, y] = cell;

    e.currentTarget.setPointerCapture(e.pointerId);
    const isRightClick = e.button === 2;

    if (!isRightClick && tool === "fill") {
      const filled = floodFill(grid, size, x, y, symmetry);
      onCommitChange(filled);
      return;
    }

    if (!isRightClick && (tool === "line" || tool === "rect")) {
      draggingRef.current = true;
      paintValRef.current = true;
      setShapeOrigin(cell);
      setShapeCurrent(cell);
      return;
    }

    // Draw toggles the initial cell (click an active cell to erase, empty cell to paint);
    // Erase tool and right-click always erase.
    const paintValue = isRightClick || tool === "erase" ? false : !grid[y * size + x];
    draggingRef.current = true;
    paintValRef.current = paintValue;
    lastCellRef.current = cell;
    const next = applyPoints(grid, size, [cell], paintValue, symmetry);
    workingGridRef.current = next;
    onLiveChange(next);
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const cell = pointToCell(e.clientX, e.clientY);
    setHoverCell(cell);
    if (!draggingRef.current || !cell) return;

    if (shapeOrigin) {
      setShapeCurrent(cell);
      return;
    }

    const prev = lastCellRef.current ?? cell;
    const strokePts = linePoints(prev[0], prev[1], cell[0], cell[1]);
    lastCellRef.current = cell;
    const next = applyPoints(workingGridRef.current, size, strokePts, paintValRef.current, symmetry);
    workingGridRef.current = next;
    onLiveChange(next);
  };

  const finishStroke = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (shapeOrigin && shapeCurrent) {
      const pts =
        tool === "line"
          ? linePoints(shapeOrigin[0], shapeOrigin[1], shapeCurrent[0], shapeCurrent[1])
          : rectPoints(shapeOrigin[0], shapeOrigin[1], shapeCurrent[0], shapeCurrent[1], e.shiftKey);
      const next = applyPoints(grid, size, pts, true, symmetry);
      setShapeOrigin(null);
      setShapeCurrent(null);
      onCommitChange(next);
      return;
    }

    lastCellRef.current = null;
    onCommitChange(workingGridRef.current);
  };

  // Ghost preview grid for Line / Rect dragging
  const ghostGrid = useMemo(() => {
    if (!shapeOrigin || !shapeCurrent) return null;
    const pts =
      tool === "line"
        ? linePoints(shapeOrigin[0], shapeOrigin[1], shapeCurrent[0], shapeCurrent[1])
        : rectPoints(shapeOrigin[0], shapeOrigin[1], shapeCurrent[0], shapeCurrent[1]);
    const empty = new Array<boolean>(size * size).fill(false);
    return applyPoints(empty, size, pts, true, symmetry);
  }, [shapeOrigin, shapeCurrent, tool, size, symmetry]);

  const activePrimitives = useMemo(() => frameToPrimitives(grid, size, renderStyle), [grid, size, renderStyle]);
  const onionPrimitives = useMemo(
    () => (onionSkin && previousGrid ? frameToPrimitives(previousGrid, size, renderStyle) : []),
    [onionSkin, previousGrid, size, renderStyle],
  );
  const ghostPrimitives = useMemo(
    () => (ghostGrid ? frameToPrimitives(ghostGrid, size, renderStyle) : []),
    [ghostGrid, size, renderStyle],
  );

  const isStroke = renderStyle.mode === "stroke";
  const activeCount = useMemo(() => countActiveCells(grid), [grid]);

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="relative w-full max-w-[440px] aspect-square overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken shadow-inner select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full touch-none cursor-crosshair"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={() => {
            if (!draggingRef.current) setHoverCell(null);
          }}
        >
          {/* Subtle checkerboard background cells */}
          <defs>
            <pattern id="bibz-pixel-checker" width="2" height="2" patternUnits="userSpaceOnUse">
              <rect width="1" height="1" fill="currentColor" opacity="0.035" />
              <rect x="1" y="1" width="1" height="1" fill="currentColor" opacity="0.035" />
            </pattern>
          </defs>
          <rect width={size} height={size} fill="url(#bibz-pixel-checker)" className="text-foreground" />

          {/* Onion skin previous frame */}
          {onionPrimitives.length > 0 && (
            <g
              className="text-primary"
              opacity={0.26}
              fill={isStroke ? "none" : "currentColor"}
              stroke={isStroke ? "currentColor" : undefined}
              strokeWidth={isStroke ? renderStyle.strokeWidth : undefined}
              strokeLinecap={isStroke ? "round" : undefined}
              strokeLinejoin={isStroke ? "round" : undefined}
            >
              {onionPrimitives.map((p, i) => renderPrim(p, i))}
            </g>
          )}

          {/* Active icon cells */}
          <g
            className="text-foreground"
            fill={isStroke ? "none" : "currentColor"}
            stroke={isStroke ? "currentColor" : undefined}
            strokeWidth={isStroke ? renderStyle.strokeWidth : undefined}
            strokeLinecap={isStroke ? "round" : undefined}
            strokeLinejoin={isStroke ? "round" : undefined}
          >
            {activePrimitives.map((p, i) => renderPrim(p, i))}
          </g>

          {/* Line / Rect ghost overlay */}
          {ghostPrimitives.length > 0 && (
            <g
              className="text-primary"
              opacity={0.72}
              fill={isStroke ? "none" : "currentColor"}
              stroke={isStroke ? "currentColor" : undefined}
              strokeWidth={isStroke ? renderStyle.strokeWidth : undefined}
            >
              {ghostPrimitives.map((p, i) => renderPrim(p, i))}
            </g>
          )}

          {/* Grid lines */}
          {showGridLines && (
            <g className="text-foreground" stroke="currentColor" strokeWidth={0.025} opacity={0.14}>
              {Array.from({ length: size - 1 }, (_, i) => {
                const pos = i + 1;
                return (
                  <g key={pos}>
                    <line x1={pos} y1={0} x2={pos} y2={size} />
                    <line x1={0} y1={pos} x2={size} y2={pos} />
                  </g>
                );
              })}
            </g>
          )}

          {/* Symmetry guide lines */}
          {(symmetry === "x" || symmetry === "xy") && (
            <line
              x1={size / 2}
              y1={0}
              x2={size / 2}
              y2={size}
              className="text-primary"
              stroke="currentColor"
              strokeWidth={0.06}
              strokeDasharray="0.25 0.2"
              opacity={0.7}
            />
          )}
          {(symmetry === "y" || symmetry === "xy") && (
            <line
              x1={0}
              y1={size / 2}
              x2={size}
              y2={size / 2}
              className="text-primary"
              stroke="currentColor"
              strokeWidth={0.06}
              strokeDasharray="0.25 0.2"
              opacity={0.7}
            />
          )}

          {/* Hover reticle */}
          {hoverCell && (
            <rect
              x={hoverCell[0] + 0.03}
              y={hoverCell[1] + 0.03}
              width={0.94}
              height={0.94}
              fill="none"
              className="text-primary"
              stroke="currentColor"
              strokeWidth={0.07}
              rx={0.08}
              opacity={0.85}
            />
          )}
        </svg>
      </div>

      {/* Subtle status HUD */}
      <div className="flex w-full max-w-[440px] flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
        <span>
          {hoverCell ? `x:${hoverCell[0]} y:${hoverCell[1]}` : `${size}×${size} grid`}
          {" · "}
          {activeCount}/{size * size} cells
        </span>
        <span className={cn("text-right")}>Right-click to erase · Shift+Rect fills</span>
      </div>
    </div>
  );
}
