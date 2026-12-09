"use client";

import { accentColor } from "@/registry/fx/lib/fx-core/color";
import type { EngineProps } from "@/registry/fx/lib/fx-core/types";

/**
 * One flat colour — the accent, or the persona's hue — at the slot's opacity
 * budget. The quietest engine there is: for a style that wants the place
 * marked, not textured.
 */
export function SolidEngine({ hue }: EngineProps) {
  return <div data-fx-fill="solid" className="absolute inset-0" style={{ background: accentColor(hue) }} />;
}
