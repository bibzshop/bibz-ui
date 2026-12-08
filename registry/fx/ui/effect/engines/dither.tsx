"use client";

import { DitherCanvas } from "@/registry/fx/ui/dither";
import type { EngineProps } from "@/registry/fx/lib/fx-core/types";

/**
 * The default texture: `DitherCanvas`, in the slot's trame. `dot`, `block` and
 * `led` are its modes; `ascii` never reaches this engine (`<Effect>` routes it
 * to the glyph engine). The trame arrives as `pattern` and wins over the
 * recipe's `mode`, which `patternRecipe` has already rewritten to match. Mask,
 * opacity budget, breathing and the Texture dial are the `<Effect>` host's job.
 */
export function DitherEngine({ hue, pattern, params }: EngineProps) {
  const p = params.dither ?? {};
  return (
    <DitherCanvas
      src={p.src}
      cellSize={p.cellSize}
      strength={p.strength}
      levels={p.levels}
      fps={p.fps}
      mode={pattern === "ascii" ? p.mode : (pattern ?? p.mode)}
      wave={p.wave}
      hue={hue}
    />
  );
}
