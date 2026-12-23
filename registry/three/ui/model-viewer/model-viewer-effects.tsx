/**
 * What grounds and marks the parts in the model viewer: the soft shadow they
 * cast where they stand, and the outline around a chosen one. Both are drawn
 * only when something moved or changed, on the viewer's own renderer.
 */
"use client";

import { useFrame, useThree } from "@react-three/fiber";
import * as React from "react";
import {
  AlwaysStencilFunc,
  Box3,
  type BufferGeometry,
  Color,
  DoubleSide,
  type Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  NotEqualStencilFunc,
  type Object3D,
  OrthographicCamera,
  type Plane,
  PlaneGeometry,
  ReplaceStencilOp,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { useModelViewer } from "@/registry/three/ui/model-viewer/model-viewer-context";

/** The layer of what casts a shadow: the parts, not the grid nor the marks. */
export const SHADOW_LAYER = 2;

const SHADOW_SIZE = 256;

/** The parts as seen from the ground, darker the closer they are to it. */
function makeCaster(): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ side: DoubleSide, depthTest: false, depthWrite: false, transparent: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );",
      "float near = clamp(1.0 - fragCoordZ, 0.0, 1.0); gl_FragColor = vec4(vec3(0.0), near * near);",
    );
  };
  return material;
}

const FULLSCREEN = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const makeBlur = () =>
  new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { map: { value: null }, stride: { value: new Vector2() } },
    vertexShader: FULLSCREEN,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D map;
      uniform vec2 stride;
      void main() {
        float sum = 0.0;
        float weight = 0.0;
        for (int i = -6; i <= 6; i++) {
          float w = exp(-float(i * i) / 14.0);
          sum += texture2D(map, vUv + stride * float(i)).a * w;
          weight += w;
        }
        gl_FragColor = vec4(0.0, 0.0, 0.0, sum / weight);
      }`,
  });

const makeGround = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { map: { value: null }, tint: { value: new Color() }, strength: { value: 0.5 } },
    vertexShader: FULLSCREEN,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D map;
      uniform vec3 tint;
      uniform float strength;
      void main() {
        // Seen from below by its camera: mirrored on the ground.
        gl_FragColor = vec4(tint, texture2D(map, vec2(1.0 - vUv.x, vUv.y)).a * strength);
        #include <colorspace_fragment>
      }`,
  });

/** One number for where every part stands: it changes with any of them. */
function stance(objects: ReadonlyMap<string, Object3D>): number {
  let sum = 0;
  let k = 1;
  for (const object of objects.values()) {
    const m = object.matrixWorld.elements;
    for (let i = 0; i < 16; i++) sum += (m[i] as number) * k++;
    sum += object.parent?.visible === false ? 0 : k * 7;
  }
  return sum;
}

const box = new Box3();
const world = new Box3();
const size = new Vector3();
const middle = new Vector3();

/** The shadow the parts cast on the bed (or under the lowest one without a bed). */
export function GroundShadow({ plane }: { plane: Plane | null }) {
  const { parts, offsets, bed, partObjects, theme } = useModelViewer();
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const ground = React.useRef<Mesh>(null);
  const kit = React.useMemo(() => {
    const camera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1);
    camera.up.set(0, 1, 0);
    camera.layers.set(SHADOW_LAYER);
    return {
      camera,
      caster: makeCaster(),
      blur: makeBlur(),
      quad: new FullScreenQuad(),
      sheet: makeGround(),
      plane: new PlaneGeometry(1, 1),
      a: new WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { depthBuffer: false }),
      b: new WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { depthBuffer: false }),
    };
  }, []);
  React.useEffect(
    () => () => {
      for (const part of [kit.caster, kit.blur, kit.quad, kit.sheet, kit.plane, kit.a, kit.b]) part.dispose();
    },
    [kit],
  );
  const drawn = React.useRef(Number.NaN);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another shape, cut or place needs another shadow.
  React.useLayoutEffect(() => {
    drawn.current = Number.NaN;
    invalidate();
  }, [parts, offsets, plane, bed, invalidate]);
  React.useLayoutEffect(() => {
    kit.sheet.uniforms.tint?.value.set(theme.shade);
    invalidate();
  }, [kit, theme.shade, invalidate]);

  useFrame(() => {
    const sheet = ground.current;
    if (!sheet) return;
    scene.updateMatrixWorld();
    const now = stance(partObjects);
    if (now === drawn.current) return;
    drawn.current = now;

    box.makeEmpty();
    for (const holder of partObjects.values()) {
      if (holder.parent?.visible === false) continue;
      for (const child of holder.children) {
        const geometry = (child as Mesh).geometry as BufferGeometry | undefined;
        if (!child.layers.isEnabled(SHADOW_LAYER) || !geometry?.boundingBox) continue;
        box.union(world.copy(geometry.boundingBox).applyMatrix4(child.matrixWorld));
      }
    }
    sheet.visible = !box.isEmpty();
    if (!sheet.visible) return;
    box.getSize(size);
    box.getCenter(middle);
    const reach = Math.max(size.x, size.y, size.z);
    const side = Math.max(size.x, size.y) + reach * 0.7;
    const floor = bed ? 0 : box.min.z;
    sheet.position.set(middle.x, middle.y, floor - 0.01);
    sheet.scale.setScalar(side);

    const { camera, caster, blur, quad, sheet: material, a, b } = kit;
    camera.left = camera.bottom = -side / 2;
    camera.right = camera.top = side / 2;
    camera.near = -0.05;
    camera.far = reach * 0.75;
    camera.position.set(middle.x, middle.y, floor);
    camera.lookAt(middle.x, middle.y, floor + 1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const { background, environment, overrideMaterial } = scene;
    const target = gl.getRenderTarget();
    const alpha = gl.getClearAlpha();
    scene.background = scene.environment = null;
    scene.overrideMaterial = caster;
    caster.clippingPlanes = plane ? [plane] : null;
    gl.setClearAlpha(0);
    gl.setRenderTarget(a);
    gl.clear();
    gl.render(scene, camera);
    scene.background = background;
    scene.environment = environment;
    scene.overrideMaterial = overrideMaterial;

    quad.material = blur;
    const pass = (from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number) => {
      if (blur.uniforms.map) blur.uniforms.map.value = from.texture;
      blur.uniforms.stride?.value.set(x / SHADOW_SIZE, y / SHADOW_SIZE);
      gl.setRenderTarget(to);
      gl.clear();
      quad.render(gl);
    };
    // Wide then tight: soft at the edge, without the bands of a single wide pass.
    for (const spread of [2.2, 0.8]) {
      pass(a, b, spread, 0);
      pass(b, a, 0, spread);
    }
    gl.setRenderTarget(target);
    gl.setClearAlpha(alpha);
    if (material.uniforms.map) material.uniforms.map.value = a.texture;
  });

  return (
    <mesh ref={ground} geometry={kit.plane} material={kit.sheet} raycast={noRaycast} renderOrder={1} visible={false} />
  );
}

const noRaycast = () => {};

const AROUND = Array.from(
  { length: 8 },
  (_, i) => new Vector2(Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)),
);
const OUTLINE_BIT = 0x80;

/**
 * A line of even width around a part, in the accent: its shape stamped in the
 * stencil, then drawn again a little to each side where the stamp is not. Sharp
 * edges stay closed (no normals involved), and it shows through what hides the part.
 */
export function PartOutline({
  geometry,
  plane,
  color,
  width = 2,
}: {
  geometry: BufferGeometry;
  plane: Plane | null;
  color: string;
  /** CSS px. */
  width?: number;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const view = useThree((s) => s.size);
  const { stamp, sides } = React.useMemo(() => {
    const base = {
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      stencilWrite: true,
      stencilRef: OUTLINE_BIT,
      stencilFuncMask: OUTLINE_BIT,
      stencilWriteMask: OUTLINE_BIT,
    } as const;
    return {
      stamp: new MeshBasicMaterial({
        ...base,
        colorWrite: false,
        stencilFunc: AlwaysStencilFunc,
        stencilZPass: ReplaceStencilOp,
      }),
      sides: AROUND.map(() => {
        const material = new MeshBasicMaterial({ ...base, stencilFunc: NotEqualStencilFunc });
        const shift = { value: new Vector2() };
        material.userData.shift = shift;
        material.onBeforeCompile = (shader) => {
          shader.uniforms.uShift = shift;
          shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nuniform vec2 uShift;")
            .replace(
              "#include <project_vertex>",
              "#include <project_vertex>\ngl_Position.xy += uShift * gl_Position.w;",
            );
        };
        material.customProgramCacheKey = () => "bibz-part-outline";
        return material;
      }),
    };
  }, []);
  React.useEffect(
    () => () => {
      for (const material of [stamp, ...sides]) material.dispose();
    },
    [stamp, sides],
  );
  React.useLayoutEffect(() => {
    const planes = plane ? [plane] : null;
    stamp.clippingPlanes = planes;
    sides.forEach((material, i) => {
      const { x, y } = AROUND[i] as Vector2;
      material.clippingPlanes = planes;
      material.color.set(color);
      material.userData.shift.value.set((2 * width * x) / view.width, (2 * width * y) / view.height);
    });
    invalidate();
    return () => invalidate();
  }, [stamp, sides, plane, color, width, view, invalidate]);
  return (
    <>
      <mesh geometry={geometry} material={stamp} raycast={noRaycast} renderOrder={20000} />
      {sides.map((material, i) => (
        <mesh key={i} geometry={geometry} material={material} raycast={noRaycast} renderOrder={20001} />
      ))}
    </>
  );
}
