// One requestAnimationFrame loop for every mascot: it starts with the first one that registers
// (visible and animated) and stops with the last. Hidden tab: no frame requested. With no
// visible mascot, neither loop nor listener remains.
// Copied from Maestro (packages/ui/src/bot/scheduler.ts), Leo's own code.
import { BOT_FPS } from "./constants";

export interface SchedulerEntry {
  /** Wanted frames per second; `focused`: the window has focus. */
  fps(focused: boolean): number;
  /** Draws the frame at `nowMs` (requestAnimationFrame clock). */
  draw(nowMs: number): void;
}

interface Slot {
  entry: SchedulerEntry;
  lastDraw: number;
}

export class BotScheduler {
  private readonly slots = new Map<object, Slot>();
  private raf: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private listening = false;

  /** Registered mascots. */
  get size(): number {
    return this.slots.size;
  }

  /** True while a frame or a wake-up is pending (none when everything is still). */
  get running(): boolean {
    return this.raf !== null || this.timer !== null;
  }

  /** Frames drawn by the loop since creation (measurement and tests). */
  drawn = 0;

  add(key: object, entry: SchedulerEntry): void {
    this.slots.set(key, { entry, lastDraw: Number.NEGATIVE_INFINITY });
    if (!this.listening) {
      this.listening = true;
      document.addEventListener("visibilitychange", this.onVisibility);
      window.addEventListener("focus", this.onFocus);
      window.addEventListener("blur", this.onFocus);
    }
    this.start();
  }

  remove(key: object): void {
    this.slots.delete(key);
    if (this.slots.size === 0) {
      this.stop();
      if (this.listening) {
        this.listening = false;
        document.removeEventListener("visibilitychange", this.onVisibility);
        window.removeEventListener("focus", this.onFocus);
        window.removeEventListener("blur", this.onFocus);
      }
    }
  }

  /** Restarts the loop if it stopped for lack of frames (unfocused window, sleeping mascot). */
  wake(): void {
    this.start();
  }

  private readonly onVisibility = (): void => {
    if (document.hidden) this.stop();
    else this.start();
  };

  // Focus changes the wanted rate (0 fps unfocused): restart or go back to sleep.
  private readonly onFocus = (): void => {
    if (this.raf === null && this.timer === null) this.start();
  };

  private start(): void {
    if (this.raf !== null || this.timer !== null || this.slots.size === 0 || document.hidden) {
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  private stop(): void {
    if (this.raf !== null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  // The next wake-up lands at the useful interval: beyond two screen frames, a timer covers most
  // of the wait, then rAF aligns the frame. Nothing to draw: no wake-up.
  private scheduleNext(waitMs: number): void {
    if (!Number.isFinite(waitMs)) return;
    const wait = waitMs - BOT_FPS.wakeLead;
    if (wait > BOT_FPS.wakeLead) {
      this.timer = setTimeout(() => {
        this.timer = null;
        if (this.slots.size > 0 && !document.hidden) this.raf = requestAnimationFrame(this.tick);
      }, wait);
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.raf = null;
    const focused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
    let nextIn = Number.POSITIVE_INFINITY;
    // A copy: drawing may unregister a mascot.
    for (const slot of [...this.slots.values()]) {
      const fps = slot.entry.fps(focused);
      // 0 fps: still, it asks for nothing (focus or a new mood restarts it).
      if (fps <= 0) continue;
      const interval = 1000 / Math.max(fps, 1);
      const elapsed = now - slot.lastDraw;
      if (elapsed >= interval - 1) {
        // Keep the target rate despite the display rate (20 fps at 60 Hz: every 3 frames).
        slot.lastDraw = Number.isFinite(elapsed) && elapsed >= interval ? now - (elapsed % interval) : now;
        slot.entry.draw(now);
        this.drawn += 1;
        nextIn = Math.min(nextIn, interval - (now - slot.lastDraw));
      } else {
        nextIn = Math.min(nextIn, interval - elapsed);
      }
    }
    if (this.slots.size > 0 && !document.hidden) this.scheduleNext(nextIn);
  };
}

/** The loop shared by every mascot on the page. */
export const botScheduler = new BotScheduler();
