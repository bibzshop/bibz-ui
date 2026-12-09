// One mascot's controller: a canvas, its observers and its slot in the shared loop. It draws only
// when the mascot is in view (IntersectionObserver), the tab is visible (the shared loop) and
// motion is allowed; frozen or without motion: one frame, no loop.
// Copied from Maestro (packages/ui/src/bot/controller.ts), Leo's own code.
import {
  BOT_FPS,
  BOT_HOME_X,
  BOT_MAX_DPR,
  BOT_SEED_PERIOD,
  BOT_SEED_STEP,
  BOT_TRANSITION,
  REDUCED_MOTION_QUERY,
} from "./constants";
import { type BotContext, drawBotImage } from "./draw";
import { bEase } from "./grid";
import { type BotMotion, readBotMotion } from "./motion";
import { type BotColors, type BotPalette, readBotPalette } from "./palette";
import { gazeToward, trackPointer } from "./pointer";
import {
  type BotFraming,
  type BotImage,
  botFrameSize,
  dissolveBotImages,
  framingBox,
  moodShift,
  renderBotFrame,
  renderFrozenBot,
} from "./raster";
import type { BotRender } from "./render-style";
import { botScheduler } from "./scheduler";
import { watchTheme } from "./theme";
import { BOT_PART_NAMES, type BotLook, type BotMood, type BotWorkMode } from "./types";

export interface BotControllerProps {
  look: BotLook;
  mood: BotMood;
  work: BotWorkMode;
  /** Head height in CSS px. */
  size: number;
  framing: BotFraming;
  /** `true` or a time: one frame, no loop. */
  frozen: boolean | number | undefined;
  seed: number;
  background: boolean;
  /** CSS colours that win over the theme. */
  colors?: Partial<BotColors> | undefined;
  /** How the grid is painted (default `dots`). */
  render?: BotRender | undefined;
}

/** Wanted frames per second (0 in the background: still). */
export function botFps(input: { mood: BotMood; framing: BotFraming; focused: boolean; motion: BotMotion }): number {
  if (input.motion === "reduced") return BOT_FPS.reduced;
  let fps: number = BOT_FPS.rest;
  switch (input.mood) {
    case "celebrating":
    case "eating":
    case "error":
      fps = BOT_FPS.lively;
      break;
    case "working":
    case "attention":
    case "listening":
      fps = BOT_FPS.busy;
      break;
    case "sleeping":
      fps = BOT_FPS.sleeping;
      break;
    case "idle":
      fps = BOT_FPS.rest;
      break;
  }
  // A head-only avatar, idle or asleep, only breathes and blinks.
  if (input.framing === "head" && (input.mood === "idle" || input.mood === "sleeping")) {
    fps = Math.min(fps, BOT_FPS.avatarRest);
  }
  return input.focused ? fps : BOT_FPS.background;
}

function colorsKey(colors: Partial<BotColors> | undefined): string {
  return colors ? Object.entries(colors).join(";") : "";
}

function lookKey(look: BotLook): string {
  return `${BOT_PART_NAMES.map((n) => look[n]).join("/")}/${look.color}`;
}

interface Stage {
  mood: BotMood;
  work: BotWorkMode;
  /** Mood start (loop clock); null until a frame is drawn. */
  since: number | null;
}

export class BotController {
  /** Frames drawn (measurement and tests). */
  drawCount = 0;
  private props: BotControllerProps | null = null;
  private key = "";
  private readonly ctx: BotContext | null;
  private palette: BotPalette | null = null;
  private motion: BotMotion = "full";
  private inView: boolean;
  private registered = false;
  private stopPointer: (() => void) | null = null;
  private stage: Stage | null = null;
  private previous: (Stage & { until: number }) | null = null;
  private dpr = 1;
  private disposed = false;
  private readonly io: IntersectionObserver | null;
  private readonly media: MediaQueryList | null;
  private readonly stopTheme: () => void;

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d") as BotContext | null;
    // No observer (old engines, tests): assume in view.
    this.inView = typeof IntersectionObserver === "undefined";
    this.io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            const last = entries[entries.length - 1];
            if (last) this.setInView(last.isIntersecting);
          });
    this.io?.observe(canvas);
    this.media =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia(REDUCED_MOTION_QUERY)
        : null;
    this.media?.addEventListener("change", this.onEnvironment);
    this.stopTheme = watchTheme(this.onTheme);
    this.motion = readBotMotion(canvas);
  }

  /** True while this mascot is registered in the shared loop. */
  get animating(): boolean {
    return this.registered;
  }

  private sleepingSince: number | null = null;

  update(next: BotControllerProps): void {
    if (this.disposed) return;
    const prev = this.props;
    const key = `${lookKey(next.look)}|${next.mood}|${next.work}|${next.size}|${next.framing}|${String(next.frozen)}|${next.seed}|${next.background}|${colorsKey(next.colors)}|${next.render ?? "dots"}`;
    if (prev && key === this.key) return;
    const colorChanged =
      !prev || prev.look.color !== next.look.color || colorsKey(prev.colors) !== colorsKey(next.colors);
    this.props = next;
    this.key = key;
    if (colorChanged) this.palette = null;
    this.resize();
    // Mood change: the old one dissolves into the new one (animated only).
    const stage = this.stage;
    if (stage && (stage.mood !== next.mood || (next.mood === "working" && stage.work !== next.work))) {
      this.previous = this.motion === "full" && stage.since !== null ? { ...stage, until: Number.NaN } : null;
      this.stage = { mood: next.mood, work: next.work, since: null };
    } else if (!stage) {
      this.stage = { mood: next.mood, work: next.work, since: null };
    }
    this.sync();
  }

  dispose(): void {
    this.disposed = true;
    this.unregister();
    this.io?.disconnect();
    this.media?.removeEventListener("change", this.onEnvironment);
    this.stopTheme();
  }

  private readonly onTheme = (): void => {
    // The theme changed: re-read the tints once, then redraw.
    this.palette = null;
    this.motion = readBotMotion(this.canvas);
    this.sync();
  };

  private readonly onEnvironment = (): void => {
    this.motion = readBotMotion(this.canvas);
    this.sync();
  };

  private setInView(v: boolean): void {
    if (v === this.inView) return;
    this.inView = v;
    this.sync();
  }

  private get isStatic(): boolean {
    const p = this.props;
    return !p || (p.frozen !== undefined && p.frozen !== false) || this.motion === "none";
  }

  /** Registers in or leaves the loop; draws one still frame when there is no loop. */
  private sync(): void {
    if (this.disposed || !this.props) return;
    // A still frame costs one draw: paint it even off screen, so it is there when scrolled to.
    if (this.isStatic) {
      this.unregister();
      this.paintStatic();
      return;
    }
    if (!this.inView) {
      this.unregister();
      return;
    }
    this.register();
    // One frame now: the mascot is not blank until the next loop turn.
    this.paint(performance.now());
    // A change (mood, size…) can wake the mascot from its sleeping still frame.
    this.sleepingSince = null;
    botScheduler.wake();
  }

  private register(): void {
    if (this.registered) return;
    this.registered = true;
    if (this.props?.framing === "stage") this.stopPointer = trackPointer();
    botScheduler.add(this, {
      fps: (focused) => {
        const mood = this.props?.mood ?? "idle";
        // Asleep for a few seconds: still frame, the loop no longer wakes for it.
        if (mood !== "sleeping") this.sleepingSince = null;
        else if (this.sleepingSince === null) this.sleepingSince = performance.now();
        else if (performance.now() - this.sleepingSince > BOT_FPS.sleepingFreezeAfter * 1000) {
          return 0;
        }
        return botFps({
          mood,
          framing: this.props?.framing ?? "head",
          focused,
          motion: this.motion,
        });
      },
      draw: (now) => this.paint(now),
    });
  }

  private unregister(): void {
    if (!this.registered) return;
    this.registered = false;
    this.stopPointer?.();
    this.stopPointer = null;
    botScheduler.remove(this);
  }

  private resize(): void {
    const p = this.props;
    if (!p) return;
    const { width, height } = botFrameSize(p.size, p.framing);
    const dpr = Math.min(window.devicePixelRatio || 1, BOT_MAX_DPR);
    this.dpr = dpr;
    // Display size on the element (CSS px), drawing size at the screen's density.
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
  }

  private currentPalette(): BotPalette {
    const p = this.palette ?? readBotPalette(this.canvas, this.props?.look.color ?? "accent", this.props?.colors);
    this.palette = p;
    return p;
  }

  /** `now` (ms): the render's own life (flicker, ripple); absent or without full motion: still. */
  private present(image: BotImage, shift?: { warn: number; alarm: number }, now?: number): void {
    const p = this.props;
    if (!p || !this.ctx) return;
    const { width, height } = botFrameSize(p.size, p.framing);
    (this.ctx as CanvasRenderingContext2D).setTransform?.(this.dpr, 0, 0, this.dpr, 0, 0);
    drawBotImage(this.ctx, image, {
      width,
      height,
      palette: this.currentPalette(),
      shape: p.look.dots,
      background: p.background,
      render: p.render ?? "dots",
      seed: p.seed,
      dpr: this.dpr,
      ...(now !== undefined && this.motion === "full" ? { t: now / 1000 } : {}),
      ...(shift ? { shift } : {}),
    });
    this.drawCount += 1;
  }

  /** A still frame: the mood's telling instant, or the given time; no motion, no tic. */
  private paintStatic(): void {
    const p = this.props;
    if (!p) return;
    const frozen: true | number = typeof p.frozen === "number" ? p.frozen : true;
    this.present(
      renderFrozenBot({
        look: p.look,
        mood: p.mood,
        work: p.work,
        seed: p.seed,
        framing: p.framing,
        frozen,
        tic: p.frozen !== undefined && p.frozen !== false,
      }),
    );
  }

  /** A loop frame (`now`: requestAnimationFrame clock, in ms). */
  private paint(now: number): void {
    const p = this.props;
    const stage = this.stage;
    if (!p || !stage) return;
    stage.since ??= now;
    const reduced = this.motion === "reduced";
    const tic = !reduced;
    const gaze =
      p.framing === "stage"
        ? gazeToward(
            this.canvas.getBoundingClientRect(),
            (BOT_HOME_X - framingBox("stage").firstCol + 0.5) / framingBox("stage").colCount,
            now,
          )
        : null;
    const image = this.frame(p.mood, p.work, stage.since, now, p, gaze, tic);
    const prev = this.previous;
    if (prev && !reduced) {
      if (Number.isNaN(prev.until)) prev.until = now + BOT_TRANSITION * 1000;
      const k = 1 - (prev.until - now) / (BOT_TRANSITION * 1000);
      if (k < 1) {
        const old = this.frame(prev.mood, prev.work, prev.since ?? now, now, p, gaze, tic);
        const a = moodShift(prev.mood);
        const b = moodShift(p.mood);
        const e = bEase(k);
        this.present(
          dissolveBotImages(old, image, e),
          { warn: a.warn + (b.warn - a.warn) * e, alarm: a.alarm + (b.alarm - a.alarm) * e },
          now,
        );
        return;
      }
      this.previous = null;
    }
    this.present(image, undefined, now);
  }

  private frame(
    mood: BotMood,
    work: BotWorkMode,
    since: number,
    now: number,
    p: BotControllerProps,
    gaze: { x: number; y: number } | null,
    tic: boolean,
  ): BotImage {
    const t = now / 1000;
    const input = { look: p.look, mood, work, seed: p.seed, framing: p.framing, tic, gaze, t };
    // Head only: the mood loops on the clock offset by the seed.
    if (p.framing === "head") return renderBotFrame(input);
    // Stage: local time starts at the mood's start.
    return renderBotFrame({
      ...input,
      t: t + (p.seed % BOT_SEED_PERIOD) * BOT_SEED_STEP,
      local: Math.max(0, (now - since) / 1000),
    });
  }
}
