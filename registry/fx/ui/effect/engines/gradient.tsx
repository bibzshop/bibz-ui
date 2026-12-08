"use client";

import type { EngineProps } from "@/registry/fx/lib/fx-core/types";
import { MeshGradientFill } from "@/registry/fx/ui/mesh-gradient";

/** The palette mesh (`MeshGradientFill`), from the slot's `gradient` params. */
export function GradientEngine({ hue, params }: EngineProps) {
  return <MeshGradientFill hue={hue} period={params.gradient?.period} />;
}
