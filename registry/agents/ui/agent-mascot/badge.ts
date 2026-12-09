// Frozen badges (avatars in a list, a favicon): one render per (look, mood, size, palette), kept
// in memory. No loop: the badge is drawn once on an off-page canvas.
// Copied from Maestro (packages/ui/src/bot/badge.ts), Leo's own code.
import { BOT_BADGE_CACHE_SIZE, BOT_MAX_DPR } from "./constants";
import { drawBotImage } from "./draw";
import type { BotPalette } from "./palette";
import { type BotFraming, botFrameSize, renderFrozenBot } from "./raster";
import type { BotRender } from "./render-style";
import { BOT_PART_NAMES, type BotLook, type BotMood, type BotWorkMode } from "./types";

export interface BotBadgeOptions {
  look: BotLook;
  mood: BotMood;
  work?: BotWorkMode;
  /** Head height in CSS px. */
  size: number;
  /** Head only by default: a list badge. */
  framing?: BotFraming;
  seed?: number;
  /** The theme colours (`readBotPalette`). */
  palette: BotPalette;
  /** `true`: the mood's telling instant; a number: global time. */
  frozen?: true | number;
  background?: boolean;
  /** Pixel density (default: the screen's, capped). */
  dpr?: number;
  /** How the grid is painted (default `dots`). */
  render?: BotRender;
}

const cache = new Map<string, HTMLCanvasElement>();

/** Cache key: look, mood, size, palette, render (and whatever changes the image). */
export function botBadgeKey(o: BotBadgeOptions): string {
  const look = BOT_PART_NAMES.map((n) => o.look[n]).join("/");
  return [
    look,
    o.look.color,
    o.mood,
    o.mood === "working" ? (o.work ?? "thinking") : "",
    o.size,
    o.framing ?? "head",
    o.seed ?? 0,
    String(o.frozen ?? true),
    o.background ? "bg" : "",
    o.dpr ?? "",
    o.palette.key,
    o.render ?? "dots",
  ].join("|");
}

/**
 * The badge's frozen render, on a canvas to copy (`drawImage`) or export (`toDataURL`). A second
 * call with the same options returns the same canvas without redrawing. Do not draw over it: it
 * is the shared copy.
 */
export function renderBotBadge(o: BotBadgeOptions): HTMLCanvasElement {
  const key = botBadgeKey(o);
  const hit = cache.get(key);
  if (hit) {
    // Most recent last: the oldest is evicted first.
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const framing = o.framing ?? "head";
  const { width, height } = botFrameSize(o.size, framing);
  const dpr = o.dpr ?? Math.min(window.devicePixelRatio || 1, BOT_MAX_DPR);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.setTransform?.(dpr, 0, 0, dpr, 0, 0);
  drawBotImage(
    ctx,
    renderFrozenBot({
      look: o.look,
      mood: o.mood,
      ...(o.work ? { work: o.work } : {}),
      seed: o.seed ?? 0,
      framing,
      frozen: o.frozen ?? true,
    }),
    {
      width,
      height,
      palette: o.palette,
      shape: o.look.dots,
      background: o.background ?? false,
      render: o.render ?? "dots",
      seed: o.seed ?? 0,
      dpr,
    },
  );
  cache.set(key, canvas);
  const oldest = cache.keys().next().value;
  if (cache.size > BOT_BADGE_CACHE_SIZE && oldest !== undefined) cache.delete(oldest);
  return canvas;
}

/** Empties the cache (theme change: the palette changed, its keys are stale). */
export function clearBotBadgeCache(): void {
  cache.clear();
}

/** Badges kept (tests). */
export function botBadgeCacheSize(): number {
  return cache.size;
}
