// The hard half of the wardrobe, drawn crisp on the same canvas under, on and over the goo: hats,
// held items, things worn at the neck and on the back, wheels and springs, the marks a pattern
// leaves on the chest, the auras, and what a kind adds (a robot's plates and bolts, an entity's
// stars and dust, an orb's inner light). The mass keeps a glossy grip on what it holds.
import type { PersonaLook } from "../types";
import type { GooFrame, Rig } from "./morph-body";
import { type Ctx, curve, disc, gloss, heart, line, oval, type Pen, poly, ring, rrect, star } from "./morph-draw";
import { GOO_FLOOR, type Pose } from "./morph-pose";

/** A stable pseudo-random number in 0–1 for the i-th thing of a set. */
const rand = (i: number, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function glowing(pen: Pen, blur: number, draw: () => void): void {
  const { ctx } = pen;
  ctx.save();
  if (!pen.small) {
    ctx.shadowColor = pen.c.glow;
    ctx.shadowBlur = blur * pen.k;
  }
  draw();
  ctx.restore();
}

function halfDisc(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function flame(pen: Pen, x: number, y: number, w: number, h: number, phase: number): void {
  const { ctx, c, t } = pen;
  const lick = Math.sin(t * 13 + phase) * w * 0.3;
  for (const [k, fill] of [
    [1, c.gold],
    [0.55, c.glow],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x - w * k, y);
    ctx.quadraticCurveTo(x - w * k, y + h * 0.5 * k, x + lick * k, y + h * k);
    ctx.quadraticCurveTo(x + w * k, y + h * 0.5 * k, x + w * k, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

export function drawGooShadow(pen: Pen, rig: Rig, lift: number, spread: number): void {
  const { ctx } = pen;
  const fade = 1 / (1 + lift * 0.09);
  const rx = rig.hw * 1.15 * spread * (0.6 + 0.4 * fade);
  const g = ctx.createRadialGradient(rig.cx, 0, 0, rig.cx, 0, rx);
  g.addColorStop(0, `rgb(0 0 0 / ${(0.36 * fade).toFixed(3)})`);
  g.addColorStop(0.6, `rgb(0 0 0 / ${(0.14 * fade).toFixed(3)})`);
  g.addColorStop(1, "rgb(0 0 0 / 0)");
  ctx.save();
  ctx.translate(0, GOO_FLOOR - 0.5);
  ctx.scale(1, 0.16);
  ctx.fillStyle = g;
  ctx.fillRect(rig.cx - rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

/** The belt of dust around an entity: the half behind it, or the half in front. */
function dust(pen: Pen, rig: Rig, front: boolean): void {
  const { ctx, c, t } = pen;
  const count = pen.small ? 12 : 34;
  for (let i = 0; i < count; i += 1) {
    const a = t * (0.16 + rand(i) * 0.14) + rand(i, 1) * Math.PI * 2;
    if (Math.sin(a) > 0 !== front) continue;
    const reach = Math.max(rig.hw, rig.hh) + 7 + rand(i, 2) * 12;
    const x = rig.cx + Math.cos(a) * reach * 1.08;
    const y = rig.cy + 2 + Math.sin(a) * reach * 0.3 + Math.cos(a) * reach * 0.22;
    ctx.globalAlpha = 0.35 + 0.6 * rand(i, 3) * (0.6 + 0.4 * Math.sin(t * 2 + i));
    disc(ctx, x, y, 0.45 + rand(i, 4) * 0.9, i % 3 === 0 ? c.glow : i % 3 === 1 ? c["main-light"] : c["second-light"]);
  }
  ctx.globalAlpha = 1;
}

function aura(pen: Pen, look: PersonaLook, rig: Rig, front: boolean): void {
  const { ctx, c, t } = pen;
  const { cx, cy } = rig;
  const reach = Math.max(rig.hw, rig.hh) + 9;
  ctx.save();
  switch (look.aura) {
    case "sparks":
      if (front) {
        for (let i = 0; i < 6; i += 1) {
          const a = rand(i) * Math.PI * 2;
          const beat = Math.max(0, Math.sin(t * 2.6 + i * 1.9));
          const d = reach + rand(i, 1) * 8;
          glowing(pen, 2, () =>
            star(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, 4.2 * beat, c.glow, 4, 0.22),
          );
        }
      }
      break;
    case "orbit": {
      const a = t * 1.3;
      if (Math.sin(a) > 0 === front) {
        const x = cx + Math.cos(a) * (reach + 6);
        const y = cy + Math.sin(a) * 9 - Math.cos(a) * 7;
        disc(ctx, x, y, 3.4, c["second-light"]);
        disc(ctx, x + 0.9, y + 0.8, 2.3, c.second);
        gloss(ctx, x - 1, y - 1.1, 0.9, 0.5);
      }
      if (!front) {
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(cx, cy, reach + 6, 11.5, -0.66, Math.PI, Math.PI * 2);
        ctx.strokeStyle = c.glow;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      break;
    }
    case "stars":
      if (front) {
        for (let i = 0; i < 6; i += 1) {
          const a = t * 0.35 + (i * Math.PI) / 3;
          const d = reach + 3 + (i % 2) * 6;
          ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3 + i * 2);
          star(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 2.6 + (i % 3) * 0.7, i % 2 ? c.gold : c.glow);
        }
      }
      break;
    case "flames":
      if (!front) {
        const base = cy + rig.hh * 0.7;
        for (let i = 0; i < 9; i += 1) {
          const x = cx + (i - 4) * rig.hw * 0.3;
          const h = rig.hh * (2.15 - Math.abs(i - 4) * 0.2) + Math.sin(t * 6 + i * 2.4) * 5;
          const lick = Math.sin(t * 4.2 + i * 1.9) * 4;
          const w = rig.hw * 0.24;
          const g = ctx.createLinearGradient(0, base, 0, base - h);
          g.addColorStop(0, c.gold);
          g.addColorStop(0.55, c.glow);
          g.addColorStop(1, "rgb(0 0 0 / 0)");
          ctx.beginPath();
          ctx.moveTo(x - w, base);
          ctx.bezierCurveTo(x - w * 1.4, base - h * 0.4, x + lick - w * 0.3, base - h * 0.6, x + lick, base - h);
          ctx.bezierCurveTo(x + lick + w * 0.5, base - h * 0.6, x + w * 1.4, base - h * 0.4, x + w, base);
          ctx.closePath();
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = g;
          ctx.fill();
        }
      }
      break;
    case "bubbles":
      if (front) {
        for (let i = 0; i < 7; i += 1) {
          const cycle = t * (0.16 + rand(i) * 0.1) + rand(i, 1);
          const u = cycle - Math.floor(cycle);
          const x = cx + (rand(i, 2) * 2 - 1) * (reach + 4) + Math.sin(t * 2 + i) * 2;
          const y = GOO_FLOOR - 6 - u * (GOO_FLOOR - rig.topY + 6);
          const r = 1.4 + rand(i, 3) * 2.4;
          ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
          ring(ctx, x, y, r, r, c.glow, 0.6);
          disc(ctx, x - r * 0.35, y - r * 0.35, r * 0.22, c.white);
        }
      }
      break;
    case "glitch":
      if (front) {
        const step = Math.floor(t * 8);
        for (let i = 0; i < 5; i += 1) {
          const y = rig.topY + rand(i, step) * (GOO_FLOOR - rig.topY);
          const x = cx + (rand(i, step + 1) * 2 - 1) * reach;
          ctx.globalAlpha = 0.75;
          rrect(ctx, x - 7, y, 6 + rand(i, step + 2) * 14, 1.1, 0, i % 2 ? c.glow : c.pink);
        }
      }
      break;
    case "rings":
      if (!front) {
        for (let i = 0; i < 3; i += 1) {
          const cycle = t * 0.4 + i / 3;
          const u = cycle - Math.floor(cycle);
          ctx.globalAlpha = (1 - u) * 0.8;
          ring(ctx, cx, cy, reach * (0.75 + u * 0.75), reach * (0.75 + u * 0.75), c.glow, 1.4 * (1 - u) + 0.3);
        }
      }
      break;
    case "nebula":
      if (!front) {
        for (let i = 0; i < 3; i += 1) {
          const a = t * 0.3 + (i * Math.PI * 2) / 3;
          const x = cx + Math.cos(a) * reach * 0.38;
          const y = cy + Math.sin(a) * reach * 0.3;
          const r = reach * 0.92;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          const tone = [c.main, c.second, c.glow][i] as string;
          g.addColorStop(0, tone);
          g.addColorStop(1, "rgb(0 0 0 / 0)");
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let i = 0; i < 12; i += 1) {
          ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i * 2.3));
          const a = rand(i) * Math.PI * 2;
          const d = reach * (0.9 + rand(i, 1) * 0.5);
          disc(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, 0.5 + rand(i, 2) * 0.6, c.white);
        }
      }
      break;
    default:
  }
  ctx.restore();
}

export function drawBehind(pen: Pen, look: PersonaLook, rig: Rig, frame: GooFrame): void {
  const { ctx, c, t } = pen;
  const { cx, cy, hw, hh } = rig;
  aura(pen, look, rig, false);
  if (look.kind === "entity") dust(pen, rig, false);
  if (look.kind === "robot" && look.hat !== "headphones") {
    for (const sd of [-1, 1]) {
      const x = cx + sd * (rig.eyeW + 1.2);
      rrect(ctx, x - 2.6, rig.faceY - 4.5, 5.2, 9, 1.6, c["metal-dark"]);
      rrect(ctx, x - 1.4 + sd, rig.faceY - 3, 2.8, 6, 1, c.metal);
    }
  }
  for (let i = 0; i < frame.behind.length; i += 3) {
    const r = frame.behind[i + 2] as number;
    disc(ctx, frame.behind[i] as number, frame.behind[i + 1] as number, r, c["main-deep"]);
    gloss(ctx, (frame.behind[i] as number) - r * 0.3, (frame.behind[i + 1] as number) - r * 0.35, r * 0.3, r * 0.16);
  }
  if (look.neck === "cape") {
    const y = rig.neckY - 3;
    const w = rig.torsoY === null ? hw * 0.8 : 14;
    const sway = Math.sin(t * 1.8) * 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - w, y);
    ctx.quadraticCurveTo(cx - w - 14, (y + GOO_FLOOR) / 2, cx - w - 10 + sway, GOO_FLOOR - 3);
    ctx.quadraticCurveTo(cx - w * 0.3 + sway, GOO_FLOOR - 7, cx + sway * 0.5, GOO_FLOOR - 3);
    ctx.quadraticCurveTo(cx + w * 0.4 + sway, GOO_FLOOR - 7, cx + w + 10 + sway, GOO_FLOOR - 3);
    ctx.quadraticCurveTo(cx + w + 14, (y + GOO_FLOOR) / 2, cx + w, y);
    ctx.closePath();
    ctx.fillStyle = c["second-dark"];
    ctx.fill();
  }
  if (look.hat === "hood") {
    oval(ctx, cx, cy - 1, hw + 4.5, hh + 4.5, c["second-dark"]);
    poly(ctx, [cx - 8, rig.topY - 2, cx + 3, rig.topY - 10, cx + 9, rig.topY - 1], c["second-dark"]);
  }
  switch (look.back) {
    case "backpack":
      rrect(ctx, cx - hw - 6, cy - hh * 0.25, hw * 2 + 12, hh * 0.95, 7, c["second-dark"]);
      rrect(ctx, cx - hw - 6, cy - hh * 0.25, hw * 2 + 12, 4.5, 2, c.second);
      rrect(ctx, cx - 7, cy - hh - 3, 14, 8, 3, c["second-dark"]);
      break;
    case "jetpack":
      for (const sd of [-1, 1]) {
        const x = cx + sd * (hw + 1.5);
        flame(pen, x, cy + hh * 0.55, 3.2, 12, sd);
        rrect(ctx, x - 5, cy - hh * 0.45, 10, hh, 4.5, c.metal);
        rrect(ctx, x - 5, cy - hh * 0.1, 10, 3, 0, c.second);
        rrect(ctx, x - 3.6, cy + hh * 0.5, 7.2, 3.5, 1, c["metal-dark"]);
        gloss(ctx, x - 2 * sd, cy - hh * 0.2, 0.9, hh * 0.2, 0);
      }
      break;
    case "shell":
      oval(ctx, cx, cy + 1, hw + 8, hh + 5, c["second-dark"]);
      for (let i = 0; i < 3; i += 1) ring(ctx, cx, cy + 1, hw + 6.5 - i * 0.2, hh + 3.5 - i * 9, c.second, 0.9);
      for (let i = -2; i <= 2; i += 1) {
        const a = -Math.PI / 2 + i * 0.5;
        const x = cx + Math.cos(a) * (hw + 7.5);
        const y = cy + 1 + Math.sin(a) * (hh + 4.5);
        poly(ctx, [x - 3, y + 1.5, x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + 3, y + 1.5], c.second);
      }
      break;
    case "tank":
      rrect(ctx, cx + hw - 4, cy - hh * 0.7, 12, hh * 1.35, 6, c.metal);
      rrect(ctx, cx + hw - 4, cy - hh * 0.2, 12, 4, 0, c.second);
      rrect(ctx, cx + hw - 0.5, cy - hh * 0.7 - 4, 5, 5, 1.2, c["metal-dark"]);
      curve(
        ctx,
        cx + hw + 2,
        cy - hh * 0.7 - 3,
        cx + hw - 8,
        cy - hh - 8,
        cx + hw * 0.3,
        cy - hh * 0.75,
        c["metal-dark"],
        1.5,
      );
      gloss(ctx, cx + hw + 5.5, cy - hh * 0.3, 0.9, hh * 0.3, 0);
      break;
    case "sword":
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.72);
      rrect(ctx, -2.2, -hh - 12, 4.4, hh * 2 + 16, 1, c.metal);
      poly(ctx, [-2.2, hh + 4, 2.2, hh + 4, 0, hh + 10], c.metal);
      line(ctx, [0, -hh - 10, 0, hh + 4], c["metal-dark"], 0.5);
      rrect(ctx, -6.5, -hh - 14, 13, 3.2, 1.4, c.gold);
      rrect(ctx, -1.6, -hh - 23, 3.2, 9.5, 1, c.ink);
      disc(ctx, 0, -hh - 24, 2.4, c.gold);
      ctx.restore();
      break;
    default:
  }
}

/** Marks on the goo itself: drawn with `source-atop`, so only the mass takes them. */
export function drawAtop(pen: Pen, look: PersonaLook, rig: Rig): void {
  const { ctx, c, t } = pen;
  const { cx, cy, hw, hh } = rig;
  const my = rig.torsoY === null ? cy + hh * 0.66 : rig.torsoY + 2;
  const mr = rig.torsoY === null ? hh * 0.26 : 8;

  if (look.kind === "entity") {
    const count = pen.small ? 14 : 46;
    for (let i = 0; i < count; i += 1) {
      const drift = t * 0.6 * (0.3 + rand(i, 5));
      const u = rand(i) + drift * 0.012;
      const x = cx + ((u - Math.floor(u)) * 2 - 1) * (hw + 22);
      const y = GOO_FLOOR - rand(i, 1) * (GOO_FLOOR - rig.topY + 16);
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.8 + rand(i, 2) * 2) + i));
      const r = 0.28 + rand(i, 3) ** 3 * 1.1;
      ctx.globalAlpha = twinkle;
      disc(ctx, x, y, r, i % 5 === 0 ? c.glow : c.white);
      if (r > 0.8 && !pen.small) {
        ctx.globalAlpha = twinkle * 0.7;
        line(ctx, [x - r * 3.2, y, x + r * 3.2, y], c.white, 0.22);
        line(ctx, [x, y - r * 3.2, x, y + r * 3.2], c.white, 0.22);
      }
    }
    ctx.globalAlpha = 1;
  }
  if (look.kind === "orb") {
    const g = ctx.createRadialGradient(cx, cy + 3, 0, cx, cy + 3, hw * 0.95);
    g.addColorStop(0, c.glow);
    g.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.globalAlpha = 0.3 + 0.12 * Math.sin(t * 2.2);
    ctx.fillStyle = g;
    ctx.fillRect(cx - hw, cy - hh, hw * 2, hh * 2 + 6);
    ctx.globalAlpha = 1;
  }
  if (look.kind === "robot") {
    // The hard core showing through: a brow plate and a chest panel, riveted.
    const w = rig.eyeW * 0.66;
    const by = rig.faceY - 13.5 * rig.s;
    rrect(ctx, cx - w, by - 2.6, w * 2, 5.2, 2, c["metal-dark"]);
    rrect(ctx, cx - w + 0.7, by - 2, w * 2 - 1.4, 2.2, 1, c.metal);
    for (const sd of [-1, 1]) disc(ctx, cx + sd * (w - 2.6), by + 0.9, 0.9, c.ink);
    if (look.pattern === "plain" && look.neck === "none") {
      rrect(ctx, cx - mr * 0.9, my - mr * 0.55, mr * 1.8, mr * 1.1, 1.6, c["metal-dark"]);
      rrect(ctx, cx - mr * 0.9 + 0.7, my - mr * 0.55 + 0.7, mr * 1.8 - 1.4, mr * 1.1 - 1.4, 1.1, c.metal);
      for (let i = -1; i <= 1; i += 1) {
        const on = Math.sin(t * 4 + i * 2) > 0;
        disc(ctx, cx + i * mr * 0.48, my, mr * 0.17, on ? c.glow : c["metal-dark"]);
      }
    }
    line(ctx, [cx - hw, cy + hh * 0.36, cx + hw, cy + hh * 0.36], "rgb(0 0 0 / 0.35)", 0.6);
  }

  switch (look.pattern) {
    case "bolts":
      for (const sd of [-1, 1]) {
        for (const [dx, dy] of [
          [0.72, -0.1],
          [0.55, 0.62],
        ] as const) {
          const x = cx + sd * hw * dx;
          const y = cy + hh * dy;
          disc(ctx, x, y, 2.1, c.metal);
          disc(ctx, x, y, 2.1 - 0.5, c["metal-dark"]);
          line(ctx, [x - 1, y - 1, x + 1, y + 1], c.metal, 0.5);
        }
      }
      break;
    case "seam":
      line(ctx, [cx, my - mr * 1.5, cx, my + mr * 1.4], c["second-light"], 0.6);
      for (let i = 0; i < 5; i += 1) {
        const y = my - mr * 1.3 + i * mr * 0.62;
        line(ctx, [cx - 2.2, y - 0.8, cx + 2.2, y + 0.8], c["second-light"], 0.8);
      }
      break;
    case "stars":
      star(ctx, cx - mr * 1.4, my - mr * 0.3, mr * 0.55, c.second);
      star(ctx, cx + mr * 0.2, my + mr * 0.25, mr * 0.75, c["second-light"]);
      star(ctx, cx + mr * 1.6, my - mr * 0.5, mr * 0.45, c.second);
      break;
    case "heart":
      heart(ctx, cx, my, mr * 0.85, c.pink);
      gloss(ctx, cx - mr * 0.45, my - mr * 0.4, mr * 0.22, mr * 0.1);
      break;
    case "number":
      ctx.fillStyle = c["second-light"];
      ctx.font = `800 ${(mr * 2.3).toFixed(2)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("7", cx, my);
      break;
    default:
  }
  if (look.hat === "hood") {
    // The hood is a skin over the mass, open on the face.
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - hw - 12, rig.topY - 12, hw * 2 + 24, rig.neckY - rig.topY + 14);
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(cx, cy - 1, hw + 8, hh + 8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, rig.faceY + 1, rig.eyeW * 0.84, rig.hh * 0.64, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = c.second;
    ctx.fill("evenodd");
    ctx.restore();
  }
  if (look.back === "backpack") {
    for (const sd of [-1, 1]) {
      curve(
        ctx,
        cx + sd * hw * 0.45,
        cy - hh,
        cx + sd * hw * 0.95,
        cy,
        cx + sd * hw * 0.8,
        cy + hh * 0.7,
        c.second,
        2.6,
      );
    }
  }
}

function drawHat(pen: Pen, look: PersonaLook, rig: Rig): void {
  const { ctx, c, t } = pen;
  const { cx, cy, hw, hh } = rig;
  const crown = rig.eyeW * 0.72;
  const top = rig.topY;
  // Soft hats are goo; only their linings are drawn.
  switch (look.hat) {
    case "none":
    case "horns":
    case "mohawk":
      return;
    case "cat":
      for (const sd of [-1, 1]) {
        const x = cx + sd * crown * 0.9;
        poly(
          ctx,
          [
            x - sd * 3.6 * rig.s,
            top + 6 * rig.s,
            x + sd * 1.6 * rig.s,
            top - 2.5 * rig.s,
            x + sd * 2.6 * rig.s,
            top + 6 * rig.s,
          ],
          c.pink,
        );
      }
      return;
    case "bunny":
      for (const sd of [-1, 1]) {
        const sway = Math.sin(t * 2 + sd) * 1.6;
        line(
          ctx,
          [cx + sd * 7.6 * rig.s, top + 1 * rig.s, cx + sd * 9.7 * rig.s + sway * 0.85, top - 16 * rig.s],
          c.pink,
          2.6 * rig.s,
        );
      }
      return;
    case "bear":
      for (const sd of [-1, 1]) disc(ctx, cx + sd * crown * 0.95, top + 5 * rig.s, 3.2 * rig.s, c.pink);
      return;
    case "sprout": {
      const x = cx + 1.5 + Math.sin(t * 1.8);
      const y = top - 8 * rig.s;
      oval(ctx, x - 4.2, y - 1.6, 4.6, 2.3, c.glow, 0.5);
      oval(ctx, x + 4.2, y - 2.2, 5, 2.4, c.glow, -0.55);
      line(ctx, [x - 6.5, y - 2.8, x - 1.5, y - 0.2], c["main-deep"], 0.4);
      return;
    }
    case "headphones":
      ctx.beginPath();
      ctx.ellipse(cx, cy, hw + 2, hh + 2.5, 0, Math.PI * 1.06, Math.PI * 1.94);
      ctx.strokeStyle = c["metal-dark"];
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.stroke();
      for (const sd of [-1, 1]) {
        const x = cx + sd * (rig.eyeW + 0.5);
        rrect(ctx, x - 3.6, rig.faceY - 9.5, 7.2, 15, 3.4, c.second);
        rrect(ctx, x - 1.2 + sd * 1.6, rig.faceY - 7, 2.4, 10, 1.2, c["second-dark"]);
        gloss(ctx, x - sd * 1.2, rig.faceY - 5.5, 0.7, 2.6, 0);
      }
      return;
    case "helmet":
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - hw - 6, top - 8, hw * 2 + 12, rig.faceY - 9.5 * rig.s - top + 8);
      ctx.clip();
      oval(ctx, cx, cy, hw + 2.2, hh + 2.6, c.metal);
      rrect(ctx, cx - 2, top - 4, 4, hh, 1, c.second);
      gloss(ctx, cx - hw * 0.5, top + 5, hw * 0.2, 1.6, -0.5);
      ctx.restore();
      rrect(ctx, cx - hw - 2.6, rig.faceY - 12 * rig.s, hw * 2 + 5.2, 3.4, 1.6, c["metal-dark"]);
      return;
    case "hood":
      ctx.beginPath();
      ctx.ellipse(cx, rig.faceY + 1, rig.eyeW * 0.84, rig.hh * 0.64, 0, 0, Math.PI * 2);
      ctx.strokeStyle = c["second-dark"];
      ctx.lineWidth = 1.6;
      ctx.stroke();
      return;
    default:
  }
  // The others sit on the crown: drawn for a head 27 units wide at the eyes, y = 0 just under its top.
  const k = rig.eyeW / 27;
  ctx.save();
  ctx.translate(cx, top + 3 * rig.s);
  ctx.scale(k, k);
  switch (look.hat) {
    case "antenna":
    case "twin":
      for (const sd of look.hat === "twin" ? [-1, 1] : [0]) {
        const sway = Math.sin(t * 2.2 + sd) * 1.2;
        curve(ctx, sd * 7, 1, sd * 8, -6, sd * 10 + sway, -12, c.metal, 1.3);
        glowing(pen, 2.5, () => disc(ctx, sd * 10 + sway, -13.5, 2.7, c.glow));
        disc(ctx, sd * 10 + sway - 0.8, -14.4, 0.8, c.white);
      }
      break;
    case "propeller":
      halfDisc(ctx, 0, 3, 10, 8, c.second);
      rrect(ctx, -10.5, 1.6, 21, 2.6, 1.2, c["second-dark"]);
      line(ctx, [0, -5, 0, -10], c.metal, 1.2);
      oval(ctx, 0, -10.5, 1.5 + 11 * Math.abs(Math.cos(t * 9)), 1.7, c.glow);
      disc(ctx, 0, -10.5, 1.6, c.metal);
      break;
    case "cap":
      halfDisc(ctx, 0, 3.5, 15.5, 13, c.second);
      rrect(ctx, 4, 0.8, 23, 3.6, 1.8, c["second-dark"]);
      disc(ctx, 0, -9.4, 1.5, c["second-light"]);
      gloss(ctx, -6, -4, 3.4, 1.2);
      break;
    case "beanie":
      halfDisc(ctx, 0, 3.5, 16.5, 15, c.second);
      rrect(ctx, -17.5, -0.6, 35, 5.4, 2.4, c["second-dark"]);
      for (let i = -3; i <= 3; i += 1) line(ctx, [i * 4.6, 0.5, i * 4.6, 3.8], c.second, 0.7);
      disc(ctx, 0, -12.5, 4.2, c["second-light"]);
      break;
    case "tophat":
      rrect(ctx, -11, -20, 22, 22, 1.6, c.ink);
      rrect(ctx, -11, -5.5, 22, 4, 0, c.second);
      rrect(ctx, -18, 0.4, 36, 3.6, 1.8, c.ink);
      gloss(ctx, -6.5, -13, 1, 5, 0);
      break;
    case "crown":
      poly(ctx, [-13, 3.5, -14.5, -9, -7, -2.5, 0, -12.5, 7, -2.5, 14.5, -9, 13, 3.5], c.gold);
      rrect(ctx, -13, 0.4, 26, 3.2, 1, c["second-dark"]);
      for (const x of [-14.5, 0, 14.5]) glowing(pen, 1.5, () => disc(ctx, x, x === 0 ? -12.5 : -9, 1.9, c.glow));
      gloss(ctx, -6, -1.6, 2.6, 0.7, 0);
      break;
    case "party":
      poly(ctx, [-9, 3.5, 0.5, -21, 9, 3.5], c.second);
      line(ctx, [-6.4, -3, 5.4, -8], c["second-light"], 1.6);
      line(ctx, [-3.4, -10.5, 2.8, -13.2], c["second-light"], 1.4);
      glowing(pen, 2, () => disc(ctx, 0.5, -22, 3, c.glow));
      break;
    case "cowboy":
      oval(ctx, 0, 1.6, 25, 4.6, c["second-dark"]);
      poly(ctx, [-11.5, 1, -9.5, -11.5, -3.5, -13.5, 0, -10.8, 3.5, -13.5, 9.5, -11.5, 11.5, 1], c.second);
      rrect(ctx, -11.2, -3, 22.4, 2.6, 0, c.gold);
      gloss(ctx, -15, 0.4, 5, 0.9, 0.1);
      break;
    case "wizard":
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.quadraticCurveTo(-5, -12, 2, -19);
      ctx.quadraticCurveTo(7, -25, 13, -22);
      ctx.quadraticCurveTo(8, -17, 12, 2);
      ctx.closePath();
      ctx.fillStyle = c.second;
      ctx.fill();
      oval(ctx, 0, 2.2, 21, 4.2, c["second-dark"]);
      glowing(pen, 1.5, () => star(ctx, 1.5, -8, 3.4, c.glow));
      disc(ctx, -5, -2.5, 0.8, c.glow);
      break;
    case "chef":
      for (const [x, y, r] of [
        [-8.5, -10, 7],
        [8.5, -10, 7],
        [0, -14, 8.5],
      ] as const) {
        disc(ctx, x, y, r + 0.6, c.metal);
        disc(ctx, x, y, r, c.white);
      }
      rrect(ctx, -11.1, -8, 22.2, 11.6, 1.8, c.metal);
      rrect(ctx, -10.5, -8.4, 21, 11.4, 1.5, c.white);
      line(ctx, [-4.5, -5, -4.5, 0.5], c.metal, 0.7);
      line(ctx, [4.5, -5, 4.5, 0.5], c.metal, 0.7);
      break;
    case "halo":
      glowing(pen, 3, () => ring(ctx, 0, -9 + Math.sin(t * 2) * 1.2, 13, 3.4, c.gold, 2.2));
      break;
    case "beret":
      oval(ctx, 2, -1.5, 18, 6.6, c.second, -0.14);
      rrect(ctx, -13, 1, 26, 2.6, 1.3, c["second-dark"]);
      line(ctx, [3, -7.6, 4.4, -10.6], c["second-dark"], 1.3);
      gloss(ctx, -5, -4, 4, 1.1, -0.2);
      break;
    case "viking":
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sd * 12, 1);
        ctx.quadraticCurveTo(sd * 24, -1, sd * 23, -16);
        ctx.quadraticCurveTo(sd * 18, -6, sd * 11.5, -5);
        ctx.closePath();
        ctx.fillStyle = c["second-light"];
        ctx.fill();
      }
      halfDisc(ctx, 0, 4, 15.5, 14, c.metal);
      rrect(ctx, -16, 0.6, 32, 3.6, 1.4, c["metal-dark"]);
      rrect(ctx, -1.5, -10, 3, 11, 0, c["metal-dark"]);
      gloss(ctx, -7, -5, 3, 1.1);
      break;
    case "bow":
      ctx.translate(9.5, -1.5);
      ctx.rotate(0.3);
      poly(ctx, [0, 0, -9, -5.5, -9, 5.5], c.second);
      poly(ctx, [0, 0, 9, -5.5, 9, 5.5], c.second);
      disc(ctx, 0, 0, 2.5, c["second-light"]);
      break;
    case "flower":
      ctx.translate(10, -1);
      ctx.rotate(Math.sin(t * 1.4) * 0.12);
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        disc(ctx, Math.cos(a) * 4.1, Math.sin(a) * 4.1, 3.2, c.pink);
      }
      disc(ctx, 0, 0, 2.5, c.gold);
      break;
    default:
  }
  ctx.restore();
}

function drawItem(pen: Pen, look: PersonaLook, x: number, y: number): void {
  const { ctx, c, t } = pen;
  if (look.item === "none") return;
  ctx.save();
  ctx.translate(x, y);
  switch (look.item) {
    case "mug":
      ring(ctx, 6.2, -4.6, 2.5, 2.8, c.second, 1.5);
      rrect(ctx, -4.5, -9.5, 10, 10.5, 2, c.second);
      rrect(ctx, -4.5, -5.6, 10, 2.6, 0, c.white);
      gloss(ctx, -2.6, -6, 0.6, 2.6, 0);
      if (!pen.small) {
        ctx.globalAlpha = 0.55;
        for (const dx of [-1.6, 2.4]) {
          const w = Math.sin(t * 2.4 + dx) * 1.4;
          curve(ctx, dx, -11, dx + w, -14, dx - w, -17.5, c.white, 0.7);
        }
        ctx.globalAlpha = 1;
      }
      break;
    case "book":
      rrect(ctx, -6.5, -11, 13, 13, 1.3, c.second);
      rrect(ctx, -4.6, -11, 11.1, 13, 1, c["second-dark"]);
      rrect(ctx, -2.2, -8.2, 6.6, 2.2, 0.6, c.glow);
      line(ctx, [-4.6, -11, -4.6, 2], c["second-light"], 0.5);
      break;
    case "wrench":
      line(ctx, [0, 4, 0, -10], c.metal, 2.6);
      disc(ctx, 0, -12.5, 4, c.metal);
      poly(ctx, [-1.5, -17, 1.5, -17, 1.3, -12.5, -1.3, -12.5], c["main-deep"]);
      gloss(ctx, -0.6, -3, 0.5, 4, 0);
      break;
    case "wand":
      line(ctx, [-1, 5, 3, -11], c.ink, 1.7);
      line(ctx, [2.4, -8.6, 3, -11], c.white, 1.7);
      glowing(pen, 3, () => star(ctx, 3.6, -14.5, 4.2 + Math.sin(t * 5) * 0.7, c.glow));
      break;
    case "flag": {
      const w = Math.sin(t * 4) * 1.5;
      line(ctx, [0, 5, 0, -19], c.metal, 1.3);
      ctx.beginPath();
      ctx.moveTo(0.4, -19);
      ctx.quadraticCurveTo(6, -21 + w, 12, -18 - w);
      ctx.lineTo(12, -10.5 - w);
      ctx.quadraticCurveTo(6, -13.5 + w, 0.4, -11.5);
      ctx.closePath();
      ctx.fillStyle = c.second;
      ctx.fill();
      break;
    }
    case "balloon": {
      const w = Math.sin(t * 1.6) * 1.6;
      curve(ctx, 0, 0, 3, -8, 2 + w, -15, c.white, 0.5);
      oval(ctx, 2 + w, -23.5, 7.2, 8.6, c.pink);
      poly(ctx, [0.8 + w, -15.4, 3.2 + w, -15.4, 2 + w, -13.6], c.pink);
      gloss(ctx, -0.6 + w, -27, 1.8, 1, -0.6);
      break;
    }
    case "clipboard":
      rrect(ctx, -6.5, -13, 13, 15.5, 1.4, c["metal-dark"]);
      rrect(ctx, -5.2, -11.4, 10.4, 12.6, 0.6, c.white);
      rrect(ctx, -2.6, -14.2, 5.2, 2.8, 0.9, c.metal);
      for (let i = 0; i < 3; i += 1) line(ctx, [-3.2, -7.6 + i * 2.8, 3.2 - i, -7.6 + i * 2.8], c.metal, 0.7);
      break;
    case "popcorn":
      for (const [dx, dy, r] of [
        [-3.6, -10, 2.6],
        [0, -11.6, 3],
        [3.8, -10.2, 2.5],
        [-1.4, -13.6, 2.1],
        [2.4, -13.4, 1.9],
      ] as const)
        disc(ctx, dx, dy, r, r > 2.5 ? c.white : c.gold);
      poly(ctx, [-5.5, 2, -7.2, -10, 7.2, -10, 5.5, 2], c.metal);
      poly(ctx, [-5, 1.5, -6.6, -9.5, 6.6, -9.5, 5, 1.5], c.white);
      for (const dx of [-3.4, 0.9]) poly(ctx, [dx, 1.5, dx - 0.6, -9.5, dx + 2.2, -9.5, dx + 1.8, 1.5], c.second);
      break;
    case "magnifier":
      line(ctx, [-1, 4, 2.6, -5.4], c.ink, 2.2);
      ctx.globalAlpha = 0.3;
      disc(ctx, 5.2, -11, 5.4, c.glow);
      ctx.globalAlpha = 1;
      ring(ctx, 5.2, -11, 5.4, 5.4, c.metal, 1.7);
      gloss(ctx, 3.4, -13, 1.6, 0.6, -0.7);
      break;
    case "pencil":
      ctx.rotate(0.22);
      rrect(ctx, -1.6, -11, 3.2, 14, 0.4, c.gold);
      poly(ctx, [-1.6, -11, 1.6, -11, 0, -15], c.white);
      poly(ctx, [-0.6, -13.5, 0.6, -13.5, 0, -15], c.ink);
      rrect(ctx, -1.6, 3, 3.2, 2.4, 0.8, c.pink);
      break;
    case "coin":
      disc(ctx, 0, -7.5, 6.4, c.gold);
      ring(ctx, 0, -7.5, 4.6, 4.6, c.white, 0.6);
      star(ctx, 0, -7.5, 2.8, c.white);
      gloss(ctx, -2.6, -10.6, 1.6, 0.6, -0.7);
      break;
    case "letter":
      rrect(ctx, -8, -12, 16, 12, 1.6, c.metal);
      rrect(ctx, -7.5, -11.5, 15, 11, 1.2, c.white);
      line(ctx, [-7, -11, 0, -5.4, 7, -11], c.metal, 0.7);
      heart(ctx, 0, -5, 2, c.pink);
      break;
    case "calendar":
      rrect(ctx, -7.3, -14, 14.6, 15, 2, c.metal);
      rrect(ctx, -6.8, -13.5, 13.6, 14, 1.6, c.white);
      rrect(ctx, -6.8, -13.5, 13.6, 4.4, 1.6, c.second);
      for (const dx of [-3.4, 3.4]) line(ctx, [dx, -14.8, dx, -12.2], c.metal, 0.9);
      ctx.fillStyle = c.ink;
      ctx.font = "800 7px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("7", 0, -4);
      break;
    case "flower":
      curve(ctx, 0, 4, -1.6, -5, 1, -11.5, c.glow, 1.1);
      oval(ctx, -2.8, -3, 2.8, 1.3, c.glow, 0.6);
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5 + Math.sin(t * 1.5) * 0.2;
        disc(ctx, 1 + Math.cos(a) * 3.6, -14 + Math.sin(a) * 3.6, 2.8, c.pink);
      }
      disc(ctx, 1, -14, 2.2, c.gold);
      break;
    default:
  }
  ctx.restore();
  // The goo's grip on it.
  disc(ctx, x, y + 1, 3.1, c["main-deep"]);
  line(ctx, [x - 2.4, y + 0.4, x + 1.2, y - 1.6], c["main-dark"], 1.7);
  gloss(ctx, x - 1, y - 0.6, 1, 0.45);
}

function drawNeck(pen: Pen, look: PersonaLook, rig: Rig): void {
  const { ctx, c, t } = pen;
  const { cx } = rig;
  const y = rig.neckY;
  const w = rig.torsoY === null ? rig.hw * 0.74 : 9;
  const band = (stroke: string, lw: number) => curve(ctx, cx - w, y - 2.5, cx, y + 3, cx + w, y - 2.5, stroke, lw);
  switch (look.neck) {
    case "none":
      return;
    case "bowtie":
      poly(ctx, [cx, y + 1, cx - 8, y - 3.4, cx - 8, y + 5.4], c.second);
      poly(ctx, [cx, y + 1, cx + 8, y - 3.4, cx + 8, y + 5.4], c.second);
      disc(ctx, cx, y + 1, 2.2, c["second-light"]);
      return;
    case "tie":
      poly(ctx, [cx - 2.6, y - 1, cx + 2.6, y - 1, cx + 1.6, y + 2.6, cx - 1.6, y + 2.6], c["second-dark"]);
      poly(ctx, [cx - 1.6, y + 2.6, cx + 1.6, y + 2.6, cx + 3.6, y + 12, cx, y + 15.5, cx - 3.6, y + 12], c.second);
      return;
    case "scarf":
      band(c.second, 5.4);
      rrect(ctx, cx + w * 0.42, y - 0.5, 5.4, 12 + Math.sin(t * 2.4) * 0.8, 1.6, c["second-dark"]);
      for (let i = 0; i < 3; i += 1)
        line(
          ctx,
          [
            cx - w * 0.5 + i * w * 0.45,
            y - 2.2 + (i === 1 ? 1.6 : 0.6),
            cx - w * 0.5 + i * w * 0.45,
            y + 2.4 + (i === 1 ? 1.6 : 0.6),
          ],
          c["second-light"],
          0.7,
        );
      return;
    case "collar":
      band(c.ink, 3.6);
      for (let i = -2; i <= 2; i += 1) {
        const u = i / 2.4;
        poly(
          ctx,
          [
            cx + u * w - 1.3,
            y + 2.2 - u * u * 5.2,
            cx + u * w + 1.3,
            y + 2.2 - u * u * 5.2,
            cx + u * w,
            y + 5.6 - u * u * 5.2,
          ],
          c.metal,
        );
      }
      return;
    case "medal":
      line(ctx, [cx - 6, y - 2.5, cx, y + 6.5, cx + 6, y - 2.5], c.second, 2.2);
      disc(ctx, cx, y + 9.5, 4.4, c.gold);
      star(ctx, cx, y + 9.5, 2.6, c.white);
      return;
    case "badge": {
      const bx = cx + w * 0.5;
      poly(ctx, [bx - 4.2, y + 2, bx + 4.2, y + 2, bx + 4.2, y + 7, bx, y + 11, bx - 4.2, y + 7], c.gold);
      star(ctx, bx, y + 6, 2.4, c.white);
      return;
    }
    case "necklace":
      for (let i = -3; i <= 3; i += 1) {
        const u = i / 3;
        disc(ctx, cx + u * w, y + 3 - u * u * 5.5, i === 0 ? 2.3 : 1.5, i === 0 ? c.glow : c.white);
      }
      return;
    case "cape":
      band(c.second, 3);
      disc(ctx, cx, y + 1, 2.4, c.gold);
      return;
  }
}

function drawFeet(pen: Pen, look: PersonaLook, rig: Rig): void {
  const { ctx, c, t } = pen;
  const { cx, bottom } = rig;
  switch (look.feet) {
    case "wheels":
      line(ctx, [cx - 12, GOO_FLOOR - 5.5, cx + 12, GOO_FLOOR - 5.5], c["metal-dark"], 1.6);
      for (const sd of [-1, 1]) {
        const x = cx + sd * 12;
        disc(ctx, x, GOO_FLOOR - 5.5, 5.5, c.ink);
        disc(ctx, x, GOO_FLOOR - 5.5, 2.4, c.metal);
        const a = t * 5;
        line(
          ctx,
          [
            x - Math.cos(a) * 4,
            GOO_FLOOR - 5.5 - Math.sin(a) * 4,
            x + Math.cos(a) * 4,
            GOO_FLOOR - 5.5 + Math.sin(a) * 4,
          ],
          c.metal,
          0.7,
        );
      }
      return;
    case "unicycle": {
      const y = GOO_FLOOR - 6.6;
      ring(ctx, cx, y, 5.6, 5.6, c.ink, 2);
      for (let i = 0; i < 3; i += 1) {
        const a = t * 5 + (i * Math.PI) / 3;
        line(ctx, [cx - Math.cos(a) * 5, y - Math.sin(a) * 5, cx + Math.cos(a) * 5, y + Math.sin(a) * 5], c.metal, 0.5);
      }
      disc(ctx, cx, y, 1.6, c.metal);
      return;
    }
    case "jet":
      flame(pen, cx, bottom + 4, 4.2, 9 + Math.sin(t * 17) * 1.5, 0);
      poly(ctx, [cx - 5, bottom - 1, cx + 5, bottom - 1, cx + 7, bottom + 4.5, cx - 7, bottom + 4.5], c["metal-dark"]);
      rrect(ctx, cx - 7, bottom + 3.2, 14, 1.8, 0.8, c.metal);
      return;
    case "spring": {
      const pts: number[] = [];
      const h = GOO_FLOOR - 3 - bottom + 2;
      for (let i = 0; i <= 6; i += 1)
        pts.push(cx + (i === 0 || i === 6 ? 0 : i % 2 ? 5.5 : -5.5), bottom - 2 + (h * i) / 6);
      line(ctx, pts, c.metal, 1.7);
      rrect(ctx, cx - 8, GOO_FLOOR - 3.4, 16, 3, 1.4, c["metal-dark"]);
      return;
    }
    case "tracks":
      rrect(ctx, cx - 19, GOO_FLOOR - 9.5, 38, 9.5, 4.7, c.ink);
      for (let i = -1; i <= 1; i += 1) disc(ctx, cx + i * 12, GOO_FLOOR - 4.75, 2.9, c.metal);
      ctx.save();
      ctx.setLineDash([1.6, 2.4]);
      ctx.lineDashOffset = -t * 9;
      ctx.beginPath();
      ctx.roundRect(cx - 18.2, GOO_FLOOR - 8.7, 36.4, 7.9, 4);
      ctx.strokeStyle = c["metal-dark"];
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      return;
    case "hover":
      for (let i = 0; i < 3; i += 1) {
        const cycle = t * 0.9 + i / 3;
        const u = cycle - Math.floor(cycle);
        ctx.globalAlpha = (1 - u) * 0.85;
        ring(ctx, cx, bottom + 1 + u * 9, 15 - u * 8, 2.6 - u * 1.2, c.glow, 1.1);
      }
      ctx.globalAlpha = 1;
      return;
    default:
  }
}

/** What floats by the head for a mood: z's asleep, a mark when it wants attention. */
function drawSign(pen: Pen, rig: Rig, pose: Pose): void {
  const { ctx, c, t } = pen;
  const asleep = Math.min(1, Math.max(0, (1 - pose.sy) / 0.3));
  if (asleep > 0.05) {
    ctx.fillStyle = c.glow;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 3; i += 1) {
      const cycle = t * 0.32 + i / 3;
      const u = cycle - Math.floor(cycle);
      ctx.globalAlpha = Math.sin(u * Math.PI) * asleep;
      ctx.font = `800 ${(4 + u * 5).toFixed(2)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText("z", rig.cx + rig.eyeW * 0.6 + u * 11, rig.topY + 4 - u * 20);
    }
    ctx.globalAlpha = 1;
  }
  if (pose.warning > 0.05) {
    const pop = 1 + 0.18 * Math.sin(t * 8);
    ctx.globalAlpha = pose.warning;
    const x = rig.cx + rig.eyeW * 0.95;
    const y = rig.topY - 3;
    glowing(pen, 2, () => {
      rrect(ctx, x - 1.3 * pop, y - 9 * pop, 2.6 * pop, 7.5 * pop, 1.2, c.glow);
      disc(ctx, x, y + 1.6, 1.5 * pop, c.glow);
    });
    ctx.globalAlpha = 1;
  }
}

export function drawFront(pen: Pen, look: PersonaLook, rig: Rig, frame: GooFrame, pose: Pose): void {
  drawFeet(pen, look, rig);
  drawNeck(pen, look, rig);
  drawHat(pen, look, rig);
  if (look.hands === "robot") {
    for (const [hx, hy] of [frame.handL, frame.handR]) {
      disc(pen.ctx, hx, hy, 2.6, pen.c.metal);
      for (const sd of [-1, 1])
        curve(
          pen.ctx,
          hx + sd * 1.6,
          hy + 1,
          hx + sd * 4.4,
          hy + 3.6,
          hx + sd * 1.6,
          hy + 6.4,
          pen.c["metal-dark"],
          1.5,
        );
    }
  }
  drawItem(pen, look, frame.handR[0], frame.handR[1]);
  if (look.kind === "entity") dust(pen, rig, true);
  aura(pen, look, rig, true);
  drawSign(pen, rig, pose);
}
