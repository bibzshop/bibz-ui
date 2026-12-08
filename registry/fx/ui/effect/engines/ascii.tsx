"use client";

import type { EngineProps } from "@/registry/fx/lib/fx-core/types";
import { AsciiCanvas } from "@/registry/fx/ui/ascii";

/** The glyph field (`AsciiCanvas`), from the slot's `ascii` params. */
export function AsciiEngine({ hue, params }: EngineProps) {
  const p = params.ascii ?? {};
  return <AsciiCanvas cellSize={p.cellSize} ramp={p.ramp} fps={p.fps} src={p.src} wave={p.wave} hue={hue} />;
}
