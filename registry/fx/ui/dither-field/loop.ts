/**
 * The render loop: everything that decides WHEN to draw. Hidden tab or element
 * off-screen, the `requestAnimationFrame` loop stops rather than idling.
 */
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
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
  private raf: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private clock: number = T.frozenTime;
  private lastTick: number | null = null;
  private acc = 0;
  private lastDraw = Number.NEGATIVE_INFINITY;
  private width = 0;
  private height = 0;
  private dirty = false;
  private cleared = true;
  private docVisible = typeof document === "undefined" ? true : !document.hidden;
  private inView = true;
  private resizeObserver: ResizeObserver | null = null;
  private intersection: IntersectionObserver | null = null;
  private disposed = false;
  private readonly backend: DitherBackend;
  private readonly hooks: LoopHooks;

  constructor(canvas: HTMLCanvasElement, backend: DitherBackend, hooks: LoopHooks) {
    this.backend = backend;
    this.hooks = hooks;
    document.addEventListener("visibilitychange", this.onVisibility);
    if (typeof IntersectionObserver !== "undefined") {
      this.intersection = new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1];
        if (!last) return;
        this.inView = last.isIntersecting;
        this.sync();
      });
      this.intersection.observe(canvas);
    }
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
    if (this.raf === null && this.timer === null) this.sync();
  }

  dispose(): void {
    this.disposed = true;
    this.stopRaf();
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.resizeObserver?.disconnect();
    this.intersection?.disconnect();
    this.backend.dispose();
  }

  private readonly onVisibility = (): void => {
    this.docVisible = !document.hidden;
    this.sync();
  };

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
    return this.docVisible && this.inView;
  }

  private sync(): void {
    if (this.disposed) return;
    const { active, animated } = this.config;
    if (!active) {
      this.stopRaf();
      if (!this.cleared) {
        this.backend.clear();
        this.cleared = true;
      }
      return;
    }
    // Hidden or off-screen: draw nothing and request no frame.
    if (!this.visible || this.width < 1 || this.height < 1) {
      this.stopRaf();
      return;
    }
    if (animated && this.settled) {
      // Frozen after the calm: no loop, one frame if the size or the theme changed.
      this.stopRaf();
      if (this.dirty) {
        this.dirty = false;
        this.paint(this.clock, 0);
      }
      return;
    }
    if (animated) {
      this.dirty = false;
      if (this.raf === null && this.timer === null) {
        this.lastTick = null;
        this.raf = requestAnimationFrame(this.tick);
      }
      return;
    }
    this.stopRaf();
    if (this.dirty) {
      this.dirty = false;
      this.paint(T.frozenTime, 0);
    }
  }

  // Between two useful frames, do not wake on every vsync: beyond two screen frames apart, a
  // timer covers most of the wait, then `requestAnimationFrame` aligns the frame.
  private scheduleNext(now: number): void {
    const interval = 1000 / Math.max(this.config.fps, 1);
    const wait = interval - (now - this.lastDraw) - T.wakeLeadMs;
    if (wait > T.wakeLeadMs) {
      this.raf = null;
      this.timer = setTimeout(() => {
        this.timer = null;
        if (!this.disposed && this.raf === null) this.raf = requestAnimationFrame(this.tick);
      }, wait);
      // Busy: `raf` stays null but `timer` says a frame is pending.
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.raf = null;
    const dt = this.lastTick === null ? 0 : Math.min(Math.max((now - this.lastTick) / 1000, 0), T.maxDelta);
    this.lastTick = now;
    this.clock = (this.clock + dt) % T.clockWrap;
    this.acc += dt;
    const interval = 1000 / Math.max(this.config.fps, 1);
    if (now - this.lastDraw < interval - 1) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    // Keep the target rate whatever the display's (24 fps on 60 Hz: 3 frames, then 2).
    const elapsed = now - this.lastDraw;
    this.lastDraw = Number.isFinite(elapsed) && elapsed >= interval ? now - (elapsed % interval) : now;
    this.paint(this.clock, this.acc);
    this.calmElapsed += this.acc;
    this.acc = 0;
    const calm = this.config.calmAfter;
    if (calm !== null && calm !== undefined && this.calmElapsed >= calm) {
      this.settled = true;
      this.stopRaf();
      return;
    }
    this.scheduleNext(now);
  };

  private paint(time: number, dt: number): void {
    this.backend.draw(this.hooks.frame(time, dt));
    this.cleared = false;
    this.drawCount += 1;
  }

  private stopRaf(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.raf !== null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }
}
