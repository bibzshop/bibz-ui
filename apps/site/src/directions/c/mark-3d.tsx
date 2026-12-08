/**
 * The extruded "bz" monogram, lit, turning slowly and leaning towards the
 * pointer. Loaded on demand by `Mark`; its colour is the theme's primary,
 * read from the CSS so it follows the palette.
 */
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const DEPTH = 0.55;

function ring(cx: number, cy: number, outer: number, inner: number) {
  const s = new THREE.Shape();
  s.absarc(cx, cy, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(cx, cy, inner, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

function poly(points: readonly [number, number][]) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => {
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  });
  s.closePath();
  return s;
}

/** "b": a stem and a bowl; "z": one closed outline. Units are roughly em/2. */
function useGlyphs() {
  return useMemo(() => {
    const shapes = [
      poly([
        [-1.9, -1],
        [-1.45, -1],
        [-1.45, 1.6],
        [-1.9, 1.6],
      ]),
      ring(-0.9, -0.1, 0.9, 0.48),
      poly([
        [0.35, 0.8],
        [1.95, 0.8],
        [1.95, 0.4],
        [0.95, -0.6],
        [1.95, -0.6],
        [1.95, -1],
        [0.35, -1],
        [0.35, -0.6],
        [1.35, 0.4],
        [0.35, 0.4],
      ]),
    ];
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 48,
    });
    geo.translate(0, -0.3, -DEPTH / 2);
    return geo;
  }, []);
}

function Monogram({ color }: { color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useGlyphs();
  useFrame((state, delta) => {
    const m = ref.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    const targetY = Math.sin(t * 0.35) * 0.55 + state.pointer.x * 0.35;
    const targetX = -0.18 + state.pointer.y * -0.25;
    m.rotation.y += (targetY - m.rotation.y) * Math.min(1, delta * 3);
    m.rotation.x += (targetX - m.rotation.x) * Math.min(1, delta * 3);
  });
  return (
    <mesh ref={ref} geometry={geo}>
      <meshStandardMaterial color={color} metalness={0.35} roughness={0.32} />
    </mesh>
  );
}

export default function Mark3D({ color, active }: { color: string; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 8.5], fov: 35 }}
      gl={{ alpha: true, antialias: true }}
      aria-hidden
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <directionalLight position={[-4, -2, 2]} intensity={0.6} />
      <Monogram color={color} />
    </Canvas>
  );
}
