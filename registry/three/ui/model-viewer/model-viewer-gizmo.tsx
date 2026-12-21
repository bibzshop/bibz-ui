/**
 * Model viewer gizmo — arrows or rings on the selected part to move or turn
 * it, pivoting on the part's centre. It changes the part's matrix as drawn
 * (no React render while dragging) and reports it: `onTransformChange(partId,
 * matrix, phase)` with the new 4×4 `transform` (column-major), `phase`
 * `"change"` while dragging and `"end"` on release. Keep the part where it was
 * left by passing that matrix back as its `transform`.
 *
 * Use inside the canvas: `<ModelViewerCanvas scene={<ModelViewerGizmo mode="rotate" />} />`.
 * Props: `mode` (`translate` | `rotate`), `space` (`world` | `local`),
 * `translationSnap` (mm), `rotationSnap` (degrees), `size`, `onTransformChange`.
 */
"use client";

import { TransformControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as React from "react";
import { Matrix4, Object3D, Vector3 } from "three";
import { partBounds } from "@/registry/three/ui/model-viewer/model-geometry";
import { useModelViewer } from "@/registry/three/ui/model-viewer/model-viewer-context";

export type TransformPhase = "change" | "end";

export interface ModelViewerGizmoProps {
  /** Default `translate`. */
  mode?: "translate" | "rotate";
  /** Axes of the bed (`world`, default) or of the part (`local`). */
  space?: "world" | "local";
  /** Moves by steps of this many mm. */
  translationSnap?: number;
  /** Turns by steps of this many degrees. */
  rotationSnap?: number;
  /** Size of the handles. Default 1. */
  size?: number;
  onTransformChange?: (partId: string, matrix: number[], phase: TransformPhase) => void;
}

/** The new `transform` of a part whose pivot (at `centre`, in the part's frame) now stands at `pivotWorld`. */
export function transformFromPivot(pivotWorld: Matrix4, parentWorld: Matrix4, centre: Vector3): Matrix4 {
  return parentWorld
    .clone()
    .invert()
    .multiply(pivotWorld)
    .multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z));
}

function ModelViewerGizmo({
  mode = "translate",
  space = "world",
  translationSnap,
  rotationSnap,
  size = 1,
  onTransformChange,
}: ModelViewerGizmoProps) {
  const { selectedId, partObjects, parts, gizmoBusy } = useModelViewer();
  const invalidate = useThree((s) => s.invalidate);
  const [pivot] = React.useState(() => new Object3D());
  const part = parts.find((p) => p.id === selectedId && p.visible !== false);
  const centre = React.useMemo(
    () => (part ? partBounds({ positions: part.positions }).getCenter(new Vector3()) : new Vector3()),
    [part],
  );
  // The parts register their matrix group after this renders: look it up each frame, cheaply.
  const [target, setTarget] = React.useState<Object3D | undefined>(undefined);
  useFrame(() => {
    const found = selectedId ? partObjects.get(selectedId) : undefined;
    if (found !== target) setTarget(found);
  });

  // The pivot stands at the part's centre as drawn; re-read when the part or its props change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new `transform` prop moves the part.
  React.useLayoutEffect(() => {
    if (!target) return;
    target.updateWorldMatrix(true, false);
    target.matrixWorld
      .clone()
      .multiply(new Matrix4().makeTranslation(centre.x, centre.y, centre.z))
      .decompose(pivot.position, pivot.quaternion, pivot.scale);
    pivot.updateMatrixWorld();
    invalidate();
  }, [target, centre, pivot, invalidate, part?.transform]);

  if (!target || !selectedId) return null;
  const apply = (phase: TransformPhase) => {
    pivot.updateMatrixWorld();
    target.parent?.updateWorldMatrix(true, false);
    const next = transformFromPivot(pivot.matrixWorld, target.parent?.matrixWorld ?? new Matrix4(), centre);
    target.matrix.copy(next);
    target.matrixWorldNeedsUpdate = true;
    invalidate();
    onTransformChange?.(selectedId, next.toArray(), phase);
  };
  return (
    <>
      <primitive object={pivot} />
      <TransformControls
        object={pivot}
        mode={mode}
        space={space}
        size={size}
        translationSnap={translationSnap ?? null}
        rotationSnap={rotationSnap === undefined ? null : (rotationSnap * Math.PI) / 180}
        onObjectChange={() => apply("change")}
        onMouseDown={() => {
          gizmoBusy.current = true;
        }}
        onMouseUp={() => {
          apply("end");
          // The click that ends a drag must not clear the selection.
          setTimeout(() => {
            gizmoBusy.current = false;
          }, 0);
        }}
      />
    </>
  );
}

export { ModelViewerGizmo };
