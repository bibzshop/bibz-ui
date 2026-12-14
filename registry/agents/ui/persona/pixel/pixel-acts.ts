// Three activities Myne's persona does not have, drawn in its idiom for the persona's moods: typing
// on a laptop (its lid seen from behind, code flying off), eating a cookie (crumbs falling) and
// cheering (confetti). The laptop follows Myne's crew prop (packages/ui/src/lib/persona/props.ts).
import type { Frame, PixelState } from "./pixel-frame";
import { METAL, Role } from "./pixel-raster";

/** The held item stays in hand unless the hands are busy with keys or food. */
export const holdsItem = (state: PixelState) => state !== "type" && state !== "eat";

const COOKIE = [".gGGg.", "gGiGGg", "GGGgiG", "GiGGGg", "gGGiGg", ".gGGg."];

/** Under the hands. */
export function drawActBack(f: Frame): void {
  const { r, cx, bottom, t, state } = f;
  if (state !== "type") return;
  // The lid, seen from behind, with the logo glowing; the base peeks out below.
  const y0 = bottom - 6;
  for (let y = y0; y <= y0 + 7; y += 1)
    for (let x = cx - 8; x <= cx + 8; x += 1) {
      const rim = y === y0 || x === cx - 8 || x === cx + 8;
      r.put(x, y, rim ? Role.MetalDark : r.dith(x, y, 0.62 - (x - cx) * 0.035, METAL));
    }
  r.rect(cx - 10, y0 + 8, 21, 1, Role.MetalDark);
  const on = Math.floor(t * 2) % 4 !== 0;
  r.sprite(cx, y0 + 4, [".#.", "###", ".#."], { "#": on ? Role.Eye : Role.EyeDark });
}

/** Over the hands. */
export function drawActFront(f: Frame): void {
  const { r, handR, state, t } = f;
  if (state !== "eat") return;
  const x = handR[0] + 1;
  const y = handR[1] - 3;
  r.sprite(x, y, COOKIE, { g: Role.Gold, G: Role.GoldDark, i: Role.Ink }, { corner: true });
  // Bites taken out of its left edge, one after the other.
  const bites = Math.floor(t * 1.2) % 3;
  for (let k = 0; k < bites; k += 1) {
    r.put(x, y + 1 + k * 2, Role.None);
    r.put(x + 1, y + 2 + k * 2, Role.None);
  }
}

const CONFETTI = [Role.Sec, Role.Gold, Role.Pink, Role.Eye, Role.SecLight] as const;

/** After the outline: code bits, crumbs, confetti. */
export function drawActFx(f: Frame): void {
  const { r, cx, t, state, side, top } = f;
  if (state === "type") {
    // Bits of code flying off the keys, past the shoulders.
    for (let k = 0; k < 4; k += 1) {
      const q = (t * 0.9 + k / 4) % 1;
      const s = k % 2 ? 1 : -1;
      const x = cx + s * (side + 2 + Math.round(q * 6)) + Math.round(Math.sin(q * 6 + k));
      const y = f.bottom - 4 - Math.round(q * 18);
      if (r.th(x, y) < 1.3 - q) r.putEmpty(x, y, k < 2 ? Role.Eye : Role.Fx);
    }
    return;
  }
  if (state === "eat") {
    for (let k = 0; k < 3; k += 1) {
      const q = (t * 1.3 + k / 3) % 1;
      const x = f.handR[0] + k * 2 + Math.round(q * (k - 1) * 3);
      r.put(x, f.handR[1] + 4 + Math.round(q * q * 12), k === 1 ? Role.GoldDark : Role.Gold);
    }
    return;
  }
  if (state === "cheer") {
    for (let k = 0; k < 9; k += 1) {
      const q = (t * 0.55 + k / 9) % 1;
      const x = cx - side - 6 + ((k * 7) % (2 * side + 12)) + Math.round(Math.sin(t * 4 + k) * 2);
      const y = top - 10 + Math.round(q * 34);
      const role = CONFETTI[k % CONFETTI.length] ?? Role.Gold;
      r.putEmpty(x, y, role);
      if (k % 3 === 0) r.putEmpty(x + 1, y, role);
    }
  }
}
