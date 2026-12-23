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
  type Group,
  IncrementWrapStencilOp,
  LineBasicMaterial,
  Matrix3,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  type MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  type Object3D,
  type PerspectiveCamera,
  type Plane,
  ReplaceStencilOp,
  Vector3,
} from "three";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { createStudioEnvironment, STUDIO_ROTATION } from "@/registry/three/lib/three-core";
import { bvhRaycast, prepareRaycast, triangleNormal } from "@/registry/three/ui/model-viewer/model-bvh";
import {
  bedRect,
  dimensionMarks,
  framingBox,
  highlightGeometry,
  type ModelPart,
  modelBounds,
  placeSectionCap,
  sectionPlane,
  syncCapColor,
  toBufferGeometry,
  vertexColorSize,
  viewPose,
} from "@/registry/three/ui/model-viewer/model-geometry";
import { type ModelPick, useModelViewer, type Vec3 } from "@/registry/three/ui/model-viewer/model-viewer-context";
import { GroundShadow, PartOutline, SHADOW_LAYER } from "@/registry/three/ui/model-viewer/model-viewer-effects";
import { printMaterialKey, setPrintHighlight, usePrintMaterial } from "@/registry/three/ui/print-material";

/* ── light ──────────────────────────────────────────────────────────────── */

function StudioLight() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const { theme } = useModelViewer();
  const key = React.useRef<DirectionalLight>(null);

  React.useEffect(() => {
    const env = createStudioEnvironment(gl);
    scene.environment = env;
    scene.environmentIntensity = 0.42;
    scene.environmentRotation.set(...STUDIO_ROTATION);
    invalidate();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene, invalidate]);

  React.useEffect(() => {
    scene.background = new Color(theme.background);
    invalidate();
  }, [scene, theme.background, invalidate]);

  // The key light stands above the viewer's left shoulder, where the page's own light is.
  useFrame(() => {
    const m = camera.matrixWorld.elements as unknown as number[];
    const [right, up, back] = [-0.75, 1, 0.8];
    const at = (i: number) =>
      (m[i] as number) * right + (m[4 + i] as number) * up + (m[8 + i] as number) * back + (i === 2 ? 0.6 : 0);
    key.current?.position.set(at(0), at(1), at(2));
  });

  return (
    <>
      <hemisphereLight args={["#ffffff", "#77777c", 0.5]} position={[0, 0, 1]} />
      <directionalLight ref={key} intensity={1.5} />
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
    const content = () => {
      const { parts, offsets, bed } = latest.current.ctx;
      return framingBox(modelBounds(parts, offsets), bed);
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
        const pose = viewPose(content(), view, camera.fov, aspect());
        go(pose.position, pose.target, pose.distance, animate && !latest.current.reduced);
      },
      frame(animate = true) {
        const c = controls.current;
        if (!c) return;
        const direction = c.getPosition(new Vector3()).sub(c.getTarget(new Vector3()));
        const pose = viewPose(content(), direction, camera.fov, aspect());
        go(pose.position, pose.target, pose.distance, animate && !latest.current.reduced);
      },
      setTransforms(transforms) {
        if (applyTransforms(latest.current.ctx.partObjects, transforms) > 0) invalidate();
      },
      getTransform(partId) {
        return latest.current.ctx.partObjects.get(partId)?.matrix.toArray();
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
  const {
    theme,
    selectedId,
    select,
    offsets,
    creaseAngle: viewerCrease,
    onPick,
    onHover,
    partObjects,
  } = useModelViewer();
  const invalidate = useThree((s) => s.invalidate);
  const { positions, indices, normals, colors } = part;
  const creaseAngle = part.creaseAngle ?? viewerCrease;
  const geometry = React.useMemo(
    () => toBufferGeometry({ positions, indices, normals, colors }, { creaseAngle }),
    [positions, indices, normals, colors, creaseAngle],
  );
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  const material = usePrintMaterial({
    ...part.material,
    vertexColors: !!colors,
    vertexAlpha: vertexColorSize(part) === 4,
    doubleSided: !!plane,
  });
  const matrix = React.useMemo(
    () => (part.transform ? new Matrix4().fromArray(Array.from(part.transform)) : new Matrix4()),
    [part.transform],
  );
  const lit = part.highlighted || selectedId === part.id;

  React.useLayoutEffect(() => {
    setPrintHighlight(material, part.highlighted ? theme.accent : null);
    material.clippingPlanes = plane ? [plane] : null;
    invalidate();
  }, [material, part.highlighted, theme.accent, plane, invalidate]);
  const look = printMaterialKey(part.material);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look needs a new frame.
  React.useEffect(() => invalidate(), [look, invalidate]);

  // The matrix group is what `setTransforms` and the gizmo move.
  const holder = React.useRef<Group>(null);
  React.useLayoutEffect(() => {
    const object = holder.current;
    if (!object) return;
    partObjects.set(part.id, object);
    return () => {
      if (partObjects.get(part.id) === object) partObjects.delete(part.id);
    };
  }, [partObjects, part.id]);

  // Picking wired: build the BVH while the browser is idle, before the first click.
  const picking = !!onPick || !!onHover;
  React.useEffect(() => {
    if (!picking) return;
    const id = setTimeout(() => prepareRaycast(geometry), 0);
    return () => clearTimeout(id);
  }, [picking, geometry]);

  const place = useGlide(offsets.get(part.id) ?? ORIGIN);
  const mesh = React.useRef<Mesh>(null);
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return;
    e.stopPropagation();
    select(part.id);
    if (onPick && mesh.current) onPick(pickOf(part.id, mesh.current, e));
  };
  const hover = onHover
    ? {
        onPointerMove: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          if (mesh.current) onHover(pickOf(part.id, mesh.current, e));
        },
        onPointerOut: () => onHover(null),
      }
    : {};

  const visible = part.visible !== false;
  return (
    <>
      <group ref={place} visible={visible}>
        <group ref={holder} matrix={matrix} matrixAutoUpdate={false}>
          {plane ? <SectionStencil geometry={geometry} plane={plane} order={order} /> : null}
          <mesh
            ref={(object) => {
              mesh.current = object;
              object?.layers.enable(SHADOW_LAYER);
            }}
            geometry={geometry}
            material={material}
            renderOrder={10000}
            raycast={bvhRaycast}
            onClick={onClick}
            {...hover}
            name={part.name ?? part.id}
          />
          {lit ? <PartOutline geometry={geometry} plane={plane} color={theme.accent} /> : null}
          {part.highlightedFaces && part.highlightedFaces.length > 0 ? (
            <FaceHighlight geometry={geometry} faces={part.highlightedFaces} plane={plane} color={theme.accent} />
          ) : null}
        </group>
      </group>
      {plane && visible ? (
        <SectionCap geometry={geometry} plane={plane} source={material} part={mesh} order={order} />
      ) : null}
    </>
  );
}

/**
 * A group that glides to `to` when it jumps (the exploded view opened by a
 * button) and follows it at once when it moves little by little (a slider).
 */
function useGlide(to: Vector3): React.RefObject<Group | null> {
  const group = React.useRef<Group>(null);
  const moving = React.useRef(false);
  const placed = React.useRef(false);
  const { bounds } = useModelViewer();
  const invalidate = useThree((s) => s.invalidate);
  const { reduced } = useMotionPreset();
  const far = bounds.isEmpty() ? 0 : 0.1 * bounds.min.distanceTo(bounds.max);
  const { x, y, z } = to;
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new place moves it.
  React.useLayoutEffect(() => {
    const object = group.current;
    if (!object) return;
    const jump = placed.current && !reduced && object.position.distanceTo(to) > far;
    // Already on its way: keep gliding to the new place.
    moving.current = jump || (moving.current && !reduced);
    placed.current = true;
    if (!moving.current) object.position.copy(to);
    invalidate();
  }, [x, y, z]);
  useFrame((_, delta) => {
    const object = group.current;
    if (!object || !moving.current) return;
    object.position.lerp(to, 1 - Math.exp(-14 * Math.min(delta, 1 / 30)));
    if (object.position.distanceTo(to) < far * 0.01) {
      object.position.copy(to);
      moving.current = false;
    }
    invalidate();
  });
  return group;
}

/** Writes matrices into the parts' matrix groups; returns how many parts moved. */
export function applyTransforms(
  objects: ReadonlyMap<string, Object3D>,
  transforms: Readonly<Record<string, ArrayLike<number>>>,
): number {
  let moved = 0;
  for (const id in transforms) {
    const object = objects.get(id);
    const matrix = transforms[id];
    if (!object || !matrix || matrix.length < 16) continue;
    object.matrix.fromArray(matrix as number[]);
    object.matrixWorldNeedsUpdate = true;
    moved++;
  }
  return moved;
}

const normalMatrix = new Matrix3();

/** The pick of an R3F event on a part's mesh: world and part frames. */
export function pickOf(partId: string, mesh: Mesh, e: ThreeEvent<MouseEvent | PointerEvent>): ModelPick {
  const geometry = mesh.geometry;
  const faceIndex = e.faceIndex ?? 0;
  const partNormal = triangleNormal(geometry.getAttribute("position").array, geometry.index?.array ?? null, faceIndex);
  const normal = partNormal.clone().applyMatrix3(normalMatrix.getNormalMatrix(mesh.matrixWorld)).normalize();
  const partPoint = e.point.clone().applyMatrix4(mesh.matrixWorld.clone().invert());
  return {
    partId,
    faceIndex,
    point: e.point.toArray() as Vec3,
    normal: normal.toArray() as Vec3,
    partPoint: partPoint.toArray() as Vec3,
    partNormal: partNormal.toArray() as Vec3,
    event: e.nativeEvent,
  };
}

/** A set of triangles over the part, in the accent colour (sharing the part's vertices). */
function FaceHighlight({
  geometry,
  faces,
  plane,
  color,
}: {
  geometry: BufferGeometry;
  faces: ArrayLike<number>;
  plane: Plane | null;
  color: string;
}) {
  const overlay = React.useMemo(() => highlightGeometry(geometry, faces), [geometry, faces]);
  React.useEffect(() => () => overlay.dispose(), [overlay]);
  const material = React.useMemo(
    () =>
      new MeshBasicMaterial({
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [],
  );
  React.useEffect(() => () => material.dispose(), [material]);
  const invalidate = useThree((s) => s.invalidate);
  React.useLayoutEffect(() => {
    material.color.set(color);
    material.clippingPlanes = plane ? [plane] : null;
    invalidate();
  }, [material, color, plane, invalidate]);
  return <mesh geometry={overlay} material={material} renderOrder={10001} raycast={noRaycast} />;
}

const ORIGIN = new Vector3();
const scratch = new Vector3();

/**
 * Filled caps on the cut (three.js' `webgl_clipping_stencil`): back faces add
 * to the stencil, front faces subtract, and a plane draws where it is odd.
 * Each part fills and clears the stencil in turn (`order`), so caps keep their part's colour.
 */
function SectionStencil({ geometry, plane, order }: { geometry: BufferGeometry; plane: Plane; order: number }) {
  const [back, front] = React.useMemo(() => {
    const base = {
      depthWrite: false,
      depthTest: false,
      colorWrite: false,
      stencilWrite: true,
      stencilFunc: AlwaysStencilFunc,
    } as const;
    return [
      new MeshBasicMaterial({
        ...base,
        side: BackSide,
        stencilFail: IncrementWrapStencilOp,
        stencilZFail: IncrementWrapStencilOp,
        stencilZPass: IncrementWrapStencilOp,
      }),
      new MeshBasicMaterial({
        ...base,
        side: FrontSide,
        stencilFail: DecrementWrapStencilOp,
        stencilZFail: DecrementWrapStencilOp,
        stencilZPass: DecrementWrapStencilOp,
      }),
    ];
  }, []);
  React.useEffect(
    () => () => {
      back.dispose();
      front.dispose();
    },
    [back, front],
  );
  // A new plane needs its own frame: with `frameloop="demand"` nothing else asks for one.
  const invalidate = useThree((st) => st.invalidate);
  React.useLayoutEffect(() => {
    back.clippingPlanes = [plane];
    front.clippingPlanes = [plane];
    invalidate();
  }, [plane, back, front, invalidate]);
  return (
    <>
      <mesh geometry={geometry} material={back} renderOrder={order * 2 + 1} raycast={noRaycast} />
      <mesh geometry={geometry} material={front} renderOrder={order * 2 + 1} raycast={noRaycast} />
    </>
  );
}

/** The cap itself, in world space: on the plane, under the part as it stands (transform and explode applied). */
function SectionCap({
  geometry,
  plane,
  source,
  part,
  order,
}: {
  geometry: BufferGeometry;
  plane: Plane;
  source: MeshPhysicalMaterial;
  part: React.RefObject<Mesh | null>;
  order: number;
}) {
  const cap = React.useMemo(
    () =>
      new MeshStandardMaterial({
        roughness: 0.9,
        metalness: 0,
        side: DoubleSide,
        stencilWrite: true,
        stencilRef: 0,
        stencilFunc: NotEqualStencilFunc,
        stencilFail: ReplaceStencilOp,
        stencilZFail: ReplaceStencilOp,
        stencilZPass: ReplaceStencilOp,
      }),
    [],
  );
  React.useEffect(() => () => cap.dispose(), [cap]);
  const capMesh = React.useRef<Mesh>(null);
  // Every frame: the part's colour may change during a cut, and so may its place.
  useFrame(() => {
    const mesh = capMesh.current;
    const target = part.current;
    if (!mesh || !target || !geometry.boundingSphere) return;
    syncCapColor(cap.color, source.color);
    placeSectionCap(mesh, target, geometry.boundingSphere, plane);
  });
  return (
    <mesh
      ref={capMesh}
      material={cap}
      renderOrder={order * 2 + 1.5}
      raycast={noRaycast}
      onAfterRender={(renderer) => renderer.clearStencil()}
    >
      <planeGeometry args={[1, 1]} />
    </mesh>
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
      <GroundShadow plane={plane} />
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

/**
 * Grid lines that fade away from the parts: the bed keeps its scale under
 * them and stays quiet everywhere else.
 */
function useGridMaterial(color: string, x: number, y: number, reach: number): LineBasicMaterial {
  const [fade] = React.useState(() => ({ value: new Vector3() }));
  const material = React.useMemo(() => {
    const lines = new LineBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false });
    lines.onBeforeCompile = (shader) => {
      shader.uniforms.uFade = fade;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vGrid;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrid = position.xy;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vGrid;\nuniform vec3 uFade;")
        .replace(
          "#include <opaque_fragment>",
          "diffuseColor.a *= 1.0 - smoothstep(0.35, 1.0, distance(vGrid, uFade.xy) / uFade.z);\n#include <opaque_fragment>",
        );
    };
    return lines;
  }, [fade]);
  React.useEffect(() => () => material.dispose(), [material]);
  React.useLayoutEffect(() => {
    material.color.set(color);
    fade.value.set(x, y, reach);
  }, [material, fade, color, x, y, reach]);
  return material;
}

function BedGrid() {
  const { bed, theme, bounds } = useModelViewer();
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
  // Around the parts; the whole bed when it is empty.
  const empty = bounds.isEmpty();
  const cx = empty ? (x0 + x1) / 2 : (bounds.min.x + bounds.max.x) / 2;
  const cy = empty ? (y0 + y1) / 2 : (bounds.min.y + bounds.max.y) / 2;
  const spread = empty ? Math.hypot(x1 - x0, y1 - y0) : bounds.min.distanceTo(bounds.max);
  const minorMaterial = useGridMaterial(theme.gridMinor, cx, cy, spread * 1.3);
  const majorMaterial = useGridMaterial(theme.gridMajor, cx, cy, spread * 2.4);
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
  const { parts, offsets, theme, dimensionLabels, labels } = useModelViewer();
  const box = React.useMemo(() => modelBounds(parts, offsets), [parts, offsets]);
  const marks = React.useMemo(() => dimensionMarks(box, labels.length), [box, labels.length]);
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
