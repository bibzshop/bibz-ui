/**
 * Model viewer — shows parts given as triangles (Z up, millimetres) on
 * react-three-fiber: orbit, zoom to the cursor, framing, preset views, a bed
 * grid with its build volume, the bounding dimensions, a section plane with
 * filled caps, an exploded view and a click to select a part. Colours of the
 * scene come from the active style (light and dark); each part wears a
 * `print-material`. Client-only: without WebGL (a test DOM, a blocked GPU) it
 * shows a still summary of the parts.
 *
 * Main props: `parts` (`ModelPart[]`), `bed` (`{ x, y, z?, origin? }`),
 * `selectedId` / `onSelect`, `explode` / `onExplodeChange` (0–1.5),
 * `section` / `onSectionChange` (`{ axis, offset, flip? }` or `null`),
 * `overlays` / `onOverlaysChange` (`{ grid, volume, dimensions }`), `view`
 * (the first view), `fitKey` (frame again when it changes), `creaseAngle`
 * (normals of welded meshes: sharp beyond it, 30° by default), `labels` (every
 * text, to translate; `length(mm)` formats lengths), `onPick` / `onHover`
 * (point, normal and triangle under the pointer, through a BVH), `apiRef`
 * (`setTransforms` to animate without React renders). A part's
 * `highlightedFaces` draws some triangles in the accent colour; `ModelViewerGizmo`
 * moves or turns the selected part.
 * Parts: ModelViewer, ModelViewerCanvas (`scene` takes extra three.js
 * children), ModelViewerFallback, ModelViewerPanel, the toolbar's parts;
 * `useModelViewer()` gives `frame()`, `setView()` and the state.
 */
"use client";

import { Canvas } from "@react-three/fiber";
import * as React from "react";
import { NeutralToneMapping, type Object3D } from "three";
import { cn } from "@/registry/core/lib/utils";
import {
  FALLBACK_SCENE_THEME,
  hasWebGL2,
  readSceneTheme,
  type SceneTheme,
  watchSceneTheme,
} from "@/registry/three/lib/three-core";
import {
  DEFAULT_CREASE_ANGLE,
  dimensionMarks,
  explodeOffsets,
  type ModelBed,
  type ModelPart,
  type ModelView,
  modelBounds,
} from "@/registry/three/ui/model-viewer/model-geometry";
import {
  ModelViewerContext,
  type ModelViewerLabelsInput,
  type ModelPick,
  modelViewerLabels,
  type ModelViewerApi,
  type ModelViewerContextValue,
  type ModelOverlays,
  type ModelSection,
  useModelViewer,
} from "@/registry/three/ui/model-viewer/model-viewer-context";
import { ModelViewerScene } from "@/registry/three/ui/model-viewer/model-viewer-scene";
import { ModelViewerToolbar } from "@/registry/three/ui/model-viewer/model-viewer-toolbar";

export * from "@/registry/three/ui/model-viewer/model-bvh";
export * from "@/registry/three/ui/model-viewer/model-geometry";
export * from "@/registry/three/ui/model-viewer/model-viewer-context";
export * from "@/registry/three/ui/model-viewer/model-viewer-gizmo";
export * from "@/registry/three/ui/model-viewer/model-viewer-panel";
export * from "@/registry/three/ui/model-viewer/model-viewer-toolbar";

function useControllable<T>(value: T | undefined, initial: T, onChange?: (value: T) => void) {
  const [inner, setInner] = React.useState(initial);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = React.useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [current, set] as const;
}

function useSceneTheme(host: HTMLElement | null): SceneTheme {
  const [theme, setTheme] = React.useState(FALLBACK_SCENE_THEME);
  React.useEffect(() => {
    if (!host) return;
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setTheme(readSceneTheme(host)));
    };
    setTheme(readSceneTheme(host));
    const stop = watchSceneTheme(host, read);
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [host]);
  return theme;
}

const DEFAULT_OVERLAYS: Required<ModelOverlays> = { grid: true, volume: false, dimensions: false };

export interface ModelViewerProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  parts: readonly ModelPart[];
  bed?: ModelBed;
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  /** A click on a part, or `null` on the background. */
  onSelect?: (id: string | null) => void;
  /** 0 = assembled; 1 moves each part by its own distance to the centre. */
  explode?: number;
  defaultExplode?: number;
  onExplodeChange?: (value: number) => void;
  section?: ModelSection | null;
  defaultSection?: ModelSection | null;
  onSectionChange?: (value: ModelSection | null) => void;
  overlays?: ModelOverlays;
  defaultOverlays?: ModelOverlays;
  onOverlaysChange?: (value: Required<ModelOverlays>) => void;
  /** The first camera view. Default `iso`. */
  view?: ModelView;
  /** Frames the parts again whenever this value changes (a new model, not a new parameter value). */
  fitKey?: unknown;
  /** `"static"` never starts WebGL (print, thumbnails). Default `"auto"`. */
  renderer?: "auto" | "static";
  /** The viewer's texts, any subset (see `MODEL_VIEWER_LABELS`); `length` formats millimetres. */
  labels?: ModelViewerLabelsInput;
  /** A click on a part, with the point hit, its normal and the triangle (world and part frames). `onSelect` still fires. */
  onPick?: (pick: ModelPick) => void;
  /** The pointer over a part, or `null` when it leaves them; free when not passed (no ray on move). */
  onHover?: (pick: ModelPick | null) => void;
  /** Commands from outside: `frame`, `setView`, `setTransforms` (animation without React renders), `getTransform`. */
  apiRef?: React.Ref<ModelViewerApi>;
  /** For parts given without `normals`: smooth across edges gentler than this, in degrees; sharp beyond. Default 30. */
  creaseAngle?: number;
}

/** The root: state and context; with no children, a canvas and the default toolbar. */
function ModelViewer({
  parts,
  bed,
  selectedId: selectedProp,
  defaultSelectedId = null,
  onSelect,
  explode: explodeProp,
  defaultExplode = 0,
  onExplodeChange,
  section: sectionProp,
  defaultSection = null,
  onSectionChange,
  overlays: overlaysProp,
  defaultOverlays,
  onOverlaysChange,
  view = "iso",
  fitKey,
  renderer = "auto",
  labels: labelsProp,
  creaseAngle = DEFAULT_CREASE_ANGLE,
  onPick,
  onHover,
  apiRef,
  className,
  children,
  ...props
}: ModelViewerProps) {
  const [host, setHost] = React.useState<HTMLDivElement | null>(null);
  const theme = useSceneTheme(host);
  // `null` until mounted: nothing shows, so the fallback never flashes before the canvas.
  const [support, setSupport] = React.useState<boolean | null>(null);
  React.useEffect(() => setSupport(renderer !== "static" && hasWebGL2()), [renderer]);
  const webgl = support === true;
  const labels = React.useMemo(() => modelViewerLabels(labelsProp), [labelsProp]);
  const mode = support === null ? "pending" : support ? "webgl" : "static";

  const [selectedId, select] = useControllable(selectedProp, defaultSelectedId, onSelect);
  const [explode, setExplode] = useControllable(explodeProp, defaultExplode, onExplodeChange);
  const [section, setSection] = useControllable(sectionProp, defaultSection, onSectionChange);
  const [overlayState, setOverlayState] = useControllable<ModelOverlays>(
    overlaysProp,
    { ...DEFAULT_OVERLAYS, ...defaultOverlays },
    onOverlaysChange as ((value: ModelOverlays) => void) | undefined,
  );
  const overlays = React.useMemo(() => ({ ...DEFAULT_OVERLAYS, ...overlayState }), [overlayState]);
  const setOverlays = React.useCallback(
    (next: ModelOverlays) => setOverlayState({ ...overlays, ...next }),
    [overlays, setOverlayState],
  );

  const bounds = React.useMemo(() => modelBounds(parts), [parts]);
  const offsets = React.useMemo(() => explodeOffsets(parts, explode), [parts, explode]);
  const api = React.useRef<ModelViewerApi | null>(null);
  const dimensionLabels = React.useRef<(HTMLElement | null)[]>([]);
  const frame = React.useCallback((animate?: boolean) => api.current?.frame(animate), []);
  const setView = React.useCallback((v: ModelView, animate?: boolean) => api.current?.setView(v, animate), []);
  const setTransforms = React.useCallback(
    (transforms: Readonly<Record<string, ArrayLike<number>>>) => api.current?.setTransforms(transforms),
    [],
  );
  const getTransform = React.useCallback((partId: string) => api.current?.getTransform(partId), []);
  React.useImperativeHandle(apiRef, () => ({ frame, setView, setTransforms, getTransform }), [
    frame,
    setView,
    setTransforms,
    getTransform,
  ]);
  const [partObjects] = React.useState(() => new Map<string, Object3D>());
  const gizmoBusy = React.useRef(false);

  const value = React.useMemo<ModelViewerContextValue>(
    () => ({
      parts,
      bed,
      theme,
      labels,
      creaseAngle,
      webgl,
      mode,
      selectedId,
      select,
      explode,
      setExplode,
      section,
      setSection,
      overlays,
      setOverlays,
      bounds,
      offsets,
      view,
      fitKey,
      api,
      dimensionLabels,
      frame,
      setView,
      setTransforms,
      getTransform,
      onPick,
      onHover,
      partObjects,
      gizmoBusy,
    }),
    [
      parts,
      bed,
      theme,
      labels,
      creaseAngle,
      webgl,
      mode,
      selectedId,
      select,
      explode,
      setExplode,
      section,
      setSection,
      overlays,
      setOverlays,
      bounds,
      offsets,
      view,
      fitKey,
      frame,
      setView,
      setTransforms,
      getTransform,
      onPick,
      onHover,
      partObjects,
    ],
  );

  return (
    <ModelViewerContext.Provider value={value}>
      <div
        ref={setHost}
        data-slot="model-viewer"
        data-renderer={mode}
        role="figure"
        aria-label={props["aria-label"] ?? labels.figure}
        className={cn(
          "relative isolate min-h-64 overflow-hidden rounded-(--card-radius) border bg-surface-sunken surface-sunken font-sans text-foreground",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <ModelViewerCanvas />
            <ModelViewerToolbar />
          </>
        )}
      </div>
    </ModelViewerContext.Provider>
  );
}

export interface ModelViewerCanvasProps extends React.ComponentProps<"div"> {
  /** Extra react-three-fiber content, in the bed's frame (Z up, mm). */
  scene?: React.ReactNode;
}

/** The WebGL canvas filling the viewer, or the still fallback without WebGL. */
function ModelViewerCanvas({ className, scene, ...props }: ModelViewerCanvasProps) {
  const { webgl, mode, select, gizmoBusy } = useModelViewer();
  return (
    <div data-slot="model-viewer-canvas" className={cn("absolute inset-0", className)} {...props}>
      {webgl ? (
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          gl={{
            antialias: true,
            stencil: true,
            powerPreference: "high-performance",
            localClippingEnabled: true,
            toneMapping: NeutralToneMapping,
          }}
          camera={{ fov: 30, up: [0, 0, 1], position: [220, -260, 200], near: 0.5, far: 20000 }}
          onPointerMissed={() => {
            if (!gizmoBusy.current) select(null);
          }}
        >
          <ModelViewerScene>{scene}</ModelViewerScene>
        </Canvas>
      ) : null}
      {webgl ? <ModelViewerDimensionLabels /> : null}
      {mode === "static" ? <ModelViewerFallback /> : null}
    </div>
  );
}

/** The dimensions' values over the canvas; the scene moves each one over its line. */
function ModelViewerDimensionLabels() {
  const { overlays, parts, offsets, dimensionLabels, labels } = useModelViewer();
  const marks = React.useMemo(
    () => dimensionMarks(modelBounds(parts, offsets), labels.length),
    [parts, offsets, labels.length],
  );
  if (!overlays.dimensions) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
      data-slot="model-viewer-dimensions"
    >
      {marks.labels.map((label, i) => (
        <span
          key={label.text + String(i)}
          ref={(el) => {
            dimensionLabels.current[i] = el;
          }}
          data-slot="model-viewer-dimension"
          className="absolute top-0 left-0 rounded-(--badge-radius) border border-line bg-popover/90 px-1 py-px font-mono text-[10px] leading-none whitespace-nowrap text-muted-foreground tabular-nums opacity-0 shadow-overlay"
        >
          {label.text}
        </span>
      ))}
    </div>
  );
}

/** Without WebGL: the parts and their sizes, centred over the sunken surface. */
function ModelViewerFallback({ className, ...props }: React.ComponentProps<"div">) {
  const { parts, bounds, labels } = useModelViewer();
  const size = bounds.isEmpty() ? null : bounds.getSize(bounds.min.clone());
  const visible = parts.filter((p) => p.visible !== false);
  return (
    <div
      data-slot="model-viewer-fallback"
      className={cn("flex size-full flex-col items-center justify-center gap-1 p-4 text-center", className)}
      {...props}
    >
      <p className="text-sm text-muted-foreground">{labels.unavailable}</p>
      <p className="text-xs text-subtle-foreground tabular-nums">
        {labels.parts(visible.length)}
        {size ? ` · ${labels.length(size.x)} × ${labels.length(size.y)} × ${labels.length(size.z)}` : ""}
      </p>
    </div>
  );
}

export { ModelViewer, ModelViewerCanvas, ModelViewerFallback };
