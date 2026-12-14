// One frame of the morph design: ease the pose, rebuild the field, shade it on a small grid, scale
// it up smoothly, and draw the hard parts under, on (clipped to the goo) and over it. Grids and
// working canvases are shared by every persona of the same size.
import type { Expression } from "../expression";
import type { PersonaPaletteName, PersonaRgb } from "../palette";
import type { PersonaLook } from "../types";
import { buildGoo, morphRig, type Rig } from "./morph-body";
import type { Inks, Pen } from "./morph-draw";
import { drawGooEyes, drawFaceAcc, drawFacePlate, drawGooMouth } from "./morph-face";
import { evalField, Goo, type View } from "./morph-field";
import { easePose, GOO_FLOOR, type Pose, poseWarp } from "./morph-pose";
import { type GooPaint, type Rgb, shadeGoo } from "./morph-shade";
import { drawAtop, drawBehind, drawFront, drawGooShadow } from "./morph-wear";

/** The colours the design reads from the page: the persona's palette and the three mood tints. */
export interface MorphColors {
  palette: Record<PersonaPaletteName, PersonaRgb>;
  warning: PersonaRgb;
  destructive: PersonaRgb;
  info: PersonaRgb;
}

interface Grid {
  n: number;
  dist: Float32Array;
  mat: Float32Array;
  thick: Float32Array;
  height: Float32Array;
  image: ImageData;
  stage: HTMLCanvasElement;
  sctx: CanvasRenderingContext2D;
}

const grids = new Map<number, Grid | null>();
const layers = new Map<number, CanvasRenderingContext2D | null>();
const goo = new Goo();

function gridOf(n: number): Grid | null {
  let grid = grids.get(n);
  if (grid === undefined) {
    const stage = document.createElement("canvas");
    stage.width = n;
    stage.height = n;
    const sctx = stage.getContext("2d");
    grid = sctx
      ? {
          n,
          dist: new Float32Array(n * n),
          mat: new Float32Array(n * n),
          thick: new Float32Array(n * n),
          height: new Float32Array(n * n),
          image: sctx.createImageData(n, n),
          stage,
          sctx,
        }
      : null;
    grids.set(n, grid);
  }
  return grid;
}

function layerOf(px: number): CanvasRenderingContext2D | null {
  let layer = layers.get(px);
  if (layer === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = px;
    layer = canvas.getContext("2d");
    layers.set(px, layer);
  }
  return layer;
}

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const scale = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const unit = (c: PersonaRgb): Rgb => [c[0] / 255, c[1] / 255, c[2] / 255];
const luma = (c: Rgb) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
/** The colour, darkened until it is no lighter than `max`: the goo stays dark whatever the accent. */
const capped = (c: Rgb, max: number): Rgb => (luma(c) > max ? scale(c, max / luma(c)) : c);
const css = (c: Rgb) => `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)})`;

const TINTED: readonly PersonaPaletteName[] = ["main", "main-light", "main-dark", "main-deep"];

export interface MorphPainter {
  /** Paints the frame at `t` seconds, easing towards `target` over `dt` seconds (0: jump to it). */
  paint(ctx: CanvasRenderingContext2D, px: number, t: number, target: Pose, expr: Expression, dt: number): void;
}

export function createMorph(
  look: PersonaLook,
  size: number,
  framing: "full" | "head",
  colors: MorphColors,
): MorphPainter {
  const rig = morphRig(look);
  const small = size < 64;
  const n = Math.max(40, Math.min(192, Math.round((size * 0.9) / 8) * 8));
  const view = viewOf(rig, framing);
  let pose: Pose | null = null;

  return {
    paint(ctx, px, t, target, expr, dt) {
      const grid = gridOf(n);
      const lctx = layerOf(px);
      if (!grid || !lctx) return;
      if (!pose || dt <= 0) pose = { ...target };
      else easePose(pose, target, 1 - Math.exp(-dt * 5));

      // The mood's tint, mixed into the main colour as the stylesheet does for the other designs.
      const tint = (c: Rgb): Rgb => {
        const p = pose as Pose;
        return mix(
          mix(mix(c, unit(colors.warning), 0.36 * p.warning), unit(colors.destructive), 0.55 * p.destructive),
          unit(colors.info),
          0.3 * p.info,
        );
      };
      const rgb = {} as Record<PersonaPaletteName, Rgb>;
      const inks = {} as Inks;
      for (const name of Object.keys(colors.palette) as PersonaPaletteName[]) {
        const c = unit(colors.palette[name]);
        rgb[name] = TINTED.includes(name) ? tint(c) : c;
        inks[name] = css(rgb[name]);
      }
      const alarm = Math.max(pose.warning, pose.destructive, pose.info * 0.6);
      const alarmColor =
        pose.destructive > pose.warning ? colors.destructive : pose.warning > 0.01 ? colors.warning : colors.info;
      const rim = mix(rgb.glow, unit(alarmColor), alarm * 0.75);

      const { forward, warp, lift } = poseWarp(pose, t, rig.cx, rig.hover);
      warp.cy = rig.cy;
      if (look.kind === "robot") warp.wobble *= 0.45;
      if (look.aura === "glitch") warp.glitch = Math.max(warp.glitch, 0.45);
      const frame = buildGoo(goo, look, rig, pose, warp, lift, t, !small);
      evalField(goo, n, view, warp, grid.dist, grid.mat, grid.thick);

      const entity = look.kind === "entity";
      const depth = look.tone === "light" ? 0.28 : look.tone === "dark" ? 0.08 : 0.12;
      const paint: GooPaint = {
        base: capped(
          entity ? scale(rgb["main-deep"], 0.45) : mix(scale(rgb["main-deep"], 0.7), rgb["main-dark"], 0.2),
          depth,
        ),
        sub: capped(
          look.kind === "orb" ? mix(rgb.main, rgb.glow, 0.45) : mix(rgb.main, rgb["main-light"], 0.25),
          depth * 4.5,
        ),
        second: scale(rgb.second, 0.82),
        rim: scale(rim, look.kind === "spirit" ? 0.8 : 0.62),
        spec: rgb.white,
        nebulaA: mix(rgb.main, rgb["main-light"], 0.5),
        nebulaB: rgb["second-light"],
        nebulaC: rgb.glow,
        nebula: entity ? 0.8 : look.kind === "orb" ? 0.3 : 0,
        alpha: look.kind === "spirit" ? 0.68 : 1,
        fadeY: rig.bottom - 6 - lift,
        fadeH: rig.wisp ? 26 : 0,
        pattern:
          look.pattern === "stripes" ||
          look.pattern === "spots" ||
          look.pattern === "belly" ||
          look.pattern === "checker"
            ? look.pattern
            : "plain",
        px: rig.cx,
        py: (entity ? rig.cy : rig.chestY - (rig.torsoY === null ? rig.chestR * 0.2 : 0)) - lift,
        pr: rig.chestR,
        ripple: pose.ripple * (look.kind === "robot" ? 0.5 : 1) * (small ? 0.5 : 1),
        t,
      };
      shadeGoo(n, view, grid.dist, grid.mat, grid.thick, grid.height, grid.image.data, paint);
      grid.sctx.putImageData(grid.image, 0, 0);

      const k = px / view.s;
      const pen: Pen = { ctx: lctx, c: inks, t, k, small };
      const place = (c: CanvasRenderingContext2D, posed: boolean) => {
        c.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
        if (posed) c.transform(...forward);
      };

      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.globalCompositeOperation = "source-over";
      lctx.clearRect(0, 0, px, px);
      lctx.imageSmoothingEnabled = true;
      lctx.imageSmoothingQuality = "high";
      lctx.drawImage(grid.stage, 0, 0, px, px);
      lctx.globalCompositeOperation = "source-atop";
      place(lctx, true);
      drawAtop(pen, look, rig);
      drawFacePlate(pen, look, rig);

      pen.ctx = ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, px, px);
      place(ctx, false);
      drawGooShadow(pen, rig, lift, pose.sx);
      place(ctx, true);
      drawBehind(pen, look, rig, frame);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(lctx.canvas, 0, 0);
      place(ctx, true);
      const blink = expr.blink && (t * 0.23 + 0.31) % 1 < 0.03 ? 0.12 : 1;
      if (look.faceAcc === "goggles") drawFaceAcc(pen, look, rig);
      drawGooEyes(pen, look, rig, expr, blink);
      drawGooMouth(pen, look, rig, expr);
      if (look.faceAcc !== "goggles") drawFaceAcc(pen, look, rig);
      drawFront(pen, look, rig, frame, pose);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}

/** The square of the scene a framing shows: everything, or the head. */
function viewOf(rig: Rig, framing: "full" | "head"): View {
  if (framing === "full") return { x: 5, y: 3, s: 110 };
  const s = Math.max(rig.hw, rig.hh) * 2 + 12;
  const y = Math.min(rig.cy - rig.hover - s / 2, GOO_FLOOR + 4 - s);
  return { x: rig.cx - s / 2, y, s };
}
