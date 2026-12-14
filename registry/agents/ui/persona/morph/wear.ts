import type { PersonaLook } from "../types";
import type { GooFrame, Rig } from "./body";
import { oval, type Pen } from "./draw";
import { FLOOR, type Pose } from "./pose";

export function drawShadow(pen: Pen, rig: Rig, lift: number, spread: number): void {
  const { ctx } = pen;
  const fade = 1 / (1 + lift * 0.09);
  const rx = rig.hw * 1.05 * spread * (0.6 + 0.4 * fade);
  const g = ctx.createRadialGradient(rig.cx, 0, 0, rig.cx, 0, rx);
  g.addColorStop(0, `rgb(0 0 0 / ${(0.34 * fade).toFixed(3)})`);
  g.addColorStop(0.6, `rgb(0 0 0 / ${(0.14 * fade).toFixed(3)})`);
  g.addColorStop(1, "rgb(0 0 0 / 0)");
  ctx.save();
  ctx.translate(0, FLOOR - 0.5);
  ctx.scale(1, 0.16);
  ctx.fillStyle = g;
  ctx.fillRect(rig.cx - rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}
export function drawBehind(pen: Pen, look: PersonaLook, rig: Rig, frame: GooFrame): void {
  for (let i = 0; i < frame.behind.length; i += 3) oval(pen.ctx, frame.behind[i] as number, frame.behind[i + 1] as number, frame.behind[i + 2] as number, frame.behind[i + 2] as number, pen.c["main-dark"]);
}
export function drawAtop(pen: Pen, look: PersonaLook, rig: Rig): void {}
export function drawFront(pen: Pen, look: PersonaLook, rig: Rig, frame: GooFrame, pose: Pose): void {}
