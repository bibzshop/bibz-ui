// Copied from Myne (packages/ui/src/lib/persona/color.ts), Leo's own code. Myne derives the colours
// from an app hue; here they are the persona's palette (`--persona-*`, resolved to RGB by
// `resolvePersonaPalette`), so a persona follows the theme. The role table is Myne's.
import type { PersonaPaletteName, PersonaRgb } from "../palette";
import { ROLE_COUNT, Role } from "./pixel-raster";

type Rgb = PersonaRgb;

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
const K: Rgb = [0, 0, 0];
const W: Rgb = [255, 255, 255];

const linear = (v: number) => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const luminance = (c: Rgb) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);

/**
 * The body colour, lifted to Myne's lightest-dark (oklch 0.58 ≈ 12 % luminance) when the theme's is
 * darker (a black `--primary`, a dark tone), so the ink eyes and outline still read on it.
 */
function legible(main: Rgb): Rgb {
  let c = main;
  for (let i = 0; i < 12 && luminance(c) < 0.12; i += 1) c = mix(c, W, 0.08);
  return c;
}

/** Role → RGB table for one persona. */
export function buildPalette(c: Readonly<Record<PersonaPaletteName, Rgb>>): ReadonlyArray<Rgb> {
  const pal: Rgb[] = new Array<Rgb>(ROLE_COUNT).fill(K);
  pal[Role.Ink] = c.ink;
  const main = legible(c.main);
  const lifted = main !== c.main;
  pal[Role.BodyDark] = lifted ? mix(main, K, 0.42) : c["main-dark"];
  pal[Role.Body] = main;
  pal[Role.BodyLight] = lifted ? mix(main, W, 0.5) : c["main-light"];
  pal[Role.SecDark] = c["second-dark"];
  pal[Role.Sec] = c.second;
  pal[Role.SecLight] = c["second-light"];
  pal[Role.Eye] = c.glow;
  pal[Role.EyeDark] = mix(c.glow, K, 0.7);
  pal[Role.White] = c.white;
  pal[Role.MetalDark] = c["metal-dark"];
  pal[Role.MetalLight] = c.metal;
  pal[Role.Gold] = c.gold;
  pal[Role.GoldDark] = mix(c.gold, K, 0.4);
  pal[Role.Leaf] = [110, 196, 104];
  pal[Role.LeafDark] = [52, 122, 62];
  pal[Role.Pink] = c.pink;
  pal[Role.Flame] = [255, 128, 40];
  pal[Role.FlameLight] = [255, 226, 110];
  pal[Role.Fx] = mix(c.glow, main, 0.35);
  pal[Role.Shadow] = K;
  pal[Role.Blue] = [120, 190, 255];
  pal[Role.Red] = [235, 72, 77];
  pal[Role.Void] = mix(c["main-deep"], [8, 6, 22], 0.55);
  return pal;
}
