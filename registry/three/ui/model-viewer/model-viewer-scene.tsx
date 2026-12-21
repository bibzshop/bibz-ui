/**
 * What the model viewer draws inside its canvas: the studio light, the
 * camera controls, one mesh per part (exploded, clipped, highlighted), the
 * section caps, the bed grid, the build volume and the dimensions. Every
 * geometry and material it makes is disposed when its part goes.
 */
"use client";

import { CameraControls } from "@react-three/drei";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import * as React from "react";
import {
  AlwaysStencilFunc,
  BackSide,
  BufferGeometry,
  Color,
  DecrementWrapStencilOp,
  type DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  IncrementWrapStencilOp,
  LineBasicMaterial,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  type MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  type PerspectiveCamera,
  Plane,
  ReplaceStencilOp,
  Vector3,
} from "three";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { createStudioEnvironment } from "@/registry/three/lib/three-core";
import {
  bedRect,
  dimensionMarks,
  framingSphere,
  type ModelPart,
  modelBounds,
  toBufferGeometry,
  viewPose,
} from "@/registry/three/ui/model-viewer/model-geometry";
import { type ModelSection, useModelViewer } from "@/registry/three/ui/model-viewer/model-viewer-context";
import { printMaterialKey, setPrintHighlight, usePrintMaterial } from "@/registry/three/ui/print-material";

const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) } as const;

/** The clipping plane of a section: keeps `axis ≤ offset`, or `≥` when flipped. */
export function sectionPlane(section: ModelSection): Plane {
  const normal = AXES[section.axis].clone().multiplyScalar(section.flip ? 1 : -1);
  return new Plane(normal, section.flip ? -section.offset : section.offset);
}

/* ── light ──────────────────────────────────────────────────────────────── */

function StudioLight() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const { theme } = useModelViewer();
  const controls = useThree((s) => s.controls) as CameraControls | null;
  const key = React.useRef<DirectionalLight>(null);

  React.useEffect(() => {
    const env = createStudioEnvironment(gl);
    scene.environment = env;
    scene.environmentIntensity = 0.75;
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);

  React.useEffect(() => {
    scene.background = new Color(theme.background);
  }, [scene, theme.background]);

  // A head light, a little above the eye: the side facing the camera is always lit.
  useFrame(() => {
    const light = key.current;
    if (!light) return;
    light.position.copy(camera.position);
    if (controls) light.position.sub(controls.getTarget(scratch));
    light.position.z += light.position.length() * 0.35;
  });

  return (
    <>
      <hemisphereLight args={["#ffffff", "#8a8a8a", 0.55]} />
      <directionalLight ref={key} intensity={1.1} />
    </>
  );
}

/* ── camera ─────────────────────────────────────────────────────────────── */

function Controls() {
  const ctx = useModelViewer();
  const controls = React.useRef<CameraControls>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const motion = useMotionPreset();
  const latest = React.useRef({ ctx, size, reduced: motion.reduced });
  latest.current = { ctx, size, reduced: motion.reduced };

  React.useImperativeHandle(ctx.api, () => {
    const sphere = () => {
      const { parts, offsets, bed } = latest.current.ctx;
      return framingSphere(modelBounds(parts, offsets), bed);
    };
    const go = (position: Vector3, target: Vector3, distance: number, animate: boolean) => {
      const c = controls.current;
      if (!c) return;
      camera.near = Math.max(0.05, distance / 500);
      camera.far = distance * 60;
      camera.updateProjectionMatrix();
      c.minDistance = distance / 50;
      c.maxDistance = distance * 12;
      void c.setLookAt(position.x, position.y, position.z, target.x, target.y, target.z, animate);
      invalidate();
    };
    const aspect = () => latest.current.size.width / Math.max(1, latest.current.size.height);
    return {
      setView(view, animate = true) {
        const pose = viewPose(sphere(), view, camera.fov, aspect());
        go(pose.position, pose.target, pose.distance, animate && !latest.current.reduced);
      },
      frame(animate = true) {
        const c = controls.current;
        if (!c) return;
        const s = sphere();
        const pose = viewPose(s, "iso", camera.fov, aspect());
        const dir = c.getPosition(new Vector3()).sub(c.getTarget(new Vector3())).normalize();
        go(
          s.center.clone().addScaledVector(dir, pose.distance),
          s.center,
          pose.distance,
          animate && !latest.current.reduced,
        );
      },
    };
  }, [camera, invalidate]);

  const { api, view, fitKey, parts } = ctx;
  const framed = React.useRef(false);
  const hasContent = parts.length > 0;
  React.useEffect(() => {
    if (framed.current && !hasContent) return;
    api.current?.setView(view, false);
    framed.current = hasContent;
  }, [api, view, hasContent]);
  const lastFitKey = React.useRef(fitKey);
  React.useEffect(() => {
    if (Object.is(lastFitKey.current, fitKey)) return;
    lastFitKey.current = fitKey;
    api.current?.frame(true);
  }, [api, fitKey]);

  return <CameraControls ref={controls} makeDefault dollyToCursor smoothTime={motion.reduced ? 0 : 0.22} />;
}

/* ── parts ──────────────────────────────────────────────────────────────── */

function PartMesh({ part, plane, order }: { part: ModelPart; plane: Plane | null; order: number }) {
  const { theme, selectedId, select, offsets } = useModelViewer();
  const invalidate = useThree((s) => s.invalidate);
  const { positions, indices, normals, colors } = part;
  const geometry = React.useMemo(
    () => toBufferGeometry({ positions, indices, normals, colors }),
    [positions, indices, normals, colors],
  );
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  const material = usePrintMaterial({ ...part.material, vertexColors: !!part.colors, doubleSided: !!plane });
  const matrix = React.useMemo(
    () => (part.transform ? new Matrix4().fromArray(Array.from(part.transform)) : new Matrix4()),
    [part.transform],
  );
  const lit = part.highlighted || selectedId === part.id;

  React.useLayoutEffect(() => {
    setPrintHighlight(material, lit ? theme.accent : null);
    material.clippingPlanes = plane ? [plane] : null;
    invalidate();
  }, [material, lit, theme.accent, plane, invalidate]);
  const look = printMaterialKey(part.material);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look needs a new frame.
  React.useEffect(() => invalidate(), [look, invalidate]);

  const offset = offsets.get(part.id);
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return;
    e.stopPropagation();
    select(part.id);
  };

  return (
    <group position={offset ?? ORIGIN} visible={part.visible !== false}>
      <group matrix={matrix} matrixAutoUpdate={false}>
        {plane ? <SectionStencil geometry={geometry} plane={plane} source={material} order={order} /> : null}
        <mesh
          geometry={geometry}
          material={material}
          renderOrder={10000}
          onClick={onClick}
          name={part.name ?? part.id}
        />
      </group>
    </group>
  );
}

const ORIGIN = new Vector3();
const scratch = new Vector3();

/**
 * Filled caps on the cut (three.js' `webgl_clipping_stencil`): back faces add
 * to the stencil, front faces subtract, and a plane draws where it is odd.
 */
function SectionStencil({
  geometry,
  plane,
  source,
  order,
}: {
  geometry: BufferGeometry;
  plane: Plane;
  source: MeshPhysicalMaterial;
  /** Each part fills and clears the stencil in turn, so caps keep their part's colour. */
  order: number;
}) {
  const [back, front, cap] = React.useMemo(() => {
    const base = {
      depthWrite: false,
      depthTest: false,
      colorWrite: false,
      stencilWrite: true,
      stencilFunc: AlwaysStencilFunc,
    } as const;
    const back = new MeshBasicMaterial({
      ...base,
      side: BackSide,
      stencilFail: IncrementWrapStencilOp,
      stencilZFail: IncrementWrapStencilOp,
      stencilZPass: IncrementWrapStencilOp,
    });
    const front = new MeshBasicMaterial({
      ...base,
      side: FrontSide,
      stencilFail: DecrementWrapStencilOp,
      stencilZFail: DecrementWrapStencilOp,
      stencilZPass: DecrementWrapStencilOp,
    });
    const cap = new MeshStandardMaterial({
      roughness: 0.9,
      metalness: 0,
      side: DoubleSide,
      stencilWrite: true,
      stencilRef: 0,
      stencilFunc: NotEqualStencilFunc,
      stencilFail: ReplaceStencilOp,
      stencilZFail: ReplaceStencilOp,
      stencilZPass: ReplaceStencilOp,
    });
    return [back, front, cap];
  }, []);
  React.useEffect(
    () => () => {
      back.dispose();
      front.dispose();
      cap.dispose();
    },
    [back, front, cap],
  );
  React.useLayoutEffect(() => {
    back.clippingPlanes = [plane];
    front.clippingPlanes = [plane];
    cap.color.copy(source.color).multiplyScalar(0.72);
  }, [plane, back, front, cap, source.color]);

  const capMesh = React.useRef<Mesh>(null);
  const radius = geometry.boundingSphere?.radius ?? 100;
  useFrame(() => {
    const mesh = capMesh.current;
    if (!mesh?.parent) return;
    // The cap lies on the plane in world space, whatever the part's transform.
    const point = plane.coplanarPoint(new Vector3());
    mesh.position.copy(point).applyMatrix4(mesh.parent.matrixWorld.clone().invert());
    mesh.lookAt(point.add(plane.normal));
  });

  return (
    <>
      <mesh geometry={geometry} material={back} renderOrder={order * 2 + 1} raycast={noRaycast} />
      <mesh geometry={geometry} material={front} renderOrder={order * 2 + 1} raycast={noRaycast} />
      <mesh
        ref={capMesh}
        material={cap}
        renderOrder={order * 2 + 1.5}
        raycast={noRaycast}
        onAfterRender={(renderer) => renderer.clearStencil()}
      >
        <planeGeometry args={[radius * 6, radius * 6]} />
      </mesh>
    </>
  );
}

function noRaycast() {}

function Parts() {
  const { parts, section } = useModelViewer();
  const plane = React.useMemo(() => (section ? sectionPlane(section) : null), [section]);
  return (
    <>
      {parts.map((part, i) => (
        <PartMesh key={part.id} part={part} plane={plane} order={i} />
      ))}
    </>
  );
}

/* ── bed, volume, dimensions ────────────────────────────────────────────── */

function useLines(points: number[]): BufferGeometry {
  const key = points.join(",");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the points.
  const geometry = React.useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    return g;
  }, [key]);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function useLineMaterial(color: string, opacity = 1): LineBasicMaterial {
  const material = React.useMemo(() => new LineBasicMaterial({ toneMapped: false, transparent: true }), []);
  React.useEffect(() => () => material.dispose(), [material]);
  React.useLayoutEffect(() => {
    material.color.set(color);
    material.opacity = opacity;
  }, [material, color, opacity]);
  return material;
}

function BedGrid() {
  const { bed, theme } = useModelViewer();
  const [x0, y0, x1, y1] = bed ? bedRect(bed) : [0, 0, 0, 0];
  const { minor, major } = React.useMemo(() => {
    const minor: number[] = [];
    const major: number[] = [];
    const step = 10;
    const z = -0.02;
    for (let x = Math.ceil(x0 / step) * step; x <= x1 + 1e-6; x += step)
      (Math.abs(x % 50) < 1e-6 ? major : minor).push(x, y0, z, x, y1, z);
    for (let y = Math.ceil(y0 / step) * step; y <= y1 + 1e-6; y += step)
      (Math.abs(y % 50) < 1e-6 ? major : minor).push(x0, y, z, x1, y, z);
    return { minor, major };
  }, [x0, y0, x1, y1]);
  const outline = [x0, y0, 0, x1, y0, 0, x1, y0, 0, x1, y1, 0, x1, y1, 0, x0, y1, 0, x0, y1, 0, x0, y0, 0];
  const minorGeometry = useLines(minor);
  const majorGeometry = useLines(major);
  const outlineGeometry = useLines(outline);
  const minorMaterial = useLineMaterial(theme.gridMinor);
  const majorMaterial = useLineMaterial(theme.gridMajor);
  const outlineMaterial = useLineMaterial(theme.plate);
  const fill = React.useMemo(() => new MeshBasicMaterial({ toneMapped: false, depthWrite: false }), []);
  React.useEffect(() => () => fill.dispose(), [fill]);
  React.useLayoutEffect(() => void fill.color.set(theme.plateFill), [fill, theme.plateFill]);
  if (!bed) return null;
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, -0.05]} material={fill} raycast={noRaycast} renderOrder={-1}>
        <planeGeometry args={[x1 - x0, y1 - y0]} />
      </mesh>
      <lineSegments geometry={minorGeometry} material={minorMaterial} raycast={noRaycast} />
      <lineSegments geometry={majorGeometry} material={majorMaterial} raycast={noRaycast} />
      <lineSegments geometry={outlineGeometry} material={outlineMaterial} raycast={noRaycast} />
    </group>
  );
}

function boxEdges(min: Vector3, max: Vector3): number[] {
  const c = [
    [min.x, min.y, min.z],
    [max.x, min.y, min.z],
    [max.x, max.y, min.z],
    [min.x, max.y, min.z],
    [min.x, min.y, max.z],
    [max.x, min.y, max.z],
    [max.x, max.y, max.z],
    [min.x, max.y, max.z],
  ];
  const edges = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7];
  return edges.flatMap((i) => c[i] as number[]);
}

function BuildVolume() {
  const { bed, theme } = useModelViewer();
  const [x0, y0, x1, y1] = bed ? bedRect(bed) : [0, 0, 0, 0];
  const geometry = useLines(boxEdges(new Vector3(x0, y0, 0), new Vector3(x1, y1, bed?.z ?? 0)));
  const material = useLineMaterial(theme.frame, 0.55);
  if (!bed?.z) return null;
  return <lineSegments geometry={geometry} material={material} raycast={noRaycast} />;
}

function Dimensions() {
  const { parts, offsets, theme, dimensionLabels } = useModelViewer();
  const box = React.useMemo(() => modelBounds(parts, offsets), [parts, offsets]);
  const marks = React.useMemo(() => dimensionMarks(box), [box]);
  const frame = useLines(box.isEmpty() ? [] : boxEdges(box.min, box.max));
  const measures = useLines(marks.lines);
  const frameMaterial = useLineMaterial(theme.frame, 0.5);
  const measureMaterial = useLineMaterial(theme.measure, 0.9);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  // biome-ignore lint/correctness/useExhaustiveDependencies: new marks need a frame to place their labels.
  React.useEffect(() => invalidate(), [marks, invalidate]);
  // The labels are DOM (crisp, themed); each frame moves them over their 3D point.
  useFrame(() => {
    marks.labels.forEach((label, i) => {
      const el = dimensionLabels.current?.[i];
      if (!el) return;
      const p = scratch.copy(label.position).project(camera);
      const x = ((p.x + 1) / 2) * size.width;
      const y = ((1 - p.y) / 2) * size.height;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      el.style.opacity = p.z < 1 ? "1" : "0";
    });
  });
  if (box.isEmpty()) return null;
  return (
    <group>
      <lineSegments geometry={frame} material={frameMaterial} raycast={noRaycast} />
      <lineSegments geometry={measures} material={measureMaterial} raycast={noRaycast} />
    </group>
  );
}

/* ── scene ──────────────────────────────────────────────────────────────── */

/** Everything the viewer draws; `children` are extra three.js objects in the bed's frame. */
export function ModelViewerScene({ children }: { children?: React.ReactNode }) {
  const { overlays, bed } = useModelViewer();
  return (
    <>
      <StudioLight />
      <Controls />
      <Parts />
      {overlays.grid && bed ? <BedGrid /> : null}
      {overlays.volume && bed?.z ? <BuildVolume /> : null}
      {overlays.dimensions ? <Dimensions /> : null}
      {children}
    </>
  );
}
