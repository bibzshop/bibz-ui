/**
 * One material recipe per Bibz style: what a slab is made of when that style
 * is worn. Colours always come from the theme snapshot, so a palette or a
 * light/dark switch changes the paint without changing the material.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { RGB, ThemeSnapshot } from "./theme-snapshot";
import { SLAB_H, SLAB_W } from "./vault-layout";

export interface Recipe {
  /** Body geometry: sharp corners, a soft bevel, or a pillowy round. */
  readonly shape: "sharp" | "soft" | "round";
  readonly depth: number;
  /** Extra hulls drawn behind the body: a 1-bit hard drop, an outline rim. */
  readonly drop: boolean;
  readonly outline: boolean;
  /** Render the whole scene at a fraction of the pixels, nearest-neighbour. */
  readonly pixel: boolean;
  /** Each slab gets its own tint (clay). */
  readonly tinted: boolean;
  readonly light: { readonly hemi: number; readonly key: number };
  readonly body: (s: ThemeSnapshot) => THREE.Material;
}

export const color = (c: RGB) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const luminance = (c: RGB) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: RGB, b: RGB) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** Of the theme's two inks, the one that reads best on a given ground. */
export const inkOn = (ground: RGB, s: ThemeSnapshot) =>
  contrast(s.foreground, ground) >= contrast(s.background, ground) ? s.foreground : s.background;

const RECIPES: Record<string, Recipe> = {
  flat: {
    shape: "sharp",
    depth: 0.05,
    drop: false,
    outline: false,
    pixel: false,
    tinted: false,
    light: { hemi: 2.4, key: 0.5 },
    body: (s) => new THREE.MeshLambertMaterial({ color: color(s.card) }),
  },
  glass: {
    shape: "soft",
    depth: 0.16,
    drop: false,
    outline: false,
    pixel: false,
    tinted: false,
    light: { hemi: 0.9, key: 1.6 },
    body: (s) =>
      new THREE.MeshPhysicalMaterial({
        color: color(mix([255, 255, 255], s.primary, 0.06)),
        transmission: 1,
        thickness: 0.55,
        roughness: 0.16,
        ior: 1.45,
        attenuationColor: color(s.primary),
        attenuationDistance: 5,
        envMapIntensity: 1.4,
        specularIntensity: 1,
      }),
  },
  neumorph: {
    shape: "round",
    depth: 0.22,
    drop: false,
    outline: false,
    pixel: false,
    tinted: false,
    light: { hemi: 1.4, key: 1.5 },
    body: (s) => new THREE.MeshStandardMaterial({ color: color(s.background), roughness: 1, envMapIntensity: 0.35 }),
  },
  clay: {
    shape: "round",
    depth: 0.34,
    drop: false,
    outline: false,
    pixel: false,
    tinted: true,
    light: { hemi: 1.3, key: 1.7 },
    body: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, envMapIntensity: 0.45 }),
  },
  bitmap: {
    shape: "sharp",
    depth: 0.04,
    drop: true,
    outline: true,
    pixel: true,
    tinted: false,
    light: { hemi: 1, key: 0 },
    body: (s) => new THREE.MeshBasicMaterial({ color: color(s.background) }),
  },
  nothing: {
    shape: "round",
    depth: 0.1,
    drop: false,
    outline: true,
    pixel: false,
    tinted: false,
    light: { hemi: 0.5, key: 1.2 },
    body: (s) =>
      new THREE.MeshStandardMaterial({
        color: color(mix(s.background, s.card, 0.6)),
        roughness: 0.35,
        metalness: 0.15,
        envMapIntensity: 0.6,
      }),
  },
};

/** Styles added later fall back on the closest family of look. */
const ALIASES: Record<string, string> = {
  myne: "bitmap",
  brutalist: "bitmap",
  notion: "flat",
  modern: "glass",
};

export const recipeFor = (skin: string): Recipe =>
  RECIPES[skin] ?? RECIPES[ALIASES[skin] ?? ""] ?? (RECIPES.flat as Recipe);

/** The base colour of a body, used to pick the face ink. */
export function bodyGround(skin: string, s: ThemeSnapshot): RGB {
  const r = recipeFor(skin);
  if (r.tinted) return mix(s.primary, [255, 255, 255], 0.55);
  if (skin === "glass") return mix(s.card, [255, 255, 255], 0.5);
  if (skin === "nothing") return mix(s.background, s.card, 0.6);
  if (skin === "neumorph" || skin === "bitmap") return s.background;
  return s.card;
}

export function bodyGeometry(r: Recipe): THREE.BufferGeometry {
  if (r.shape === "sharp") return new THREE.BoxGeometry(SLAB_W, SLAB_H, r.depth);
  const radius = r.shape === "soft" ? 0.05 : Math.min(r.depth / 2 - 0.005, 0.14);
  return new RoundedBoxGeometry(SLAB_W, SLAB_H, r.depth, r.shape === "soft" ? 3 : 5, radius);
}

/** Pastel tints around the primary hue, one per slab. */
export function clayTint(s: ThemeSnapshot, i: number): THREE.Color {
  const base = color(mix(s.primary, [255, 255, 255], 0.5));
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  const shift = (((i * 0.6180339) % 1) - 0.5) * 0.22;
  return new THREE.Color().setHSL((hsl.h + shift + 1) % 1, Math.min(0.55, hsl.s + 0.1), Math.min(0.82, hsl.l + 0.04));
}
