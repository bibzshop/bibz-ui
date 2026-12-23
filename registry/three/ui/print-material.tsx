/**
 * Print material — the look of a printed filament on a `MeshPhysicalMaterial`:
 * colour, finish and layer lines (ridges every `layerHeight` mm along Z, the
 * print axis, faded out where they get smaller than a pixel).
 *
 * Props (`PrintMaterialProps`): `color`, `finish` (`matte` | `glossy` | `silk` |
 * `translucent` | `carbon` | `metallic`), `layerHeight` (mm, 0 = none),
 * `layerStrength` (0–1), `opacity`, `vertexColors`, `vertexAlpha`, `doubleSided`.
 * Use it anywhere three.js runs: `createPrintMaterial(props)` and
 * `applyPrintMaterial(material, props)` imperatively, `usePrintMaterial(props)`
 * in React (disposed on unmount), or `<PrintMaterial {...props} />` inside a
 * react-three-fiber mesh.
 */
"use client";

import { useThree } from "@react-three/fiber";
import * as React from "react";
import { Color, type ColorRepresentation, DoubleSide, FrontSide, MeshPhysicalMaterial } from "three";
import { toRgba } from "@/registry/three/lib/three-core";

export type PrintFinish = "matte" | "glossy" | "silk" | "translucent" | "carbon" | "metallic";

export interface PrintMaterialProps {
  /** Filament colour: any CSS colour three.js parses (hex, `rgb()`, `hsl()`, a name). */
  color?: ColorRepresentation;
  /** Default `matte`. */
  finish?: PrintFinish;
  /** Height of a printed layer in mm; `0` draws no layer lines. Default `0.2`. */
  layerHeight?: number;
  /** How deep the layer lines read, 0–1. Default `0.5`. */
  layerStrength?: number;
  /** Below 1 the material is blended. Default `1`. */
  opacity?: number;
  /** Take the colour from the geometry's `color` attribute instead of `color` (a heat map, flagged zones); the finish and the layer lines stay. */
  vertexColors?: boolean;
  /** The `color` attribute is r, g, b, a: the part blends by that alpha. Needs `vertexColors`. */
  vertexAlpha?: boolean;
  /** Render back faces too (open shells, cut views). Default `false`. */
  doubleSided?: boolean;
}

export const PRINT_FINISHES: readonly { value: PrintFinish; label: string }[] = [
  { value: "matte", label: "Matte" },
  { value: "glossy", label: "Glossy" },
  { value: "silk", label: "Silk" },
  { value: "translucent", label: "Translucent" },
  { value: "carbon", label: "Carbon fibre" },
  { value: "metallic", label: "Metallic" },
];

type Finish = Partial<
  Pick<
    MeshPhysicalMaterial,
    | "roughness"
    | "metalness"
    | "clearcoat"
    | "clearcoatRoughness"
    | "sheen"
    | "sheenRoughness"
    | "anisotropy"
    | "transmission"
    | "thickness"
    | "ior"
    | "attenuationDistance"
    | "specularIntensity"
  >
> & { carbon?: boolean; sheenTint?: number };

const FINISHES: Record<PrintFinish, Finish> = {
  matte: { roughness: 0.82, metalness: 0, specularIntensity: 0.4 },
  glossy: { roughness: 0.32, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.12 },
  silk: {
    roughness: 0.3,
    metalness: 0.45,
    anisotropy: 0.75,
    sheen: 0.6,
    sheenRoughness: 0.35,
    sheenTint: 0.5,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  },
  translucent: {
    roughness: 0.22,
    metalness: 0,
    transmission: 0.9,
    thickness: 6,
    ior: 1.5,
    attenuationDistance: 24,
    clearcoat: 0.3,
    clearcoatRoughness: 0.1,
  },
  carbon: {
    roughness: 0.62,
    metalness: 0.15,
    carbon: true,
    sheen: 0.35,
    sheenRoughness: 0.5,
    sheenTint: 0.35,
    specularIntensity: 0.7,
  },
  metallic: { roughness: 0.38, metalness: 0.8, clearcoat: 0.2, clearcoatRoughness: 0.3 },
};

const NEUTRAL: Required<Omit<Finish, "carbon" | "sheenTint">> = {
  roughness: 0.8,
  metalness: 0,
  clearcoat: 0,
  clearcoatRoughness: 0,
  sheen: 0,
  sheenRoughness: 1,
  anisotropy: 0,
  transmission: 0,
  thickness: 0,
  ior: 1.5,
  attenuationDistance: Number.POSITIVE_INFINITY,
  specularIntensity: 1,
};

const WHITE = new Color(1, 1, 1);

/** three.js reads hex, `rgb(a, b, c)` and names; anything else CSS knows (`hsl(0 60% 50%)`, `oklch()`) goes through the browser. */
function readColor(color: ColorRepresentation): ColorRepresentation {
  if (typeof color !== "string" || color.startsWith("#") || typeof document === "undefined") return color;
  const rgba = toRgba(color);
  return rgba ? `rgb(${rgba[0]},${rgba[1]},${rgba[2]})` : color;
}

interface PrintUniforms {
  uLayerHeight: { value: number };
  uLayerStrength: { value: number };
  uHighlight: { value: Color };
  uHighlightStrength: { value: number };
}

const VERTEX_PARS = /* glsl */ `
varying vec3 vPrintPos;
`;
const VERTEX_MAIN = /* glsl */ `
#include <project_vertex>
vPrintPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;
const FRAGMENT_PARS = /* glsl */ `
varying vec3 vPrintPos;
uniform float uLayerHeight;
uniform float uLayerStrength;
uniform vec3 uHighlight;
uniform float uHighlightStrength;
`;
// After the normal is known (view space): layer ridges tilt it along the print
// axis, carbon adds a fine grain, and silk's anisotropy runs along the layers.
const FRAGMENT_MAIN = /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 printUp = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  float layerZ = vPrintPos.z / max(uLayerHeight, 1e-4);
  float layerFade = (1.0 - smoothstep(0.2, 0.55, fwidth(layerZ))) * step(1e-4, uLayerHeight);
  float t = fract(layerZ) * 2.0 - 1.0;
  vec3 upOnSurface = printUp - normal * dot(normal, printUp);
  normal = normalize(normal + upOnSurface * (t * abs(t) * 1.15 * uLayerStrength * layerFade));
#ifdef PRINT_CARBON
  vec3 grainCell = floor(vPrintPos / 0.09);
  vec3 grain = fract(sin(vec3(
    dot(grainCell, vec3(127.1, 311.7, 74.7)),
    dot(grainCell, vec3(269.5, 183.3, 246.1)),
    dot(grainCell, vec3(113.5, 271.9, 124.6)))) * 43758.5453) - 0.5;
  float grainFade = 1.0 - smoothstep(0.4, 1.0, length(fwidth(vPrintPos / 0.09)));
  normal = normalize(normal + (viewMatrix * vec4(grain, 0.0)).xyz * 0.5 * grainFade);
#endif
#ifdef USE_ANISOTROPY
  vec3 alongLayer = cross(printUp, normal);
  alongLayer = dot(alongLayer, alongLayer) < 1e-6 ? normalize(cross(vec3(0.0, 1.0, 0.0), normal)) : normalize(alongLayer);
  tbn = mat3(alongLayer, cross(normal, alongLayer), normal);
#endif
}
`;

// Mixed in, not added: a dark accent on a light part shows as well as the reverse.
const FRAGMENT_HIGHLIGHT = /* glsl */ `
{
  float rim = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  outgoingLight = mix(outgoingLight, uHighlight, clamp(uHighlightStrength * (0.08 + 0.7 * rim * rim), 0.0, 1.0));
}
#include <opaque_fragment>
`;

/** Lights a print material up in `color` (the selection, a flagged part); `null` turns it off. */
export function setPrintHighlight(
  material: MeshPhysicalMaterial,
  color: ColorRepresentation | null,
  strength = 1,
): void {
  const uniforms = (material.userData.print as PrintUniforms | undefined) ?? install(material);
  if (color === null) uniforms.uHighlightStrength.value = 0;
  else {
    uniforms.uHighlight.value.set(color);
    uniforms.uHighlightStrength.value = strength;
  }
}

function install(material: MeshPhysicalMaterial): PrintUniforms {
  const uniforms: PrintUniforms = {
    uLayerHeight: { value: 0.2 },
    uLayerStrength: { value: 0.5 },
    uHighlight: { value: new Color() },
    uHighlightStrength: { value: 0 },
  };
  material.userData.print = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_PARS}`)
      .replace("#include <project_vertex>", VERTEX_MAIN);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_PARS}`)
      .replace("#include <normal_fragment_maps>", FRAGMENT_MAIN)
      .replace("#include <opaque_fragment>", FRAGMENT_HIGHLIGHT);
  };
  material.customProgramCacheKey = () => "bibz-print-material";
  return uniforms;
}

/** Sets a print material's look from props; recompiles only when the finish changes its shader. */
export function applyPrintMaterial(material: MeshPhysicalMaterial, props: PrintMaterialProps = {}): void {
  const { color = "#b8b8bc", finish = "matte", layerHeight = 0.2, layerStrength = 0.5, opacity = 1 } = props;
  const look = FINISHES[finish] ?? FINISHES.matte;
  const uniforms = (material.userData.print as PrintUniforms | undefined) ?? install(material);
  const before = shaderKey(material);

  Object.assign(material, NEUTRAL);
  const { carbon, sheenTint, ...params } = look;
  Object.assign(material, params);
  const base = readColor(color);
  material.color.set(props.vertexColors ? WHITE : base);
  if (finish === "carbon") material.color.multiplyScalar(0.85);
  material.sheenColor.set(base).lerp(WHITE, sheenTint ?? 0);
  material.attenuationColor.set(base);
  material.vertexColors = !!props.vertexColors;
  material.opacity = opacity;
  const blended = opacity < 1 || (!!props.vertexColors && !!props.vertexAlpha);
  material.transparent = blended;
  material.depthWrite = !blended;
  material.side = props.doubleSided ? DoubleSide : FrontSide;
  material.defines = carbon ? { STANDARD: "", PHYSICAL: "", PRINT_CARBON: "" } : { STANDARD: "", PHYSICAL: "" };
  uniforms.uLayerHeight.value = Math.max(0, layerHeight);
  uniforms.uLayerStrength.value = Math.min(1, Math.max(0, layerStrength));

  if (shaderKey(material) !== before) material.needsUpdate = true;
}

function shaderKey(m: MeshPhysicalMaterial): string {
  return [
    m.transmission > 0,
    m.anisotropy > 0,
    m.sheen > 0,
    m.clearcoat > 0,
    m.vertexColors,
    m.transparent,
    m.side,
    Object.keys(m.defines ?? {}).join(),
  ].join("|");
}

/** A new print material. Dispose it when done (`material.dispose()`). */
export function createPrintMaterial(props: PrintMaterialProps = {}): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial();
  material.name = "print-material";
  applyPrintMaterial(material, props);
  return material;
}

/** A stable string for a set of props: a cache key for renders of the same look. */
export function printMaterialKey(props: PrintMaterialProps = {}): string {
  const { color = "#b8b8bc", finish = "matte", layerHeight = 0.2, layerStrength = 0.5, opacity = 1 } = props;
  return [
    String(color),
    finish,
    layerHeight,
    layerStrength,
    opacity,
    !!props.vertexColors,
    !!props.vertexAlpha,
    !!props.doubleSided,
  ].join("|");
}

/** One print material for a component's life, updated when the props change, disposed on unmount. */
export function usePrintMaterial(props: PrintMaterialProps = {}): MeshPhysicalMaterial {
  const [material] = React.useState(() => createPrintMaterial(props));
  const key = printMaterialKey(props);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the props.
  React.useLayoutEffect(() => applyPrintMaterial(material, props), [material, key]);
  React.useEffect(() => () => material.dispose(), [material]);
  return material;
}

export interface PrintMaterialElementProps extends PrintMaterialProps {
  /** Where it attaches on the parent object. Default `material`. */
  attach?: string;
}

/** `<mesh><PrintMaterial color="#e8762c" finish="silk" /></mesh>` inside a react-three-fiber scene. */
export function PrintMaterial({ attach = "material", ...props }: PrintMaterialElementProps) {
  const material = usePrintMaterial(props);
  const invalidate = useThree((s) => s.invalidate);
  const key = printMaterialKey(props);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new look needs a new frame.
  React.useEffect(() => invalidate(), [key, invalidate]);
  return <primitive object={material} attach={attach} dispose={null} />;
}
