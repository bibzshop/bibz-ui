/**
 * The model viewer's shared state: what the root holds and what the canvas,
 * the scene and the toolbar read. `useModelViewer()` is the public way in.
 */
"use client";

import * as React from "react";
import type { Box3, Vector3 } from "three";
import type { SceneTheme } from "@/registry/three/lib/three-core";
import type { ModelBed, ModelPart, ModelView } from "@/registry/three/ui/model-viewer/model-geometry";

export type ModelAxis = "x" | "y" | "z";

/** Keeps what lies below `offset` on `axis` (above with `flip`). */
export interface ModelSection {
  axis: ModelAxis;
  offset: number;
  flip?: boolean;
}

export interface ModelOverlays {
  /** The bed's grid (needs `bed`). Default `true`. */
  grid?: boolean;
  /** The build volume as a wireframe (needs `bed.z`). Default `false`. */
  volume?: boolean;
  /** The bounding box and its three dimensions. Default `false`. */
  dimensions?: boolean;
}

export interface ModelViewerApi {
  /** Frames the visible parts from the current direction. */
  frame: (animate?: boolean) => void;
  setView: (view: ModelView, animate?: boolean) => void;
}

export interface ModelViewerContextValue extends ModelViewerApi {
  parts: readonly ModelPart[];
  bed?: ModelBed;
  theme: SceneTheme;
  /** The canvas is up. */
  webgl: boolean;
  /** `pending` until mounted (nothing drawn), then `webgl` or `static` (the fallback). */
  mode: "pending" | "webgl" | "static";
  selectedId: string | null;
  select: (id: string | null) => void;
  explode: number;
  setExplode: (value: number) => void;
  section: ModelSection | null;
  setSection: (value: ModelSection | null) => void;
  overlays: Required<ModelOverlays>;
  setOverlays: (value: ModelOverlays) => void;
  /** The visible parts, not exploded. */
  bounds: Box3;
  offsets: ReadonlyMap<string, Vector3>;
  view: ModelView;
  fitKey: unknown;
  /** Where the canvas registers its camera commands. */
  api: React.RefObject<ModelViewerApi | null>;
  /** The DOM labels of the dimensions, placed by the scene each frame. */
  dimensionLabels: React.RefObject<(HTMLElement | null)[]>;
}

export const ModelViewerContext = React.createContext<ModelViewerContextValue | null>(null);

/** The surrounding `ModelViewer`: its state, `frame()` and `setView()`. */
export function useModelViewer(): ModelViewerContextValue {
  const ctx = React.useContext(ModelViewerContext);
  if (!ctx) throw new Error("useModelViewer must be used inside <ModelViewer>");
  return ctx;
}
