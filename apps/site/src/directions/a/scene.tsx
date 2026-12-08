/**
 * The vault in WebGL: every showcased component is a slab on the walls of its
 * family's aisle, the camera travels down the aisles with the scroll, and a
 * style change re-materialises the slabs in a wave that runs away from the
 * camera. Loaded lazily, in its own chunk.
 *
 * Budget: one instanced mesh per layer (body, face, and for some styles a hard
 * drop and an outline), so 2-4 draw calls per style and twice that during a
 * transition, plus the dust. No post-processing; DPR capped at 1.75.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { type Atlas, drawAtlas } from "./atlas";
import { bodyGeometry, bodyGround, clayTint, color, inkOn, mix, type Recipe, recipeFor } from "./recipes";
import type { ThemeSnapshot } from "./theme-snapshot";
import { cameraZ, SLAB_H, SLAB_W, type Slab, type Vault } from "./vault-layout";

export interface SceneProps {
  readonly vault: Vault;
  readonly snap: ThemeSnapshot;
  readonly progress: RefObject<number>;
  readonly pointer: RefObject<{ x: number; y: number }>;
  readonly reduced: boolean;
  readonly active: boolean;
  readonly compact: boolean;
}

/** A style as worn by the scene: the snapshot it was read from and its atlas. */
interface Look {
  readonly id: number;
  readonly snap: ThemeSnapshot;
  readonly atlas: Atlas;
}

interface Transition {
  start: number;
  /** Per-slab delay in [0, 1], set when the transition starts. */
  delays: Float32Array;
}

const DURATION = 1.9;
const STILL_P = 0.035;

const faceVertex = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec2 aCell;
uniform vec2 uCells;
varying vec2 vUv;
void main() {
  vUv = vec2((aCell.x + uv.x) / uCells.x, 1.0 - (aCell.y + 1.0 - uv.y) / uCells.y);
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const faceFragment = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map;
uniform vec3 uInk;
uniform vec3 uAccent;
varying vec2 vUv;
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.04) discard;
  gl_FragColor = vec4(t.g > t.r ? uAccent : uInk, t.a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** One style's slabs: body, face, and the hulls the style asks for. */
function Shelf({
  look,
  slabs,
  role,
  transition,
  reduced,
}: {
  look: Look;
  slabs: readonly Slab[];
  role: "in" | "out";
  transition: RefObject<Transition | null>;
  reduced: boolean;
}) {
  const recipe: Recipe = recipeFor(look.snap.skin);
  const { snap, atlas } = look;
  const count = slabs.length;
  const body = useRef<THREE.InstancedMesh>(null);
  const face = useRef<THREE.InstancedMesh>(null);
  const drop = useRef<THREE.InstancedMesh>(null);
  const rim = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);

  const parts = useMemo(() => {
    const geometry = bodyGeometry(recipe);
    const material = recipe.body(snap);
    const faceGeometry = new THREE.PlaneGeometry(SLAB_W * 0.94, SLAB_H * 0.94);
    faceGeometry.translate(0, 0, recipe.depth / 2 + 0.004);
    const cells = new Float32Array(count * 2);
    slabs.forEach((_, i) => {
      cells[i * 2] = i % atlas.cols;
      cells[i * 2 + 1] = Math.floor(i / atlas.cols);
    });
    faceGeometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
    const texture = new THREE.CanvasTexture(atlas.canvas);
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 8;
    if (recipe.pixel) {
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestMipmapLinearFilter;
    }
    const ground = bodyGround(snap.skin, snap);
    const ink = inkOn(ground, snap);
    const faceMaterial = new THREE.ShaderMaterial({
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        map: { value: texture },
        uCells: { value: new THREE.Vector2(atlas.cols, atlas.rows) },
        uInk: { value: color(ink) },
        uAccent: { value: color(recipe.tinted ? ink : snap.primary) },
      },
      vertexShader: faceVertex,
      fragmentShader: faceFragment,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const hullInk = color(snap.foreground);
    const dropMaterial = new THREE.MeshBasicMaterial({ color: hullInk });
    const rimMaterial = new THREE.MeshBasicMaterial({
      color: snap.skin === "bitmap" ? hullInk : color(mix(snap.border, snap.foreground, 0.25)),
      side: THREE.BackSide,
    });
    return { geometry, material, faceGeometry, faceMaterial, texture, dropMaterial, rimMaterial };
  }, [recipe, snap, atlas, slabs, count]);

  useEffect(
    () => () => {
      for (const p of Object.values(parts)) p.dispose();
    },
    [parts],
  );

  useLayoutEffect(() => {
    if (!recipe.tinted || !body.current) return;
    for (let i = 0; i < count; i++) body.current.setColorAt(i, clayTint(snap, i));
    if (body.current.instanceColor) body.current.instanceColor.needsUpdate = true;
  }, [recipe, snap, count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const local = useMemo(
    () => ({
      drop: new THREE.Matrix4().makeTranslation(0.07, -0.07, -0.03),
      rim: new THREE.Matrix4().makeScale(1 + 0.05 / SLAB_W, 1 + 0.05 / SLAB_H, 1.02),
      tmp: new THREE.Matrix4(),
    }),
    [],
  );

  const place = (time: number) => {
    const tr = transition.current;
    const t = tr ? (performance.now() / 1000 - tr.start) / DURATION : 1;
    for (let i = 0; i < count; i++) {
      const s = slabs[i]!;
      const d = tr?.delays[i] ?? 0;
      const k = ease(clamp01((t - d * 0.5) / 0.5));
      let visible = role === "in" ? k >= 0.5 : k < 0.5;
      if (!tr) visible = role === "in";
      const flip = role === "in" ? (k - 1) * Math.PI : k * Math.PI;
      const bob = reduced ? 0 : Math.sin(time * 0.55 + i * 1.3) * 0.035;
      const lift = tr ? Math.sin(k * Math.PI) * 0.35 : 0;
      dummy.position.set(s.x, s.y + bob + lift, s.z);
      dummy.rotation.set(0, s.ry + (tr ? flip : 0), s.rz);
      dummy.scale.setScalar(visible ? s.scale : 0);
      dummy.updateMatrix();
      body.current?.setMatrixAt(i, dummy.matrix);
      face.current?.setMatrixAt(i, dummy.matrix);
      drop.current?.setMatrixAt(i, local.tmp.multiplyMatrices(dummy.matrix, local.drop));
      rim.current?.setMatrixAt(i, local.tmp.multiplyMatrices(dummy.matrix, local.rim));
    }
    for (const m of [body, face, drop, rim]) if (m.current) m.current.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    place(0);
    invalidate();
  });
  useFrame((state) => place(state.clock.elapsedTime));

  return (
    <group>
      {recipe.drop && (
        <instancedMesh ref={drop} args={[parts.geometry, parts.dropMaterial, count]} frustumCulled={false} />
      )}
      {recipe.outline && (
        <instancedMesh ref={rim} args={[parts.geometry, parts.rimMaterial, count]} frustumCulled={false} />
      )}
      <instancedMesh ref={body} args={[parts.geometry, parts.material, count]} frustumCulled={false} />
      <instancedMesh
        ref={face}
        args={[parts.faceGeometry, parts.faceMaterial, count]}
        frustumCulled={false}
        renderOrder={1}
      />
    </group>
  );
}

function Dust({ vault, snap }: { vault: Vault; snap: ThemeSnapshot }) {
  const geometry = useMemo(() => {
    const n = 320;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = (k: number) => {
        const s = Math.sin((i * 3 + k) * 91.7 + 17.3) * 43758.5453;
        return s - Math.floor(s);
      };
      pos[i * 3] = (r(0) - 0.5) * 9;
      pos[i * 3 + 1] = (r(1) - 0.5) * 6;
      pos[i * 3 + 2] = vault.camEnd - 4 + r(2) * (vault.camStart - vault.camEnd + 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [vault]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial
        color={color(mix(snap.foreground, snap.primary, 0.35))}
        size={0.022}
        transparent
        opacity={0.4}
        depthWrite={false}
      />
    </points>
  );
}

function Rig({ vault, progress, pointer, reduced, compact }: Omit<SceneProps, "snap" | "active">) {
  const z = useRef(cameraZ(vault, reduced ? STILL_P : 0));
  const look = useMemo(() => new THREE.Vector3(), []);
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  useEffect(() => {
    camera.fov = compact ? 64 : 52;
    camera.updateProjectionMatrix();
  }, [camera, compact]);
  useFrame((_, delta) => {
    const scroll = reduced ? 0 : (progress.current ?? 0);
    const target = cameraZ(vault, reduced ? STILL_P : scroll);
    z.current += (target - z.current) * (reduced ? 1 : 1 - Math.exp(-delta * 4));
    const p = pointer.current ?? { x: 0, y: 0 };
    // At the door the camera stands left of the aisle, so the vault opens beside the headline.
    const k = clamp01(scroll / 0.12);
    const intro = compact ? 0 : -3.1 * (1 - k * k * (3 - 2 * k));
    const sway = reduced ? 0 : Math.sin(z.current * 0.16) * 0.35;
    const px = reduced ? 0 : p.x * 0.45;
    const py = reduced ? 0 : p.y * 0.25;
    const follow = reduced ? 1 : Math.min(1, delta * 3);
    camera.position.x += (intro + sway + px - camera.position.x) * follow;
    camera.position.y += (0.05 + py - camera.position.y) * follow;
    camera.position.z = z.current;
    look.set(intro + (camera.position.x - intro) * 0.35 - sway * 0.6, 0.35 + py * 0.3, z.current - 8);
    camera.lookAt(look);
  });
  return null;
}

function Environment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function VaultContents({ vault, snap, progress, pointer, reduced, compact }: Omit<SceneProps, "active">) {
  const [looks, setLooks] = useState<readonly Look[]>([]);
  const transition = useRef<Transition | null>(null);
  const nextId = useRef(0);
  const camera = useThree((s) => s.camera);
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  const atlasFont = useRef<{ key: string; atlas: Atlas } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fontKey = `${snap.fontDisplay}|${snap.fontBody}`;
    const cached = atlasFont.current?.key === fontKey ? atlasFont.current.atlas : null;
    void (cached ? Promise.resolve(cached) : drawAtlas(vault.slabs, snap.fontDisplay, snap.fontBody)).then((atlas) => {
      if (cancelled) return;
      atlasFont.current = { key: fontKey, atlas };
      const look: Look = { id: nextId.current++, snap, atlas };
      setLooks((prev) => {
        const current = prev.at(-1);
        if (!current || reduced) {
          transition.current = null;
          return [look];
        }
        const camZ = camera.position.z;
        const delays = new Float32Array(vault.slabs.length);
        vault.slabs.forEach((s, i) => {
          delays[i] = clamp01((camZ - s.z - 1) / 22);
        });
        transition.current = { start: performance.now() / 1000, delays };
        return [current, look];
      });
    });
    return () => {
      cancelled = true;
    };
  }, [snap, vault, reduced, camera]);

  // Drop the old look once the wave has passed.
  useEffect(() => {
    if (looks.length < 2) return;
    const id = window.setTimeout(
      () => {
        transition.current = null;
        setLooks((prev) => prev.slice(-1));
      },
      DURATION * 1000 + 60,
    );
    return () => window.clearTimeout(id);
  }, [looks]);

  const current = looks.at(-1);
  const recipe = current ? recipeFor(current.snap.skin) : null;
  useEffect(() => {
    if (!recipe) return;
    const dpr = recipe.pixel ? (compact ? 0.5 : 0.42) : Math.min(window.devicePixelRatio, 1.75);
    setDpr(dpr);
    gl.domElement.style.imageRendering = recipe.pixel ? "pixelated" : "auto";
  }, [recipe, compact, setDpr, gl]);

  const bg = color(snap.background);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.fog = new THREE.Fog(color(snap.background), 6, compact ? 20 : 26);
  }, [scene, snap.background, compact]);
  return (
    <>
      <hemisphereLight color={0xffffff} groundColor={bg} intensity={recipe?.light.hemi ?? 1.5} />
      <directionalLight position={[-4, 6, 5]} intensity={recipe?.light.key ?? 1} />
      <Environment />
      <Rig vault={vault} progress={progress} pointer={pointer} reduced={reduced} compact={compact} />
      <Dust vault={vault} snap={snap} />
      {looks.map((look, i) => (
        <Shelf
          key={look.id}
          look={look}
          slabs={vault.slabs}
          role={i === looks.length - 1 ? "in" : "out"}
          transition={transition}
          reduced={reduced}
        />
      ))}
    </>
  );
}

export default function VaultScene(props: SceneProps) {
  const { active, reduced } = props;
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={!active ? "never" : reduced ? "demand" : "always"}
      camera={{ position: [0, 0, props.vault.camStart], fov: 52, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <VaultContents {...props} />
    </Canvas>
  );
}
