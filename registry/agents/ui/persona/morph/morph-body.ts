// The mass itself, rebuilt every frame as soft primitives: the silhouette it keeps returning to
// (the look's shape, a head over a torso for a humanoid), lobes that crawl under its skin, the soft
// parts of the wardrobe (arms, tentacles, ears, horns, tails, fins, boots) joined to the field, and
// what makes it a liquid: drips that stretch, let go and snap back, a puddle at its foot, strands
// that tear when it jumps, splashes, a morsel swallowed, thought bubbles.
import type { PersonaLook, PersonaShape } from "../types";
import type { Goo, Warp } from "./morph-field";
import { GOO_FLOOR, type Pose } from "./morph-pose";

interface ShapeBox {
  hw: number;
  hh: number;
  /** Face centre below the body centre, half width at eye height: both per unit of scale. */
  face: number;
  eyeW: number;
}

const SHAPES: Record<PersonaShape, ShapeBox> = {
  round: { hw: 28, hh: 28, face: -2, eyeW: 27 },
  blob: { hw: 29, hh: 27, face: -1, eyeW: 27 },
  egg: { hw: 25, hh: 30, face: 3, eyeW: 24 },
  box: { hw: 28, hh: 27, face: -2, eyeW: 28 },
  tv: { hw: 33, hh: 24, face: -1, eyeW: 33 },
  capsule: { hw: 22, hh: 32, face: -7, eyeW: 22 },
  bean: { hw: 25, hh: 30, face: -6, eyeW: 22 },
  ghost: { hw: 25, hh: 30, face: -6, eyeW: 25 },
  pear: { hw: 26, hh: 30, face: 6, eyeW: 24 },
  dome: { hw: 31, hh: 16, face: 2, eyeW: 26 },
};

const FEET_HEIGHT: Record<PersonaLook["feet"], number> = {
  stubs: 5,
  none: 1,
  boots: 6,
  wheels: 8,
  unicycle: 15,
  jet: 13,
  legs: 14,
  spring: 13,
  tracks: 8,
  tentacles: 4,
  hover: 12,
};

/** Where things are at rest, in the 120-unit space (the floor is at `GOO_FLOOR`). */
export interface Rig {
  cx: number;
  /** Centre, scale and half sizes of the head (the whole body unless humanoid). */
  cy: number;
  s: number;
  hw: number;
  hh: number;
  faceY: number;
  eyeW: number;
  topY: number;
  /** Under the head: where a tie or a scarf sits. */
  neckY: number;
  /** Centre of the trunk, for patterns and badges, and its radius. */
  chestY: number;
  chestR: number;
  /** Lowest point of the body. */
  bottom: number;
  torsoY: number | null;
  armX: number;
  armY: number;
  /** Height the body floats at (0: it stands). */
  hover: number;
  wisp: boolean;
}

export function morphRig(look: PersonaLook): Rig {
  const box = SHAPES[look.shape];
  const floats = look.kind === "spirit" || look.kind === "orb";
  const wisp = look.kind === "spirit" && (look.feet === "none" || look.feet === "stubs");
  const hover = floats ? 9 : look.feet === "hover" || look.feet === "jet" ? 3 : 0;
  const bottom = GOO_FLOOR - (wisp ? 8 : FEET_HEIGHT[look.feet]) - (floats ? 2 : 0);
  const cx = 60;
  if (look.kind === "humanoid") {
    const s = 0.7;
    const torsoY = bottom - 14;
    const cy = torsoY - 12 - box.hh * s + 4;
    return {
      cx,
      cy,
      s,
      hw: box.hw * s,
      hh: box.hh * s,
      faceY: cy + box.face * s,
      eyeW: box.eyeW * s,
      topY: cy - box.hh * s,
      neckY: cy + box.hh * s - 1,
      chestY: torsoY + 1,
      chestR: 15,
      bottom,
      torsoY,
      armX: 21,
      armY: torsoY - 6,
      hover,
      wisp,
    };
  }
  const s = look.kind === "orb" ? 0.92 : 1;
  const cy = bottom - box.hh * s;
  return {
    cx,
    cy,
    s,
    hw: box.hw * s,
    hh: box.hh * s,
    faceY: cy + box.face * s,
    eyeW: box.eyeW * s,
    topY: cy - box.hh * s,
    neckY: cy + box.hh * s * 0.56,
    chestY: cy + box.hh * s * 0.2,
    chestR: box.hw * s,
    bottom,
    torsoY: null,
    armX: box.hw * s * 0.9,
    armY: cy + box.hh * s * 0.3,
    hover,
    wisp,
  };
}

/** What a frame leaves for the vector layer: the hands, and the orb's droplets that pass behind. */
export interface GooFrame {
  handL: [number, number];
  handR: [number, number];
  behind: number[];
}

function silhouette(g: Goo, shape: PersonaShape, cx: number, cy: number, s: number, t: number, live: number): void {
  const w = (i: number) => Math.sin(t * 0.9 + i * 2.1) * 1.4 * live;
  switch (shape) {
    case "round":
      g.circle(cx, cy, 28 * s);
      break;
    case "blob":
      g.circle(cx - 4 * s + w(0), cy + 3 * s, 24.5 * s);
      g.circle(cx + 9 * s, cy - 7 * s + w(1), 19 * s, 10);
      g.circle(cx + 8 * s + w(2), cy + 11 * s, 17.5 * s, 10);
      g.circle(cx - 13 * s, cy - 11 * s + w(3), 14 * s, 10);
      break;
    case "egg":
      g.ellipse(cx, cy + 5 * s, 25 * s, 25 * s);
      g.circle(cx + w(0) * 0.5, cy - 11 * s, 18.5 * s, 14);
      break;
    case "box":
      g.box(cx, cy, 28 * s, 27 * s, 9 * s);
      break;
    case "tv":
      g.box(cx, cy, 33 * s, 24 * s, 7 * s);
      break;
    case "capsule":
      g.capsule(cx, cy - 10 * s, cx, cy + 10 * s, 22 * s);
      break;
    case "bean":
      g.circle(cx + 4 * s + w(0), cy - 11 * s, 19 * s);
      g.circle(cx - 3 * s, cy + 9 * s, 21.5 * s, 14);
      break;
    case "ghost":
      g.circle(cx, cy - 6 * s, 24.5 * s);
      g.box(cx, cy + 9 * s, 25 * s, 15 * s, 4 * s, 4);
      for (let i = -1; i <= 1; i += 1) g.circle(cx + i * 16.5 * s, cy + 23.5 * s + w(i + 1), 7.5 * s, 3);
      break;
    case "pear":
      g.circle(cx, cy + 8 * s, 22.5 * s);
      g.circle(cx + w(0) * 0.5, cy - 13 * s, 15.5 * s, 16);
      break;
    case "dome":
      g.dome(cx, cy + 16 * s, 32 * s, 7 * s);
      break;
  }
}

/** A waving chain from (x, y) heading `angle`, bending by `curl` per joint. Returns its tip. */
function tentacle(
  g: Goo,
  x: number,
  y: number,
  angle: number,
  length: number,
  r0: number,
  r1: number,
  curl: number,
  wave: number,
  k = 4,
  mat = 0,
): [number, number] {
  const pts = [x, y];
  const step = length / 8;
  let a = angle;
  let px = x;
  let py = y;
  for (let i = 0; i < 8; i += 1) {
    a += curl + Math.sin(wave - i * 0.85) * 0.34;
    px += Math.cos(a) * step;
    py += Math.sin(a) * step;
    pts.push(px, py);
  }
  g.limb(pts, r0, r1, k, mat);
  return [px, py];
}

export function buildGoo(
  g: Goo,
  look: PersonaLook,
  rig: Rig,
  pose: Pose,
  warp: Warp,
  lift: number,
  t: number,
  detail: boolean,
): GooFrame {
  const { cx, cy, s, hw, hh, bottom } = rig;
  /** A point of the page (the floor does not jump with the body) in the goo's own space. */
  const world = (x: number, y: number): [number, number] => [
    warp.a * x + warp.c * y + warp.e,
    warp.b * x + warp.d * y + warp.f,
  ];
  const live = look.kind === "robot" ? 0.4 : 1;
  g.reset();
  silhouette(g, look.shape, cx, cy, s, t, live);
  if (rig.torsoY !== null) {
    g.capsule(cx, cy + hh - 4, cx, rig.torsoY - 6, 6.5, 8, 6);
    g.ellipse(cx, rig.torsoY, 24, 15, 7);
    if (look.hat !== "headphones") for (const sd of [-1, 1]) g.circle(cx + sd * rig.eyeW, rig.faceY, 3.4, 2.5);
  }

  // Lobes crawling under the skin: the mass never quite holds its shape.
  const lobes = look.kind === "entity" ? 4 : look.kind === "robot" || !detail ? 0 : 2;
  for (let i = 0; i < lobes; i += 1) {
    const a = t * (0.42 + i * 0.07) + i * 2.3;
    const reach = look.kind === "entity" ? 0.7 : 0.74;
    g.circle(
      cx + Math.cos(a) * hw * reach,
      cy + Math.sin(a * 1.3 + i) * hh * reach * 0.8 + (rig.torsoY === null ? 4 : 0),
      (look.kind === "entity" ? 8.5 : 6.5) * s + Math.sin(t * 1.3 + i * 4) * 1.5,
      13,
    );
  }

  if (rig.wisp) {
    tentacle(g, cx, bottom - 12, Math.PI / 2 + Math.sin(t * 1.4) * 0.15, 30, 15, 0.6, 0.1, t * 2.2, 8);
  }

  // Arms.
  const holds = look.item !== "none";
  const hand = (sd: -1 | 1): [number, number] => {
    const sx = cx + sd * rig.armX;
    const sy = rig.armY;
    let hx = sx + sd * 8;
    let hy = sy + 11;
    if (holds && sd === 1) {
      hx = sx + 10;
      hy = sy + 3;
    }
    const up = pose.arms;
    hx += sd * 4 * up;
    hy -= (20 + Math.sin(t * 9 + sd) * 4) * up;
    hy += pose.tap * (Math.sin(t * 15 + (sd > 0 ? 0 : Math.PI)) * 2.6 + 2);
    if (sd === 1 && pose.think > 0.01) {
      hx += (cx + rig.eyeW * 0.45 - hx) * pose.think;
      hy += (rig.faceY + 17 * s - hy) * pose.think;
    }
    const ex = (sx + hx) / 2 + sd * 3;
    const ey = (sy + hy) / 2 + 1.5;
    switch (look.hands) {
      case "none":
        return [sx + sd * 2 + (hx - sx) * 0.4, sy + (hy - sy) * 0.4];
      case "nubs":
        g.capsule(sx - sd * 2, sy, (sx + hx) / 2, (sy + hy) / 2, 5, 4.6, 5);
        return [(sx + hx) / 2, (sy + hy) / 2];
      case "tiny":
        g.circle(sx + sd * 2 + (hx - sx) * 0.25, sy + (hy - sy) * 0.25, 3.1, 3);
        return [sx + sd * 3 + (hx - sx) * 0.25, sy + (hy - sy) * 0.25];
      case "gloves":
        g.limb([sx - sd * 2, sy, ex, ey, hx, hy], 3.4, 3, 4);
        g.circle(hx, hy, 5.2, 2.5, 1);
        return [hx, hy];
      case "arms":
        g.limb([sx - sd * 2, sy, ex, ey, hx, hy], 3.9, 3.1, 4);
        g.circle(hx, hy, 4.3, 3);
        return [hx, hy];
      case "robot":
        g.limb([sx - sd * 2, sy, ex, ey, hx, hy], 2.3, 2.3, 2);
        return [hx, hy];
      case "claws":
        g.limb([sx - sd * 2, sy, ex, ey, hx, hy], 3.8, 3.4, 4);
        for (let i = -1; i <= 1; i += 1) {
          const a = Math.atan2(hy - ey, hx - ex) + i * 0.62;
          g.capsule(hx, hy, hx + Math.cos(a) * 8.5, hy + Math.sin(a) * 8.5, 2.5, 0.3, 2.2);
        }
        return [hx, hy];
      case "wings": {
        const flap = Math.sin(t * (3 + pose.arms * 8) + sd) * 0.22 - pose.arms * 0.4;
        for (let i = 0; i < 3; i += 1) {
          const a = (sd > 0 ? 0 : Math.PI) - sd * (0.75 - i * 0.55 - flap);
          const len = 21 - i * 4;
          g.capsule(sx - sd * 3, sy - 2, sx + Math.cos(a) * len, sy - 2 + Math.sin(a) * len, 5 - i * 0.5, 0.7, 4.5);
        }
        return [sx + sd * 4, sy + 6];
      }
      case "tentacles": {
        const a = Math.atan2(hy - sy, sd * (hx - sx)) * 0.5 - 0.1;
        return tentacle(g, sx - sd * 2, sy, sd > 0 ? a : Math.PI - a, 18, 3.8, 0.9, -sd * 0.12, t * 2.4 + sd, 3);
      }
    }
  };
  const handL = hand(-1);
  const handR = hand(1);

  // Feet.
  const standing = rig.hover === 0;
  switch (look.feet) {
    case "stubs":
      if (!rig.wisp) for (const sd of [-1, 1]) g.circle(cx + sd * 10, GOO_FLOOR - 4.2, 5, 5);
      break;
    case "boots":
      for (const sd of [-1, 1])
        g.capsule(cx + sd * 9, GOO_FLOOR - 4.6, cx + sd * 15, GOO_FLOOR - 3.8, 4.8, 3.9, 2.5, 1);
      break;
    case "legs":
      for (const sd of [-1, 1]) {
        g.limb([cx + sd * 8, bottom - 3, cx + sd * 9.5, GOO_FLOOR - 4], 3.4, 3, 4);
        g.capsule(cx + sd * 9.5, GOO_FLOOR - 3.2, cx + sd * 15, GOO_FLOOR - 2.8, 3.2, 2.6, 3);
      }
      break;
    case "tentacles":
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 2; i += 1) {
          const a = Math.PI / 2 - sd * (0.75 + i * 0.45);
          tentacle(g, cx + sd * (6 + i * 8), bottom - 4, a, 15 + i * 7, 4, 0.9, -sd * 0.13, t * 2 + i * 2 + sd, 3);
        }
      }
      break;
    case "unicycle":
      g.capsule(cx, bottom - 3, cx, GOO_FLOOR - 9, 2.4, 1.8, 3);
      break;
    default:
  }

  // Soft hats.
  const top = rig.topY;
  const crown = rig.eyeW * 0.72;
  switch (look.hat) {
    case "cat":
      for (const sd of [-1, 1])
        g.capsule(cx + sd * crown * 0.72, top + 9 * s, cx + sd * crown * 1.02, top - 6 * s, 7 * s, 0.6, 3);
      break;
    case "bunny":
      for (const sd of [-1, 1]) {
        const sway = Math.sin(t * 2 + sd) * 1.6;
        g.capsule(cx + sd * 7 * s, top + 5 * s, cx + sd * 10 * s + sway, top - 19 * s, 4.2 * s, 3.4 * s, 4);
      }
      break;
    case "bear":
      for (const sd of [-1, 1]) g.circle(cx + sd * crown * 0.95, top + 5 * s, 6.8 * s, 3);
      break;
    case "horns":
      for (const sd of [-1, 1]) {
        g.limb(
          [
            cx + sd * crown * 0.6,
            top + 7 * s,
            cx + sd * crown * 1.05,
            top - 2 * s,
            cx + sd * crown * 0.95,
            top - 13 * s,
          ],
          4.4 * s,
          0.4,
          2.5,
          1,
        );
      }
      break;
    case "mohawk":
      for (let i = -2; i <= 2; i += 1) {
        g.capsule(
          cx + i * 4.6 * s,
          top + 4 * s,
          cx + i * 5.6 * s,
          top - (10 - Math.abs(i) * 2.2) * s,
          3.3 * s,
          0.5,
          2.5,
          1,
        );
      }
      break;
    case "sprout":
      g.capsule(cx, top + 3, cx + 1.5 + Math.sin(t * 1.8), top - 8 * s, 1.5, 1.1, 2.5);
      break;
    default:
  }

  // Soft things on the back.
  switch (look.back) {
    case "tail":
      tentacle(g, cx + hw * 0.75, bottom - 8, 0.25, 30, 4.6, 1.2, -0.2, t * 3, 4);
      break;
    case "fins":
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          const a = -0.1 - i * 0.5;
          const bx = cx + sd * Math.cos(a) * hw * 0.9;
          const by = cy + Math.sin(a) * hh * 0.9;
          const flex = Math.sin(t * 2.2 + i) * 1.2;
          g.capsule(bx, by, bx + sd * (11 - i) + flex * sd, by - 8 + i, 5.5, 0.4, 3, 1);
        }
      }
      break;
    case "tendrils":
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 2; i += 1) {
          const bx = cx + sd * hw * (0.55 + i * 0.3);
          const by = cy - hh * (0.55 - i * 0.45);
          const a = -Math.PI / 2 + sd * (0.55 + i * 0.6);
          tentacle(g, bx, by, a, 26 - i * 4, 3, 0.5, sd * (0.12 - i * 0.24), t * 2.6 + i * 1.7 + sd * 2, 3);
        }
      }
      break;
    default:
  }

  // The orb's ring of droplets: those in front join the field, the others are drawn behind.
  const behind: number[] = [];
  if (look.kind === "orb") {
    for (let i = 0; i < 8; i += 1) {
      const a = t * 0.9 + (i * Math.PI) / 4;
      const x = cx + Math.cos(a) * (hw + 14);
      const y = cy + 5 + Math.sin(a) * 8 + Math.cos(a) * 5;
      const r = 2.4 + Math.sin(a) * 0.9 + (i % 3) * 0.5;
      if (Math.sin(a) > -0.15) g.circle(x, y, r, 5);
      else behind.push(x, y, r);
    }
  }

  if (!detail) return { handL, handR, behind };

  // The puddle it stands in, and the strands that tear when it leaves the floor.
  if (standing && look.feet !== "wheels" && look.feet !== "tracks" && look.feet !== "spring") {
    const [fx, fy] = world(cx, GOO_FLOOR - 1.2);
    const spread = look.feet === "unicycle" ? 9 : hw * 0.82 + Math.sin(t * 0.8) * 2;
    g.ellipse(fx, fy, spread, 2.6, 4);
    g.circle(fx - spread - 3 + Math.sin(t * 0.6) * 2, fy + 0.6, 1.7, 3.5);
    g.circle(fx + spread + 4 + Math.sin(t * 0.5 + 2) * 2.5, fy + 0.8, 1.3, 3.5);
    if (lift > 0.6 && lift < 11) {
      for (const sd of [-1, 1]) {
        const [wx, wy] = world(cx + sd * (7 + lift * 0.3), GOO_FLOOR - 1.5);
        const thick = 2.4 * (1 - lift / 11);
        g.capsule(cx + sd * 9, bottom - 4, wx, wy, thick + 0.8, thick * 0.6, 3);
      }
    }
  }

  // Drips: a strand stretches under a growing bead, the bead lets go, the strand snaps back.
  const drip = (x: number, y: number, phase: number, reach: number) => {
    const [, floorY] = world(x, GOO_FLOOR - 1.5);
    const max = Math.min(reach, floorY - y - 5);
    if (max < 3) return;
    const cycle = t * 0.21 * pose.drip + phase;
    const u = cycle - Math.floor(cycle);
    if (u < 0.74) {
      const v = u / 0.74;
      const len = max * v * v;
      g.capsule(x, y, x, y + len, 1.9 - v * 0.8, 0.75, 3);
      g.circle(x, y + len, 1.3 + v * 1.4, 2.2);
    } else {
      const v = (u - 0.74) / 0.26;
      const back = max * 0.7 * (1 - v) ** 3;
      g.capsule(x, y, x, y + back, 1.2, 0.5, 3);
      g.circle(x, Math.min(y + max + v * v * (floorY - y - max), floorY), 2.6 - v * 0.6, 2.5);
    }
  };
  if (standing) {
    if (look.hands !== "none" && look.hands !== "tiny" && pose.arms < 0.3) drip(handL[0], handL[1] + 2, 0.13, 12);
    drip(cx + hw * 0.93, cy + hh * 0.12, 0.61, 13);
    drip(cx - hw * 0.97, cy - hh * 0.05, 0.38, 10);
  } else {
    drip(cx - hw * 0.45, bottom - 5, 0.13, 15);
    drip(cx + hw * 0.5, bottom - 6, 0.55, 12);
    if (!rig.wisp) drip(cx + 1, bottom - 2, 0.83, 17);
  }

  // Celebrating: droplets thrown up in arcs.
  if (pose.bounce > 0.05) {
    for (let i = 0; i < 6; i += 1) {
      const c = t * 0.95 + i * 0.37;
      const u = c - Math.floor(c);
      const dir = ((i * 0.618) % 1) * 2 - 1;
      const [x, y] = world(cx + dir * (10 + u * 36), cy - hh * 0.6 - 58 * u + 62 * u * u);
      g.circle(x, y, 3 * pose.bounce * (1 - u * 0.7), 4);
    }
  }

  // Eating: a morsel flies to the mouth, then a gulp travels down.
  if (pose.chew > 0.05) {
    const c = t * 0.7;
    const u = c - Math.floor(c);
    const mouthY = rig.faceY + 9 * s;
    if (u < 0.6) {
      const v = u / 0.6;
      const x = cx + (1 - v) * (hw + 22);
      g.circle(x, mouthY - Math.sin(v * Math.PI) * 14, 3.8 * pose.chew, 3, 1);
    } else {
      const v = (u - 0.6) / 0.4;
      g.circle(
        cx + Math.sin(v * 6) * 2,
        mouthY + 6 + v * (bottom - mouthY - 12),
        7 * pose.chew * Math.sin(v * Math.PI),
        12,
      );
    }
  }

  // Thinking: bubbles of goo rise from the head.
  if (pose.think > 0.05) {
    for (let i = 0; i < 3; i += 1) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 3.2 - i * 1.1);
      g.circle(
        cx + rig.eyeW * 0.78 + 4 + i * 6,
        rig.topY + 3 - i * 8.5 + Math.sin(t * 1.5 + i) * 1.2,
        (1.9 + i * 1.5) * pulse * pose.think,
        2,
      );
    }
  }
  return { handL, handR, behind };
}
