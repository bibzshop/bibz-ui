/**
 * Live inline SVG renderer for static and multi-frame pixel/pattern icons.
 * Shares exact geometry with `svg-export.ts` so preview and export match 1:1.
 */

import { type SVGProps, useEffect, useMemo, useState } from "react";
import { frameToPrimitives, playbackSequence, type SvgPrimitive } from "./svg-export";
import type { PlaybackMode, RenderStyle } from "./types";

function renderPrimitive(p: SvgPrimitive, key: number) {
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

export interface PixelIconSvgProps extends Omit<SVGProps<SVGSVGElement>, "style"> {
  grid: readonly boolean[];
  gridSize: number;
  renderStyle: RenderStyle;
  pixelSize?: number | string;
}

export function PixelIconSvg({ grid, gridSize, renderStyle, pixelSize = 24, className, ...props }: PixelIconSvgProps) {
  const primitives = useMemo(() => frameToPrimitives(grid, gridSize, renderStyle), [grid, gridSize, renderStyle]);
  const isStroke = renderStyle.mode === "stroke";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      width={pixelSize}
      height={pixelSize}
      fill={isStroke ? "none" : "currentColor"}
      stroke={isStroke ? "currentColor" : undefined}
      strokeWidth={isStroke ? renderStyle.strokeWidth : undefined}
      strokeLinecap={isStroke ? "round" : undefined}
      strokeLinejoin={isStroke ? "round" : undefined}
      aria-hidden="true"
      className={className}
      {...props}
    >
      {primitives.map((p, i) => renderPrimitive(p, i))}
    </svg>
  );
}

export interface AnimatedPixelIconProps extends Omit<SVGProps<SVGSVGElement>, "style"> {
  frames: readonly (readonly boolean[])[];
  activeFrameIndex: number;
  gridSize: number;
  renderStyle: RenderStyle;
  fps: number;
  playing: boolean;
  playbackMode: PlaybackMode;
  pixelSize?: number | string;
}

/** Plays through frames when `playing` is true and there are 2+ frames, otherwise shows `activeFrameIndex`. */
export function AnimatedPixelIcon({
  frames,
  activeFrameIndex,
  gridSize,
  renderStyle,
  fps,
  playing,
  playbackMode,
  pixelSize = 24,
  className,
  ...props
}: AnimatedPixelIconProps) {
  const seq = useMemo(() => playbackSequence(frames.length, playbackMode), [frames.length, playbackMode]);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!playing || frames.length <= 1 || fps <= 0) {
      setStep(0);
      return;
    }
    const id = window.setInterval(
      () => {
        setStep((s) => (s + 1) % seq.length);
      },
      Math.max(25, Math.round(1000 / fps)),
    );
    return () => window.clearInterval(id);
  }, [playing, frames.length, fps, seq.length]);

  const idx = playing && frames.length > 1 ? (seq[step % seq.length] ?? 0) : activeFrameIndex;
  const grid = frames[idx] ?? frames[0] ?? [];

  return (
    <PixelIconSvg
      grid={grid}
      gridSize={gridSize}
      renderStyle={renderStyle}
      pixelSize={pixelSize}
      className={className}
      {...props}
    />
  );
}
