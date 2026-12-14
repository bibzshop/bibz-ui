// What a persona wears on its back, in Myne's idiom (bibz's addition): drawn behind the body, so
// only what sticks out of the silhouette shows (the sides of a pack, the hilt of a sword), plus the
// few pieces that come round to the front (a pack's straps).
import type { PersonaPart as PersonaPartId } from "../types";
import { type Frame, reach } from "./pixel-frame";
import { BODY, GOLD, GRID, METAL, type Ramp, Role, SEC, taper, WHITE } from "./pixel-raster";

const TENDRIL: Ramp = [Role.Ink, Role.BodyDark, Role.Body];
const DEG = Math.PI / 180;

/** A jet of flame under a nozzle, flickering. */
function exhaust(f: Frame, x: number, y: number, len: number) {
  const { r } = f;
  for (let k = 0; k < len; k += 1) {
    const w = k < len * 0.5 ? 1 : 0;
    for (let i = -w; i <= w; i += 1)
      r.put(x + i, y + k, r.grad(x + i, y + k, k / len + Math.abs(i) * 0.3, [Role.FlameLight, Role.Flame, Role.Red]));
  }
}

export const BACK: Record<PersonaPartId<"back">, (f: Frame) => void> = {
  none: () => {},
  backpack: ({ r, cx, cy, side }) => {
    const w = side + 3;
    // A bedroll strapped on top, then the pack and its side pockets.
    for (let x = cx - w + 1; x <= cx + w - 1; x += 1)
      for (let y = cy - 12; y <= cy - 9; y += 1) {
        const end = Math.abs(x - cx) === w - 1;
        if (end && (y === cy - 12 || y === cy - 9)) continue;
        r.put(x, y, (x - cx + w) % 5 === 2 ? Role.SecDark : r.dith(x, y, 0.9 - (y - cy + 12) * 0.2, WHITE));
      }
    for (let y = cy - 8; y <= cy + 9; y += 1)
      for (let x = cx - w; x <= cx + w; x += 1) {
        const ex = w - Math.abs(x - cx);
        if (ex === 0 && (y === cy - 8 || y === cy + 9)) continue;
        const pocket = y >= cy + 2 && ex < 4;
        if (pocket && (y === cy + 2 || ex === 3)) r.put(x, y, Role.SecDark);
        else r.put(x, y, r.dith(x, y, 0.6 - ((x - cx) / w) * 0.35 - (pocket ? 0.12 : 0), SEC));
      }
    for (const s of [-1, 1]) r.put(cx + s * (w - 1), cy + 4, Role.Gold);
  },
  jetpack: (f) => {
    const { r, cx, cy, side, t } = f;
    for (const s of [-1, 1]) {
      const x = cx + s * (side + 1);
      r.sphere(x, cy - 8, 3, SEC);
      r.rectShaded(x - 3, cy - 7, 7, 13, METAL);
      r.rect(x - 3, cy - 3, 7, 1, Role.SecDark);
      r.rect(x - 3, cy + 2, 7, 1, Role.MetalDark);
      r.rect(x - 2, cy + 6, 5, 1, Role.MetalDark);
      r.rect(x - 3, cy + 7, 7, 1, Role.Ink);
      const thrust = f.floats ? 6 : 3;
      exhaust(f, x, cy + 8, thrust + Math.round(Math.abs(Math.sin(t * 13 + s)) * 3));
    }
  },
  tail: ({ r, cx, cy, side, shape, t }) => {
    // Out of the lower back, up and round, wagging from the root.
    const wag = Math.sin(t * 5);
    const y0 = cy + Math.round(shape.bottom * 0.55);
    const path = (q: number): readonly [number, number] => [
      cx + side - 4 + q * 13 - Math.max(0, q - 0.7) * 14,
      y0 - q * q * 11 + wag * q * 2.5 - Math.max(0, q - 0.7) * 8,
    ];
    taper(r, path, 2.4, 1.5, BODY);
    const [tx, ty] = path(1);
    r.sphere(tx, ty, 2.2, SEC);
  },
  fins: (f) => {
    // A webbed fan behind each shoulder: three spines, the skin scalloped between them, beating slowly.
    const { r, cx, cy, t } = f;
    const beat = Math.sin(t * 2.4) * 8;
    for (const s of [-1, 1] as const) {
      const bx = cx + s * (f.halfAt(-5) - 2);
      const by = cy - 5;
      for (let a = -24; a <= 62; a += 1.5) {
        const k = (a + 24) / 86;
        const len = 7 + 5.5 * Math.sin(k * Math.PI) - 1.6 * Math.abs(Math.sin(k * Math.PI * 3));
        const ang = (a + beat) * DEG;
        for (let d = 0; d <= len; d += 0.7) {
          const x = Math.round(bx + s * Math.cos(ang) * d);
          const y = Math.round(by - Math.sin(ang) * d);
          r.put(x, y, d > len - 1.2 ? Role.SecLight : r.dith(x, y, 0.3 + k * 0.5, SEC));
        }
      }
      for (const a of [-20, 19, 58]) {
        const ang = (a + beat) * DEG;
        const len = a === 19 ? 12 : 8;
        r.line(bx, by, bx + s * Math.cos(ang) * len, by - Math.sin(ang) * len, Role.SecDark);
      }
    }
  },
  shell: ({ r, cx, cy, shape, t }) => {
    // The rim of a carapace round the lower body, cut into scutes.
    for (let y = 0; y < GRID; y += 1)
      for (let x = 0; x < GRID; x += 1) {
        const dx = x - cx;
        const dy = y - cy;
        const d = shape.sdf(dx, dy, t);
        const rise = dy + shape.h * 0.45;
        if (d <= 0 || d > Math.min(3.6, rise * 0.5)) continue;
        const a = Math.atan2(dy + shape.h * 0.2, dx);
        const seam = Math.abs(((a * 7) / Math.PI) % 1) < 0.16;
        if (seam) r.put(x, y, Role.SecDark);
        else if (d > 2.6) r.put(x, y, dx < 0 ? Role.SecLight : Role.Sec);
        else r.put(x, y, r.dith(x, y, 0.5 - (dx / shape.side) * 0.35, SEC));
      }
  },
  tank: (f) => {
    // One air cylinder over the right shoulder: banded, a valve on top, a hose to the head, a gauge light.
    const { r, cx, cy, side, t } = f;
    const x = cx + side + 1;
    r.sphere(x, cy - 10, 3, METAL);
    r.rectShaded(x - 3, cy - 9, 7, 17, METAL);
    r.rect(x - 3, cy + 7, 7, 1, Role.MetalDark);
    for (const y of [cy - 6, cy + 3]) r.rect(x - 3, y, 7, 2, Role.Sec);
    r.rect(x - 1, cy - 15, 2, 2, Role.MetalDark);
    r.rect(x - 2, cy - 16, 4, 1, Role.Red);
    for (let q = 0; q <= 1; q += 0.05) {
      const hx = x - 1 - q * (side * 0.6);
      r.put(hx, cy - 14 - Math.sin(q * Math.PI) * 3 + q * 4, Role.Ink);
    }
    r.put(x + 2, cy - 2, Math.floor(t * 2) % 2 ? Role.Eye : Role.EyeDark);
  },
  sword: (f) => {
    // Slung across the back: the hilt over the right shoulder, the tip of the scabbard at the left hip.
    const { r, cx, cy } = f;
    const ux = -0.62;
    const uy = 0.78;
    const hilt = reach(f, Math.atan2(-uy, -ux)) + 2;
    const tip = reach(f, Math.atan2(uy, ux)) + 5;
    for (let d = -hilt - 8; d <= tip; d += 0.5) {
      const x = cx + ux * d;
      const y = cy + uy * d;
      const grip = d < -hilt - 1;
      const role = grip
        ? Math.round(d) % 2
          ? Role.SecDark
          : Role.Sec
        : d > tip - 2
          ? Role.Gold
          : Math.round(d) % 6 === 0
            ? Role.Gold
            : Role.MetalDark;
      r.put(x, y, role);
      r.put(x + 1, y, grip ? role : Role.MetalLight);
    }
    r.line(cx - ux * hilt - 4, cy - uy * hilt - 3, cx - ux * hilt + 5, cy - uy * hilt + 3, Role.Gold);
    r.line(cx - ux * hilt - 4, cy - uy * hilt - 2, cx - ux * hilt + 5, cy - uy * hilt + 4, Role.GoldDark);
    r.sphere(cx - ux * (hilt + 9) + 0.5, cy - uy * (hilt + 9), 1.6, GOLD);
  },
  tendrils: (f) => {
    // Six dark limbs growing out of the back, writhing, each ending on a point of light.
    const { r, cx, cy, t } = f;
    [-158, -124, -58, -24, 168, 12].forEach((deg, i) => {
      const a = deg * DEG;
      const from = reach(f, a) - 2;
      const len = i < 4 ? 13 : 9;
      const beat = t * 2.6 + i * 1.9;
      const path = (q: number): readonly [number, number] => {
        const d = from + q * len;
        const sway = Math.sin(beat + q * 4.5) * 2.6 * q + Math.sin(beat * 0.6 + i) * 1.5 * q;
        return [cx + Math.cos(a) * d - Math.sin(a) * sway, cy + Math.sin(a) * d + Math.cos(a) * sway];
      };
      taper(r, path, 2.2, 0.6, TENDRIL);
      const [tx, ty] = path(1);
      r.put(tx, ty, Role.Eye);
    });
  },
};

/** The part of a back piece that comes round to the front: a pack's shoulder straps. */
export function drawBackFront(f: Frame): void {
  if (f.look.back !== "backpack" && f.look.back !== "jetpack" && f.look.back !== "tank") return;
  const { r, cx, cy } = f;
  for (let y = cy - 7; y <= cy + 6; y += 1) {
    const half = f.halfAt(y - cy);
    for (const s of f.look.back === "tank" ? [1] : [-1, 1]) {
      r.put(cx + s * (half - 2), y, Role.SecDark);
      r.put(cx + s * (half - 3), y, y === cy + 6 ? Role.Gold : Role.Sec);
    }
  }
}
