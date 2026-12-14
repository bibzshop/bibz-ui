// The face living in the goo: eighteen eyes and fourteen mouths in the symbiote's idiom (bright,
// pupil-less shapes with a glow, a dark maw with bone teeth), the four face plates, and what the
// mood does to them (closed, wide, crossed out, chewing…).
import type { Expression } from "../expression";
import type { PersonaLook } from "../types";
import type { Rig } from "./body";
import { curve, disc, gloss, heart, line, oval, type Pen, poly, ring, rrect, star } from "./draw";

interface FaceBox {
  x: number;
  eyeY: number;
  mouthY: number;
  /** Half the distance between the eyes, the eye's radius, the face's scale. */
  dx: number;
  r: number;
  s: number;
}

export function faceBox(rig: Rig, small: boolean): FaceBox {
  const s = rig.s * (small ? 1.25 : 1);
  return {
    x: rig.cx,
    eyeY: rig.faceY - 3.5 * rig.s,
    mouthY: rig.faceY + 9.5 * rig.s,
    dx: Math.min(10.5 * s, rig.eyeW * 0.46),
    r: 5.2 * s,
    s,
  };
}

/** The plate the face sits on. Drawn clipped to the goo. */
export function drawFacePlate(pen: Pen, look: PersonaLook, rig: Rig): void {
  const { ctx, c } = pen;
  const f = faceBox(rig, pen.small);
  const glass = c.ink;
  switch (look.face) {
    case "none":
      return;
    case "visor": {
      const w = f.dx + f.r * 2.1;
      rrect(ctx, f.x - w, f.eyeY - f.r * 1.7, w * 2, f.r * 3.4, f.r * 1.7, c["metal-dark"]);
      rrect(ctx, f.x - w + 1, f.eyeY - f.r * 1.7 + 1, w * 2 - 2, f.r * 3.4 - 2, f.r * 1.5, glass);
      gloss(ctx, f.x - w * 0.55, f.eyeY - f.r * 1.05, w * 0.3, f.r * 0.22, -0.12);
      return;
    }
    case "screen": {
      const w = Math.min(rig.eyeW * 0.8, f.dx + f.r * 2.4);
      const top = f.eyeY - f.r * 2.1;
      const h = f.mouthY + f.r * 1.5 - top;
      rrect(ctx, f.x - w - 1, top - 1, w * 2 + 2, h + 2, 5.5 * f.s, c["metal-dark"]);
      rrect(ctx, f.x - w, top, w * 2, h, 4.5 * f.s, glass);
      gloss(ctx, f.x - w * 0.5, top + 2.4 * f.s, w * 0.32, 0.9 * f.s, -0.1);
      return;
    }
    case "mask": {
      const w = f.dx + f.r * 2;
      ctx.beginPath();
      ctx.moveTo(f.x - w, f.eyeY - f.r * 1.5);
      ctx.quadraticCurveTo(f.x, f.eyeY - f.r * 2.5, f.x + w, f.eyeY - f.r * 1.5);
      ctx.quadraticCurveTo(f.x + w * 1.05, f.eyeY + f.r * 1.5, f.x + w * 0.45, f.eyeY + f.r * 1.7);
      ctx.quadraticCurveTo(f.x, f.eyeY + f.r * 0.5, f.x - w * 0.45, f.eyeY + f.r * 1.7);
      ctx.quadraticCurveTo(f.x - w * 1.05, f.eyeY + f.r * 1.5, f.x - w, f.eyeY - f.r * 1.5);
      ctx.fillStyle = c.white;
      ctx.fill();
      return;
    }
    case "band":
      rrect(ctx, f.x - rig.eyeW * 1.2, f.eyeY - f.r * 1.45, rig.eyeW * 2.4, f.r * 2.9, 1, c.second);
      rrect(ctx, f.x - rig.eyeW * 1.2, f.eyeY - f.r * 1.45, rig.eyeW * 2.4, f.r * 0.5, 0, c["second-light"]);
      return;
  }
}

function eyeShape(pen: Pen, style: PersonaLook["eyes"], r: number, ink: string, pupil: string): void {
  const { ctx, t } = pen;
  switch (style) {
    case "round":
      disc(ctx, 0, 0, r, ink);
      break;
    case "dots":
      disc(ctx, 0, 0, r * 0.48, ink);
      break;
    case "wide":
      oval(ctx, 0, 0, r * 1.35, r * 0.85, ink);
      break;
    case "tall":
      oval(ctx, 0, 0, r * 0.68, r * 1.3, ink);
      break;
    case "big":
      disc(ctx, 0, 0, r * 1.35, ink);
      disc(ctx, r * 0.15, r * 0.15, r * 0.7, pupil);
      disc(ctx, -r * 0.2, -r * 0.3, r * 0.28, ink);
      break;
    case "line":
      line(ctx, [-r * 0.95, 0, r * 0.95, 0], ink, r * 0.5);
      break;
    case "sleepy":
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r, 0.12, Math.PI - 0.12);
      ctx.closePath();
      ctx.fillStyle = ink;
      ctx.fill();
      line(ctx, [-r * 1.15, -r * 0.2, r * 1.15, -r * 0.2], ink, r * 0.3);
      break;
    case "happy":
      curve(ctx, -r, r * 0.4, 0, -r * 1.3, r, r * 0.4, ink, r * 0.5);
      break;
    case "x":
      line(ctx, [-r * 0.8, -r * 0.8, r * 0.8, r * 0.8], ink, r * 0.48);
      line(ctx, [-r * 0.8, r * 0.8, r * 0.8, -r * 0.8], ink, r * 0.48);
      break;
    case "heart":
      heart(ctx, 0, 0, r * 0.95, ink);
      break;
    case "star":
      star(ctx, 0, 0, r * 1.3, ink);
      break;
    case "angry":
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, r * 0.25);
      ctx.lineTo(r * 1.45, -r * 1.15);
      ctx.quadraticCurveTo(r * 1.5, r * 0.75, r * 0.1, r * 0.95);
      ctx.quadraticCurveTo(-r * 0.7, r * 0.9, -r * 1.05, r * 0.25);
      ctx.fillStyle = ink;
      ctx.fill();
      break;
    case "sad":
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.85);
      ctx.lineTo(r * 1.3, r * 0.15);
      ctx.quadraticCurveTo(r * 0.9, r * 1.15, 0, r * 1.05);
      ctx.quadraticCurveTo(-r * 1.1, r * 0.8, -r * 0.95, -r * 0.85);
      ctx.fillStyle = ink;
      ctx.fill();
      break;
    case "spiral": {
      ctx.beginPath();
      for (let i = 0; i <= 40; i += 1) {
        const a = i * 0.36 - t * 3;
        const rr = (i / 40) * r * 1.15;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = r * 0.3;
      ctx.lineCap = "round";
      ctx.stroke();
      break;
    }
    case "dollar":
      disc(ctx, 0, 0, r * 1.15, ink);
      ctx.fillStyle = pupil;
      ctx.font = `800 ${(r * 1.9).toFixed(2)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 0, r * 0.1);
      break;
    case "scan": {
      ctx.save();
      ctx.globalAlpha *= 0.35;
      rrect(ctx, -r * 1.2, -r * 0.8, r * 2.4, r * 1.6, r * 0.35, ink);
      ctx.restore();
      const sweep = Math.sin(t * 3.4) * r * 0.9;
      rrect(ctx, sweep - r * 0.22, -r * 0.8, r * 0.44, r * 1.6, r * 0.2, ink);
      break;
    }
    default:
  }
}

export function drawEyes(pen: Pen, look: PersonaLook, rig: Rig, expr: Expression, blink: number): void {
  const { ctx, c, t, k } = pen;
  const f = faceBox(rig, pen.small);
  const onGlass = look.face === "visor" || look.face === "screen";
  const ink = onGlass ? c.glow : look.face === "mask" ? c.ink : c.white;
  const pupil = look.face === "mask" ? c.white : c.ink;
  const state = expr.eyes;
  const r = f.r * (state === "wide" ? 1.22 : 1);
  const y = f.eyeY - (state === "up" ? 1.6 * f.s : 0);
  const lit = !pen.small && look.face !== "mask";
  const glow = () => {
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = lit ? r * k * 0.9 : 0;
  };
  ctx.save();
  // A socket of shadow so the eyes read on any goo.
  if (!onGlass && look.face !== "mask") {
    ctx.globalAlpha = 0.5;
    for (const sd of [-1, 1]) {
      if (look.eyes === "cyclops" && sd === 1) break;
      const ex = look.eyes === "cyclops" || look.eyes === "visor" ? f.x : f.x + sd * f.dx;
      const wide = look.eyes === "visor" ? f.dx + r * 1.6 : look.eyes === "cyclops" ? r * 2.1 : r * 1.55;
      oval(ctx, ex, y + r * 0.15, wide, look.eyes === "cyclops" ? r * 2.1 : r * 1.5, c["main-deep"]);
    }
    ctx.globalAlpha = 1;
  }
  glow();
  if (state === "closed") {
    for (const sd of [-1, 1]) curve(ctx, f.x + sd * f.dx - r, y, f.x + sd * f.dx, y + r * 0.9, f.x + sd * f.dx + r, y, ink, r * 0.42);
  } else if (state === "x") {
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(f.x + sd * f.dx, y);
      eyeShape(pen, "x", r, ink, pupil);
      ctx.restore();
    }
  } else if (state === "happy" && look.eyes !== "heart" && look.eyes !== "star") {
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(f.x + sd * f.dx, y);
      eyeShape(pen, "happy", r * 1.05, ink, pupil);
      ctx.restore();
    }
  } else if (look.eyes === "visor") {
    const w = f.dx + r * 1.1;
    const h = r * (state === "half" ? 0.55 : 0.95) * blink;
    rrect(ctx, f.x - w, y - h, w * 2, h * 2, r * 0.6, ink);
    ctx.shadowBlur = 0;
    const sweep = f.x + Math.sin(t * 1.6) * w * 0.6;
    rrect(ctx, sweep - r * 0.5, y - h * 0.5, r, h, h * 0.4, onGlass ? c.white : c.glow);
  } else if (look.eyes === "cyclops") {
    ctx.translate(f.x, y);
    ctx.scale(1, blink * (state === "half" ? 0.6 : 1));
    disc(ctx, 0, 0, r * 1.75, ink);
    ctx.shadowBlur = 0;
    disc(ctx, Math.sin(t * 0.9) * r * 0.35, state === "up" ? -r * 0.5 : r * 0.1, r * 0.8, pupil);
    disc(ctx, -r * 0.45, -r * 0.6, r * 0.32, ink);
  } else {
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(f.x + sd * f.dx, y);
      ctx.scale(sd, blink);
      if (state === "half") {
        ctx.beginPath();
        ctx.rect(-r * 2, -r * 0.1, r * 4, r * 2);
        ctx.clip();
      }
      glow();
      eyeShape(pen, look.eyes, r, ink, pupil);
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawMouth(pen: Pen, look: PersonaLook, rig: Rig, expr: Expression): void {
  const { ctx, c, t } = pen;
  const f = faceBox(rig, pen.small);
  const onGlass = look.face === "screen";
  const ink = onGlass ? c.glow : c.white;
  const maw = onGlass ? c.ink : c["main-deep"];
  const x = f.x;
  const y = f.mouthY;
  const w = 7 * f.s;
  const lw = 1.5 * f.s;
  const state = expr.mouth;
  const chew = state === "chew" ? 0.5 + 0.5 * Math.sin(t * 11) : 0;
  const open = state === "open" || state === "o" ? 1 : state === "grin" ? 0.7 : chew;
  if (look.mouth === "none" && state !== "zigzag" && state !== "o" && state !== "chew") return;
  ctx.save();
  if (state === "zigzag" || (look.mouth === "zigzag" && open < 0.3)) {
    const jit = state === "zigzag" ? Math.sin(t * 30) * 0.5 : 0;
    line(ctx, [x - w, y + jit, x - w * 0.5, y - 2 * f.s, x, y + 2 * f.s, x + w * 0.5, y - 2 * f.s, x + w, y - jit], ink, lw);
  } else if (state === "small") {
    line(ctx, [x - w * 0.28, y, x + w * 0.28, y], ink, lw);
  } else if (state === "o" && look.mouth !== "teeth" && look.mouth !== "fang" && look.mouth !== "grill") {
    oval(ctx, x, y + 0.5 * f.s, w * 0.42, w * 0.55, ink);
    oval(ctx, x, y + 0.5 * f.s, w * 0.42 - lw * 0.8, w * 0.55 - lw * 0.8, maw);
  } else {
    switch (look.mouth) {
      case "none":
        oval(ctx, x, y, w * 0.4, w * 0.3 * (0.4 + chew), ink);
        break;
      case "smile":
        if (open > 0.3) {
          ctx.beginPath();
          ctx.moveTo(x - w, y - 1 * f.s);
          ctx.quadraticCurveTo(x, y + (2 + open * 7) * f.s, x + w, y - 1 * f.s);
          ctx.closePath();
          ctx.fillStyle = maw;
          ctx.fill();
          ctx.strokeStyle = ink;
          ctx.lineWidth = lw;
          ctx.lineJoin = "round";
          ctx.stroke();
        } else curve(ctx, x - w, y - 1 * f.s, x, y + 4.5 * f.s, x + w, y - 1 * f.s, ink, lw);
        break;
      case "small":
        curve(ctx, x - w * 0.4, y, x, y + (1.6 + open * 3) * f.s, x + w * 0.4, y, ink, lw);
        break;
      case "flat":
        line(ctx, [x - w * 0.8, y + 0.5 * f.s, x + w * 0.8, y + 0.5 * f.s], ink, lw);
        break;
      case "o":
        oval(ctx, x, y + 0.5 * f.s, w * 0.42, w * (0.5 + open * 0.2), ink);
        oval(ctx, x, y + 0.5 * f.s, w * 0.42 - lw * 0.8, w * (0.5 + open * 0.2) - lw * 0.8, maw);
        break;
      case "grin":
        ctx.beginPath();
        ctx.moveTo(x - w * 1.2, y - 1.5 * f.s);
        ctx.quadraticCurveTo(x, y + (7 + open * 3) * f.s, x + w * 1.2, y - 1.5 * f.s);
        ctx.quadraticCurveTo(x, y + 1.5 * f.s, x - w * 1.2, y - 1.5 * f.s);
        ctx.fillStyle = ink;
        ctx.fill();
        for (let i = -2; i <= 2; i += 1) line(ctx, [x + i * w * 0.36, y, x + i * w * 0.34, y + 4 * f.s], maw, lw * 0.4);
        break;
      case "teeth": {
        // The symbiote's maw: a dark crescent bristling with long bone teeth.
        const gape = (5.5 + open * 4) * f.s;
        ctx.beginPath();
        ctx.moveTo(x - w * 1.75, y - 3 * f.s);
        ctx.quadraticCurveTo(x, y + gape * 1.7, x + w * 1.75, y - 3 * f.s);
        ctx.quadraticCurveTo(x, y + 2.2 * f.s, x - w * 1.75, y - 3 * f.s);
        ctx.fillStyle = maw;
        ctx.fill();
        ctx.save();
        ctx.clip();
        if (open > 0.4) oval(ctx, x, y + gape * 0.95, w * 0.7, gape * 0.4, c.pink);
        ctx.restore();
        for (let i = -4; i <= 4; i += 1) {
          const u = i / 4.6;
          const tx = x + u * w * 1.6;
          const arc = 1 - u * u;
          const topY = y - 3 * f.s + arc * 3.9 * f.s;
          const lowY = y - 3 * f.s + arc * (gape * 0.86 + 2.4 * f.s);
          const tw = w * 0.17;
          const len = (1.6 + arc * 2.2) * f.s;
          poly(ctx, [tx - tw, topY - 0.3, tx + tw, topY - 0.3, tx + tw * 0.2, topY + len], ink);
          if (i % 2 !== 0) poly(ctx, [tx - tw, lowY, tx + tw, lowY, tx, lowY - len * 0.8], ink);
        }
        break;
      }
      case "cat":
        curve(ctx, x - w * 0.9, y - 0.5 * f.s, x - w * 0.45, y + 3.6 * f.s, x, y, ink, lw);
        curve(ctx, x, y, x + w * 0.45, y + 3.6 * f.s, x + w * 0.9, y - 0.5 * f.s, ink, lw);
        break;
      case "fang":
        curve(ctx, x - w, y - 1 * f.s, x, y + 4 * f.s, x + w, y - 1 * f.s, ink, lw);
        for (const sd of [-1, 1]) {
          poly(ctx, [x + sd * w * 0.72, y + 0.2 * f.s, x + sd * w * 0.3, y + 1.9 * f.s, x + sd * w * 0.52, y + (5.6 + open * 2) * f.s], ink);
        }
        break;
      case "grill":
        rrect(ctx, x - w, y - 2 * f.s, w * 2, (4.6 + open * 2) * f.s, 1.6 * f.s, ink);
        for (let i = -2; i <= 2; i += 1) line(ctx, [x + i * w * 0.36, y - 1.2 * f.s, x + i * w * 0.36, y + (1.8 + open * 2) * f.s], maw, lw * 0.55);
        break;
      case "tongue":
        curve(ctx, x - w, y - 1 * f.s, x, y + 4 * f.s, x + w, y - 1 * f.s, ink, lw);
        ctx.beginPath();
        ctx.roundRect(x - w * 0.1, y + 1.2 * f.s, w * 0.62, (5 + Math.sin(t * 2.4) * 0.8 + open * 2) * f.s, w * 0.3);
        ctx.fillStyle = c.pink;
        ctx.fill();
        line(ctx, [x + w * 0.21, y + 2 * f.s, x + w * 0.21, y + 4.4 * f.s], c["main-deep"], lw * 0.35);
        break;
      case "mustache":
        for (const sd of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, y - 1.6 * f.s);
          ctx.quadraticCurveTo(x + sd * w * 0.9, y - 3.4 * f.s, x + sd * w * 1.5, y + 0.6 * f.s);
          ctx.quadraticCurveTo(x + sd * w * 0.8, y + 1.6 * f.s, x, y + 0.6 * f.s);
          ctx.fillStyle = c.second;
          ctx.fill();
        }
        curve(ctx, x - w * 0.4, y + 2.6 * f.s, x, y + (3.8 + open * 2) * f.s, x + w * 0.4, y + 2.6 * f.s, ink, lw * 0.8);
        break;
      case "pout":
        curve(ctx, x - w * 0.55, y + 2.4 * f.s, x, y - 1.6 * f.s, x + w * 0.55, y + 2.4 * f.s, ink, lw);
        break;
      default:
    }
  }
  ctx.restore();
}

/** Glasses, patches and marks worn on the face. */
export function drawFaceAcc(pen: Pen, look: PersonaLook, rig: Rig): void {
  const { ctx, c } = pen;
  const f = faceBox(rig, pen.small);
  const y = f.eyeY;
  const r = f.r * 1.5;
  switch (look.faceAcc) {
    case "none":
      return;
    case "glasses":
      for (const sd of [-1, 1]) ring(ctx, f.x + sd * f.dx, y, r, r, c.gold, 1.2 * f.s);
      line(ctx, [f.x - f.dx + r, y, f.x + f.dx - r, y], c.gold, 1.2 * f.s);
      for (const sd of [-1, 1]) line(ctx, [f.x + sd * (f.dx + r), y, f.x + sd * rig.eyeW * 0.98, y - 1], c.gold, 1 * f.s);
      return;
    case "sunglasses":
      line(ctx, [f.x - rig.eyeW * 0.98, y - r * 0.5, f.x + rig.eyeW * 0.98, y - r * 0.5], c.ink, 1.3 * f.s);
      for (const sd of [-1, 1]) {
        rrect(ctx, f.x + sd * f.dx - r * 1.05, y - r * 0.75, r * 2.1, r * 1.6, r * 0.55, c.ink);
        gloss(ctx, f.x + sd * f.dx - r * 0.35, y - r * 0.3, r * 0.42, r * 0.14, -0.5);
      }
      return;
    case "monocle":
      ring(ctx, f.x + f.dx, y, r * 1.05, r * 1.05, c.gold, 1.3 * f.s);
      gloss(ctx, f.x + f.dx - r * 0.4, y - r * 0.4, r * 0.3, r * 0.1, -0.6);
      curve(ctx, f.x + f.dx + r * 0.6, y + r * 0.85, f.x + f.dx + r * 1.5, y + r * 3, f.x + f.dx + r * 0.9, y + r * 4.2, c.gold, 0.6 * f.s);
      return;
    case "eyepatch":
      line(ctx, [f.x - rig.eyeW * 0.95, y - r * 1.2, f.x + rig.eyeW * 0.95, y - r * 0.2], c.ink, 1.1 * f.s);
      oval(ctx, f.x - f.dx, y, r * 1.1, r * 1.05, c.ink);
      gloss(ctx, f.x - f.dx - r * 0.3, y - r * 0.4, r * 0.3, r * 0.1, -0.5);
      return;
    case "blush":
      ctx.save();
      ctx.globalAlpha = 0.6;
      for (const sd of [-1, 1]) oval(ctx, f.x + sd * (f.dx + r * 0.75), y + r * 1.25, r * 0.72, r * 0.4, c.pink);
      ctx.restore();
      return;
    case "freckles":
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          disc(ctx, f.x + sd * (f.dx + r * (0.2 + i * 0.42)), y + r * (1.1 + (i % 2) * 0.35), 0.62 * f.s, c["main-light"]);
        }
      }
      return;
    case "bandaid":
      ctx.save();
      ctx.translate(f.x + f.dx + r * 0.5, y + r * 1.35);
      ctx.rotate(-0.5);
      rrect(ctx, -r * 0.95, -r * 0.36, r * 1.9, r * 0.72, r * 0.36, c["second-light"]);
      rrect(ctx, -r * 0.3, -r * 0.36, r * 0.6, r * 0.72, 0, c.white);
      ctx.restore();
      return;
    case "goggles":
      line(ctx, [f.x - rig.eyeW, y, f.x + rig.eyeW, y], c.second, 2.6 * f.s);
      for (const sd of [-1, 1]) {
        disc(ctx, f.x + sd * f.dx, y, r * 1.2, c.metal);
        disc(ctx, f.x + sd * f.dx, y, r * 0.92, c.ink);
        ctx.save();
        ctx.globalAlpha = 0.35;
        disc(ctx, f.x + sd * f.dx, y, r * 0.92, c.glow);
        ctx.restore();
        gloss(ctx, f.x + sd * f.dx - r * 0.35, y - r * 0.4, r * 0.34, r * 0.12, -0.6);
      }
      return;
  }
}
