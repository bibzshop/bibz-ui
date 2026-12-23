/**
 * Material swatch — a test shape (sphere, cube or thin wall) in a print
 * material, as a small image. Made for lists of dozens: every swatch on the
 * page is drawn by one shared off-screen WebGL renderer, once per look and
 * size, then kept as an image (a later swatch of the same look costs nothing).
 * It renders when it scrolls into view; until then, and without WebGL, a
 * flat shaded disc of the colour stands in.
 *
 * Props: `material` (`PrintMaterialProps`), `shape` (`sphere` | `cube` | `wall`),
 * `size` (CSS px, default 40), `label` (accessible name).
 * Also: `renderMaterialSwatch(options)` → an image URL, `disposeSwatchRenderer()`,
 * `createSwatchCache()` (the policy: least recently used, never what is on screen).
 */
"use client";

import * as React from "react";
import {
  type BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  type Texture,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cn } from "@/registry/core/lib/utils";
import { createStudioEnvironment, hasWebGL2, STUDIO_ROTATION } from "@/registry/three/lib/three-core";
import {
  applyPrintMaterial,
  createPrintMaterial,
  type PrintMaterialProps,
  printMaterialKey,
} from "@/registry/three/ui/print-material";

export type SwatchShape = "sphere" | "cube" | "wall";

export interface RenderSwatchOptions {
  material?: PrintMaterialProps;
  shape?: SwatchShape;
  /** Width and height of the image in device pixels. Default 80. */
  pixels?: number;
}

interface Stage {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  mesh: Mesh;
  shapes: Record<SwatchShape, BufferGeometry>;
  env: Texture;
}

let stage: Stage | null = null;
let queue: Promise<unknown> = Promise.resolve();
export interface SwatchCache {
  /** The image for `key`, made once by `make`; a failed one is forgotten. */
  get: (key: string, make: () => Promise<string>) => Promise<string>;
  /** An image on screen is never evicted: retain it while shown, release it after. */
  retain: (key: string) => void;
  release: (key: string) => void;
  clear: () => void;
  readonly size: number;
}

/**
 * A least-recently-used cache of swatch images (object URLs). Beyond `max`,
 * the oldest images no swatch shows are revoked; shown ones stay, even past `max`.
 */
export function createSwatchCache(max = 400, revoke: (url: string) => void = URL.revokeObjectURL): SwatchCache {
  const entries = new Map<string, { image: Promise<string>; refs: number }>();
  const drop = (key: string) => {
    const entry = entries.get(key);
    entries.delete(key);
    void entry?.image.then(revoke, () => undefined);
  };
  const evict = () => {
    for (const [key, entry] of entries) {
      if (entries.size <= max) return;
      if (entry.refs === 0) drop(key);
    }
  };
  return {
    get(key, make) {
      const hit = entries.get(key);
      if (hit) {
        entries.delete(key);
        entries.set(key, hit);
        return hit.image;
      }
      const image = make();
      entries.set(key, { image, refs: 0 });
      image.catch(() => entries.get(key)?.image === image && entries.delete(key));
      evict();
      return image;
    },
    retain(key) {
      const entry = entries.get(key);
      if (entry) entry.refs++;
    },
    release(key) {
      const entry = entries.get(key);
      if (!entry) return;
      entry.refs = Math.max(0, entry.refs - 1);
      if (entry.refs === 0) evict();
    },
    clear() {
      for (const key of [...entries.keys()]) drop(key);
    },
    get size() {
      return entries.size;
    },
  };
}

const cache = createSwatchCache();

function swatchKey(options: RenderSwatchOptions): string {
  return `${printMaterialKey(options.material)}|${options.shape ?? "sphere"}|${Math.round(options.pixels ?? 80)}`;
}

// Shapes a few mm across, so 0.1–0.3 mm layers read at thumbnail size.
function makeStage(): Stage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(new Color(0, 0, 0), 0);
  const scene = new Scene();
  const env = createStudioEnvironment(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.5;
  scene.environmentRotation.set(...STUDIO_ROTATION);
  const sky = new HemisphereLight("#ffffff", "#77777c", 0.4);
  sky.position.set(0, 0, 1);
  scene.add(sky);
  const key = new DirectionalLight("#ffffff", 1.5);
  key.position.set(-5, -6, 8);
  scene.add(key);
  // A rim from behind: a black or white filament keeps its outline on any page.
  const rim = new DirectionalLight("#ffffff", 1.6);
  rim.position.set(2, 10, 5);
  scene.add(rim);
  const camera = new PerspectiveCamera(24, 1, 0.1, 100);
  camera.up.set(0, 0, 1);
  camera.position.set(0, -11, 4.2);
  camera.lookAt(0, 0, 0);
  const wall = new RoundedBoxGeometry(4.2, 0.7, 3.9, 3, 0.12);
  const cube = new RoundedBoxGeometry(2.9, 2.9, 2.9, 4, 0.28);
  cube.rotateZ(Math.PI / 5);
  wall.rotateZ(-Math.PI / 7);
  const shapes = { sphere: new SphereGeometry(2, 72, 54), cube, wall };
  const mesh = new Mesh(shapes.sphere, createPrintMaterial());
  scene.add(mesh);
  return { renderer, scene, camera, mesh, shapes, env };
}

function draw(options: RenderSwatchOptions): Promise<string> {
  stage ??= makeStage();
  const { renderer, scene, camera, mesh, shapes } = stage;
  const px = Math.max(8, Math.round(options.pixels ?? 80));
  renderer.setPixelRatio(1);
  renderer.setSize(px, px, false);
  mesh.geometry = shapes[options.shape ?? "sphere"];
  const material = mesh.material as ReturnType<typeof createPrintMaterial>;
  applyPrintMaterial(material, options.material);
  // Nothing stands behind a swatch to refract: let the page show through instead.
  // Lit from inside, as light through the filament would do.
  const clear = options.material?.finish === "translucent";
  material.emissive.copy(material.color).multiplyScalar(clear ? 0.35 : 0);
  if (clear) {
    material.transmission = 0;
    material.transparent = true;
    material.opacity = Math.min(material.opacity, 0.7);
    material.needsUpdate = true;
  }
  renderer.render(scene, camera);
  return new Promise((resolve, reject) =>
    renderer.domElement.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("swatch")))),
  );
}

/** The swatch as an image URL (an object URL, owned by the cache: do not revoke it). One render per look and size. */
export function renderMaterialSwatch(options: RenderSwatchOptions = {}): Promise<string> {
  return cache.get(swatchKey(options), () => {
    const job = queue.then(() => draw(options));
    queue = job.catch(() => undefined);
    return job;
  });
}

/** Frees the shared renderer and every cached image. */
export function disposeSwatchRenderer(): void {
  cache.clear();
  if (!stage) return;
  for (const g of Object.values(stage.shapes)) g.dispose();
  (stage.mesh.material as ReturnType<typeof createPrintMaterial>).dispose();
  stage.env.dispose();
  stage.renderer.dispose();
  stage.renderer.forceContextLoss();
  stage = null;
}

/** A hairline in the style's strong line colour that follows the image's silhouette. */
export const SWATCH_OUTLINE =
  "[filter:drop-shadow(0_0_0.5px_var(--line-strong))_drop-shadow(0_0_0.5px_var(--line-strong))]";

function useInView(node: Element | null): boolean {
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    if (!node || seen) return;
    if (typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), {
      rootMargin: "200px",
    });
    io.observe(node);
    return () => io.disconnect();
  }, [node, seen]);
  return seen;
}

export interface MaterialSwatchProps extends Omit<React.ComponentProps<"span">, "children"> {
  material?: PrintMaterialProps;
  /** Default `sphere`. */
  shape?: SwatchShape;
  /** Width and height in CSS px. Default 40. */
  size?: number;
  /** The accessible name (the material's name). Without it the swatch is decorative. */
  label?: string;
}

function MaterialSwatch({
  material,
  shape = "sphere",
  size = 40,
  label,
  className,
  style,
  ...props
}: MaterialSwatchProps) {
  const [node, setNode] = React.useState<HTMLSpanElement | null>(null);
  const inView = useInView(node);
  const [src, setSrc] = React.useState<string | null>(null);
  const key = printMaterialKey(material);
  const color = material?.color === undefined ? undefined : String(material.color);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `material`.
  React.useEffect(() => {
    if (!inView || !hasWebGL2()) return;
    let live = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const options = { material, shape, pixels: size * dpr };
    const cacheKey = swatchKey(options);
    // Held from the request on, so an image cannot be evicted between its render and its display.
    renderMaterialSwatch(options).then(
      (url) => live && setSrc(url),
      () => undefined,
    );
    cache.retain(cacheKey);
    return () => {
      live = false;
      cache.release(cacheKey);
    };
  }, [inView, key, shape, size]);

  return (
    <span
      ref={setNode}
      data-slot="material-swatch"
      data-shape={shape}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      {src ? (
        <img
          data-slot="material-swatch-image"
          src={src}
          alt=""
          draggable={false}
          className={cn("size-full animate-enter", SWATCH_OUTLINE)}
        />
      ) : (
        <span
          data-slot="material-swatch-placeholder"
          className={cn(
            "block size-[78%] bg-muted ring-1 ring-line-strong",
            shape === "sphere" ? "rounded-full" : "rounded-[18%]",
          )}
          style={
            color
              ? {
                  background: `radial-gradient(circle at 34% 30%, color-mix(in oklab, ${color} 55%, white), ${color} 55%, color-mix(in oklab, ${color} 70%, black))`,
                }
              : undefined
          }
        />
      )}
    </span>
  );
}

export { MaterialSwatch };
