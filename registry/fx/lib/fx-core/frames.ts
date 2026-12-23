/**
 * The frames of the canvas effects. `onFrame` is one `requestAnimationFrame`
 * for the whole page, each effect at its own rate; between two useful frames
 * the page sleeps on a timer instead of waking on every vsync. `createFrameLoop`
 * adds what every canvas needs around it: it stops off screen, on a hidden tab
 * and under reduced motion, follows the element's size and the theme, and
 * leaves the repaints of an unseen canvas for when it comes back.
 */
import {
  prefersReducedMotion,
  watchPageVisibility,
  watchReducedMotion,
  watchTheme,
  watchVisible,
} from "@/registry/fx/lib/fx-core/liveness";

interface Task {
  readonly interval: number;
  readonly run: (now: number) => void;
  last: number;
}

/** How early the timer wakes the page before a frame is due, ms. */
const WAKE_LEAD = 20;

const tasks = new Set<Task>();
let raf = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function schedule(): void {
  if (raf || timer !== undefined || tasks.size === 0) return;
  const now = performance.now();
  let wait = Number.POSITIVE_INFINITY;
  for (const task of tasks) wait = Math.min(wait, task.last + task.interval - now);
  if (wait <= WAKE_LEAD * 2) {
    raf = requestAnimationFrame(tick);
    return;
  }
  timer = setTimeout(() => {
    timer = undefined;
    if (tasks.size > 0) raf = requestAnimationFrame(tick);
  }, wait - WAKE_LEAD);
}

function tick(now: number): void {
  raf = 0;
  try {
    for (const task of [...tasks]) {
      const elapsed = now - task.last;
      if (!tasks.has(task) || elapsed < task.interval - 1) continue;
      // Keep the rate whatever the display's (24 fps on 60 Hz: 3 frames, then 2).
      task.last = elapsed >= task.interval && elapsed < task.interval * 2 ? now - (elapsed % task.interval) : now;
      task.run(now);
    }
  } finally {
    schedule();
  }
}

/** Runs `run` `fps` times a second, on the page's one loop. Returns the stop function. */
export function onFrame(run: (now: number) => void, fps: number): () => void {
  const task: Task = { interval: 1000 / Math.max(1, fps), run, last: Number.NEGATIVE_INFINITY };
  tasks.add(task);
  // A slower effect may have put the page to sleep for longer than this one wants.
  clearTimeout(timer);
  timer = undefined;
  schedule();
  return () => {
    if (!tasks.delete(task) || tasks.size > 0) return;
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = 0;
    timer = undefined;
  };
}

export interface FrameLoopOptions {
  /** Frames per second while it runs. */
  readonly fps: number;
  /** `false`: a still, painted again only when the size or the theme changes. */
  readonly animated?: boolean;
  /** The element's size in whole CSS px: once at creation, then on every change. */
  readonly resize: (width: number, height: number) => void;
  /** Reads the theme's colours: once at creation, then on every theme change. */
  readonly retint: () => void;
  /** Paints one frame. `time` (ms) only advances while the loop runs; `dt` is 0 for a repaint. */
  readonly draw: (time: number, dt: number) => void;
}

export interface FrameLoop {
  /** Whether motion is reduced for the element right now. */
  readonly reduced: boolean;
  /** Paints again now, or when the element is next seen. */
  repaint(): void;
  /** Reads the colours again, then paints. */
  retint(): void;
  /** Starts or freezes the animation. */
  setAnimated(on: boolean): void;
  /** Another rate from now on: a texture is slow, the gesture that opens it is not. */
  setFps(fps: number): void;
  dispose(): void;
}

/** A canvas effect's loop. Paints a first frame at once. */
export function createFrameLoop(el: Element, options: FrameLoopOptions): FrameLoop {
  const { resize, retint, draw } = options;
  let fps = options.fps;
  let animated = options.animated ?? true;
  let reduced = prefersReducedMotion(el);
  let onScreen = true;
  let width = 0;
  let height = 0;
  let time = 0;
  let last = 0;
  let dirty = false;
  let stale = false;
  let stop: (() => void) | undefined;

  const frame = (now: number) => {
    // A long gap (a busy page) is not caught up in one jump.
    const dt = last ? Math.min(250, now - last) : 0;
    last = now;
    time += dt;
    draw(time, dt);
  };
  const sync = () => {
    const live = onScreen && !document.hidden;
    if (live && stale) retint();
    if (live && (stale || dirty)) {
      stale = false;
      dirty = false;
      draw(time, 0);
    }
    if (live && animated && !reduced) {
      if (stop) return;
      last = 0;
      stop = onFrame(frame, fps);
    } else {
      stop?.();
      stop = undefined;
    }
  };
  const repaint = () => {
    dirty = true;
    sync();
  };
  const recolor = () => {
    stale = true;
    sync();
  };
  const measure = (w: number, h: number) => {
    const nextWidth = Math.max(1, Math.round(w));
    const nextHeight = Math.max(1, Math.round(h));
    if (nextWidth === width && nextHeight === height) return false;
    width = nextWidth;
    height = nextHeight;
    resize(width, height);
    return true;
  };

  const box = el.getBoundingClientRect();
  measure(box.width, box.height);
  retint();
  draw(0, 0);

  const cleanups = [
    watchVisible(el, (visible) => {
      onScreen = visible;
      sync();
    }),
    watchPageVisibility(sync),
    watchReducedMotion(() => {
      reduced = prefersReducedMotion(el);
      sync();
    }),
    watchTheme(recolor, el),
  ];
  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver((entries) => {
      const rect = entries[entries.length - 1]?.contentRect;
      if (rect && measure(rect.width, rect.height)) repaint();
    });
    observer.observe(el);
    cleanups.push(() => observer.disconnect());
  }
  sync();

  return {
    get reduced() {
      return reduced;
    },
    repaint,
    retint: recolor,
    setAnimated(on) {
      if (on === animated) return;
      animated = on;
      sync();
    },
    setFps(next) {
      if (next === fps) return;
      fps = next;
      if (!stop) return;
      stop();
      stop = onFrame(frame, fps);
    },
    dispose() {
      for (const fn of cleanups) fn();
      stop?.();
      stop = undefined;
      onScreen = false;
    },
  };
}
