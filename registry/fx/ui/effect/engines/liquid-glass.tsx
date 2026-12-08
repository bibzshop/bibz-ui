"use client";

import type { EngineProps } from "@/registry/fx/lib/fx-core/types";
import { LiquidGlassPane } from "@/registry/fx/ui/liquid-glass";

/** The refracting pane (`LiquidGlassPane`); the final gain deepens rim and frost. */
export function LiquidGlassEngine({ gain, params }: EngineProps) {
  return <LiquidGlassPane gain={gain} {...params.liquidGlass} />;
}
