/**
 * The model viewer's shared state: what the root holds and what the canvas,
 * the scene and the toolbar read. `useModelViewer()` is the public way in.
 */
"use client";

import * as React from "react";
import type { Box3, Object3D, Vector3 } from "three";
import type { SceneTheme } from "@/registry/three/lib/three-core";
import {
  formatMillimetres,
  type ModelBed,
  type ModelPart,
  type ModelView,
} from "@/registry/three/ui/model-viewer/model-geometry";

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

/** Every text the viewer shows or reads to screen readers; pass `labels` to translate (any subset). */
export interface ModelViewerLabels {
  /** The figure's accessible name. */
  figure: string;
  unavailable: string;
  parts: (count: number) => string;
  /** A length in mm, for the dimensions, the section position and the fallback. */
  length: (mm: number) => string;
  toolbar: string;
  views: string;
  view: Record<ModelView, string>;
  frame: string;
  grid: string;
  volume: string;
  dimensions: string;
  section: string;
  sectionAxis: string;
  flipSection: string;
  clearSection: string;
  position: string;
  sectionPosition: string;
  explode: string;
  explodeAmount: string;
  explodeFactor: string;
  /** The explode factor as shown: "×0.40". */
  factor: (value: number) => string;
}

export const MODEL_VIEWER_LABELS: ModelViewerLabels = {
  figure: "3D model",
  unavailable: "3D preview unavailable",
  parts: (count) => `${count} ${count === 1 ? "part" : "parts"}`,
  length: (mm) => formatMillimetres(mm),
  toolbar: "3D view tools",
  views: "Views",
  view: { front: "Front", back: "Back", left: "Left", right: "Right", top: "Top", bottom: "Bottom", iso: "Iso" },
  frame: "Fit to content",
  grid: "Bed grid",
  volume: "Build volume",
  dimensions: "Dimensions",
  section: "Section",
  sectionAxis: "Section axis",
  flipSection: "Keep the other side",
  clearSection: "Clear",
  position: "Position",
  sectionPosition: "Section position",
  explode: "Exploded view",
  explodeAmount: "Explode",
  explodeFactor: "Explode factor",
  factor: (value) => `×${value.toFixed(2)}`,
};

/** The defaults with `labels` over them (`view` merged name by name). */
export function modelViewerLabels(labels?: ModelViewerLabelsInput): ModelViewerLabels {
  return { ...MODEL_VIEWER_LABELS, ...labels, view: { ...MODEL_VIEWER_LABELS.view, ...labels?.view } };
}

export type ModelViewerLabelsInput = Partial<Omit<ModelViewerLabels, "view">> & {
  view?: Partial<ModelViewerLabels["view"]>;
};

export type Vec3 = [number, number, number];

/** Where a pointer met a part. `faceIndex` counts triangles in the part's `indices` order. */
export interface ModelPick {
  partId: string;
  faceIndex: number;
  /** The point hit, as drawn: the bed's frame in mm, `transform` and explode applied. */
  point: Vec3;
  /** The triangle's unit normal, as drawn. */
  normal: Vec3;
  /** The same point in the part's own frame (its `positions`, before `transform`). */
  partPoint: Vec3;
  /** The same normal in the part's own frame. */
  partNormal: Vec3;
  /** The pointer event: button, modifier keys. */
  event: MouseEvent | PointerEvent;
}

export interface ModelViewerApi {
  /** Frames the visible parts from the current direction. */
  frame: (animate?: boolean) => void;
  setView: (view: ModelView, animate?: boolean) => void;
  /**
   * Moves parts now, without a React render: each value is a 4×4 matrix
   * (column-major) replacing the part's `transform` until a new one comes by props.
   * Made for animation, every frame; bounds, framing and explode keep the props' transforms.
   */
  setTransforms: (transforms: Readonly<Record<string, ArrayLike<number>>>) => void;
  /** A part's matrix as drawn now (props or `setTransforms`). */
  getTransform: (partId: string) => number[] | undefined;
}

export interface ModelViewerContextValue extends ModelViewerApi {
  parts: readonly ModelPart[];
  bed?: ModelBed;
  theme: SceneTheme;
  labels: ModelViewerLabels;
  /** Normals of parts without `normals` smooth across edges gentler than this (degrees). */
  creaseAngle: number;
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
  /** A click on a part, with the point and the triangle. */
  onPick?: (pick: ModelPick) => void;
  /** The pointer over a part (or `null` when it leaves them all). */
  onHover?: (pick: ModelPick | null) => void;
  /** Each part's matrix group, for `setTransforms` and the gizmo. */
  partObjects: Map<string, Object3D>;
  /** Set while the gizmo is being used, so its click does not clear the selection. */
  gizmoBusy: React.RefObject<boolean>;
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
