/**
 * Core data structures for the Bibz UI Pixel, Pattern & Animated Icon Builder.
 */

export const GRID_SIZES = [8, 12, 16, 24] as const;
export type GridSize = (typeof GRID_SIZES)[number];

export type DrawTool = "draw" | "erase" | "fill" | "line" | "rect";

export type SymmetryMode = "none" | "x" | "y" | "xy";

export type CellShape = "square" | "rounded" | "circle" | "diamond" | "plus" | "halftone";

export type CellRenderMode = "fill" | "stroke";

export interface RenderStyle {
  shape: CellShape;
  /** Spacing inset around each cell, from 0 (touching) to 0.44 (sparse dot matrix). */
  gap: number;
  /** Corner radius factor (0 to 0.5) used by "rounded" shape. */
  radius: number;
  mode: CellRenderMode;
  /** Stroke width in grid cell units (0.06 to 0.32) when mode === "stroke". */
  strokeWidth: number;
}

export type PlaybackMode = "loop" | "pingpong";

export type GeneratorStyle = "identicon" | "runic" | "dither" | "orbital" | "matrix";

export type GeneratorSymmetry = "vertical" | "horizontal" | "radial" | "quad";

export interface GeneratorConfig {
  seed: string;
  style: GeneratorStyle;
  symmetry: GeneratorSymmetry;
  density: number;
}

export type AnimationPreset = "pulse" | "bounce" | "blink" | "scanline" | "shimmer" | "spin90" | "wave" | "draw-in";

export interface IconBuilderDocument {
  name: string;
  size: GridSize;
  style: RenderStyle;
  frames: boolean[][];
  fps: number;
  playbackMode: PlaybackMode;
}

export interface IconTemplate {
  id: string;
  name: string;
  category: string;
  /** 16×16 ASCII rows where '#' = active cell and '.' = empty. */
  rows: readonly string[];
  style?: Partial<RenderStyle>;
}

export const DEFAULT_RENDER_STYLE: RenderStyle = {
  shape: "rounded",
  gap: 0.12,
  radius: 0.24,
  mode: "fill",
  strokeWidth: 0.14,
};
