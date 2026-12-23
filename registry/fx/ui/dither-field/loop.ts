/**
 * The render loop: everything that decides WHEN to draw. Its frames come from
 * the page's one loop (`fx-core/frames.ts`); hidden tab or element off-screen, it
 * leaves that loop rather than idling in it. It is not a `createFrameLoop`: the
 * cadence changes while it runs, and it freezes after a calm.
 */
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { onFrame } from "@/registry/fx/lib/fx-core/frames";
import { watchPageVisibility, watchVisible } from "@/registry/fx/lib/fx-core/liveness";
import type { DitherBackend, DitherFrame } from "./backend";

export interface LoopConfig {
  /** Draw at all (enabled, motion allowed or frozen, gain > 0). Otherwise: cleared. */
  active: boolean;
  /** Animate (loop) or draw one still frame. */
  animated: boolean;
  /** Target frames per second when animating. */
  fps: number;
  /**
   * Calm: after this many seconds of animation without a configuration change,
   * one last frame is drawn and the loop stops (0 fps). `null`: never. Any new
   * configuration (activity, attention, focus) restarts it.
   */
  calmAfter?: number | null;
}

export interface LoopHooks {
  /** Builds the frame for clock `time`; `dt` in seconds since the previous one. */
  frame(time: number, dt: number): DitherFrame;
  /** This canvas's device-pixel-ratio cap (default `T.maxDpr`). */
  maxDpr?: number;
}

/** One canvas's controller: size, visibility, loop or single draw. */
export class DitherLoop {
  private config: LoopConfig = {
    active: false,
    animated: false,
    fps: T.fpsActive,
    calmAfter: null,
  };
  private calmElapsed = 0;
  private settled = false;
  private stopFrames: (() => void) | null = null;
  private clock: number = T.frozenTime;
  private lastTick: number | null = null;
  private width = 0;
  private height = 0;
  private dirty = false;
  private cleared = true;
  private inView = true;
  private resizeObserver: ResizeObserver | null = null;
  private readonly unwatch: (() => void)[];
  private disposed = false;
  private readonly backend: DitherBackend;
  private readonly hooks: LoopHooks;

  constructor(canvas: HTMLCanvasElement, backend: DitherBackend, hooks: LoopHooks) {
    this.backend = backend;
    this.hooks = hooks;
    this.unwatch = [
      watchPageVisibility(() => this.sync()),
      watchVisible(canvas, (visible) => {
        this.inView = visible;
        this.sync();
      }),
    ];
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver((entries) => {
        const last = entries[entries.length - 1];
        if (last) this.setSize(last.contentRect.width, last.contentRect.height);
      });
      this.resizeObserver.observe(canvas);
    }
    const box = canvas.getBoundingClientRect();
    this.setSize(box.width, box.height);
  }

  get kind(): DitherBackend["kind"] {
    return this.backend.kind;
  }

  /** True once the loop stopped after the calm (0 fps). */
  get isSettled(): boolean {
    return this.settled;
  }

  /** Frames drawn since creation (for tests and measurement). */
  drawCount = 0;

  configure(next: LoopConfig): void {
    const prev = this.config;
    if (
      prev.active === next.active &&
      prev.animated === next.animated &&
      prev.fps === next.fps &&
      (prev.calmAfter ?? null) === (next.calmAfter ?? null)
    ) {
      return;
    }
    // The running loop keeps its rate: join again at the new one.
    if (prev.fps !== next.fps) this.halt();
    this.config = next;
    this.calmElapsed = 0;
    this.settled = false;
    this.dirty = true;
    this.sync();
  }

  /**
   * A user gesture: the calm count restarts and a frozen loop resumes. Cheap
   * while the loop runs (one assignment).
   */
  wake(): void {
    this.calmElapsed = 0;
    if (!this.settled) return;
    this.settled = false;
    this.dirty = true;
    this.sync();
  }

  /** Parameters (colours, gain, activity) changed: redraw once if possible. */
  invalidate(): void {
    this.dirty = true;
    if (!this.stopFrames) this.sync();
  }

  dispose(): void {
    this.disposed = true;
    this.halt();
    for (const fn of this.unwatch) fn();
    this.resizeObserver?.disconnect();
    this.backend.dispose();
  }

  private setSize(w: number, h: number): void {
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    if (w < 1 || h < 1) return;
    let dpr = Math.min(window.devicePixelRatio || 1, this.hooks.maxDpr ?? T.maxDpr);
    const pixels = w * h * dpr * dpr;
    if (pixels > T.maxPixels) dpr = Math.sqrt(T.maxPixels / (w * h));
    this.backend.resize(w, h, dpr);
    this.dirty = true;
    this.sync();
  }

  private get visible(): boolean {
    return !document.hidden && this.inView;
  }

  private sync(): void {
    if (this.disposed) return;
    const { active, animated } = this.config;
    if (!active) {
      this.halt();
      if (!this.cleared) {
        this.backend.clear();
        this.cleared = true;
      }
      return;
    }
    // Hidden or off-screen: draw nothing and request no frame.
    if (!this.visible || this.width < 1 || this.height < 1) {
      this.halt();
      return;
    }
    if (animated && this.settled) {
      // Frozen after the calm: no loop, one frame if the size or the theme changed.
      this.halt();
      if (this.dirty) {
        this.dirty = false;
        this.paint(this.clock, 0);
      }
      return;
    }
    if (animated) {
      this.dirty = false;
      if (!this.stopFrames) {
        this.lastTick = null;
        this.stopFrames = onFrame(this.tick, this.config.fps);
      }
      return;
    }
    this.halt();
    if (this.dirty) {
      this.dirty = false;
      this.paint(T.frozenTime, 0);
    }
  }

  private readonly tick = (now: number): void => {
    const most = Math.max(T.maxDelta, 2 / Math.max(1, this.config.fps));
    const dt = this.lastTick === null ? 0 : Math.min(Math.max((now - this.lastTick) / 1000, 0), most);
    this.lastTick = now;
    this.clock = (this.clock + dt) % T.clockWrap;
    this.paint(this.clock, dt);
    this.calmElapsed += dt;
    const calm = this.config.calmAfter;
    if (calm !== null && calm !== undefined && this.calmElapsed >= calm) {
      this.settled = true;
      this.halt();
    }
  };

  private paint(time: number, dt: number): void {
    this.backend.draw(this.hooks.frame(time, dt));
    this.cleared = false;
    this.drawCount += 1;
  }

  private halt(): void {
    this.stopFrames?.();
    this.stopFrames = null;
  }
}
