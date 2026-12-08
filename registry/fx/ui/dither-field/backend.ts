/** The contract of the two renderers (WebGL2 and canvas 2D), and one frame's parameters. */
import type { Rgba } from "@/registry/fx/lib/dither-kit/colors";
import type { DitherPattern } from "@/registry/fx/lib/dither-kit/core";
import type { DitherMode, DitherZone } from "./fields";

export interface DitherFrame {
  mode: DitherMode;
  /** Size in CSS px. */
  width: number;
  height: number;
  time: number;
  /** Cell side in CSS px. */
  cell: number;
  /** Overall gain (intensity × Texture dial). */
  gain: number;
  /** Smoothed activity 0…1 (embers). */
  activity: number;
  glow: number;
  /** Attention 0…1 (amber and pulse, `ambient` field). */
  attention: number;
  zone: DitherZone | null;
  levels: number;
  /** How a cell is drawn. */
  pattern: DitherPattern;
  /** Share of the field kept inside the spared zone (0: empty). */
  zoneFloor: number;
  ink: Rgba;
  hot: Rgba;
}

export interface DitherBackend {
  readonly kind: "webgl" | "canvas2d";
  resize(cssWidth: number, cssHeight: number, dpr: number): void;
  draw(frame: DitherFrame): void;
  clear(): void;
  dispose(): void;
}
