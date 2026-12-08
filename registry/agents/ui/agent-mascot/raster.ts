// A mascot frame: a grid of cells (intensity + named tint), computed without a DOM.
// `renderBotFrame` is pure: same inputs, same frame.
// Copied from Maestro (packages/ui/src/bot/raster.ts), Leo's own code.
import {
  BOT_COLS,
  BOT_FROZEN_TIME,
  BOT_HEAD_COLS,
  BOT_LOOP_PERIOD,
  BOT_LOOP_PERIOD_CELEBRATING,
  BOT_ROWS,
  BOT_SEED_PERIOD,
  BOT_SEED_STEP,
  BOT_SIZE_DIVISOR,
} from "./constants";
import { BotGrid, type BotTint, bMod } from "./grid";
import { composeBot } from "./moods";
import type { BotLook, BotMood, BotWorkMode } from "./types";

export type { BotTint } from "./grid";
export { BotGrid, TINTS as BOT_TINTS } from "./grid";

/** Framing: the whole stage (props on the sides) or the head only. */
export type BotFraming = "stage" | "head";

export interface FramingBox {
  firstCol: number;
  colCount: number;
}

export function framingBox(framing: BotFraming): FramingBox {
  return framing === "stage"
    ? { firstCol: 0, colCount: BOT_COLS }
    : { firstCol: (BOT_COLS - BOT_HEAD_COLS) / 2, colCount: BOT_HEAD_COLS };
}

/** Size taken (CSS px) by a mascot whose head is `size` high. */
export function botFrameSize(size: number, framing: BotFraming = "stage"): { width: number; height: number } {
  const pitch = size / BOT_SIZE_DIVISOR;
  return { width: framingBox(framing).colCount * pitch, height: BOT_ROWS * pitch };
}

export interface RenderBotFrameInput {
  look: BotLook;
  mood: BotMood;
  /** Sub-mode of `working`: thought bubble (`thinking`) or tiny keyboard (`typing`). */
  work?: BotWorkMode;
  /** Global time in seconds (breathing, blinking, tics). */
  t: number;
  /** Offsets the clock: two mascots side by side do not blink together. */
  seed?: number;
  framing?: BotFraming;
  /**
   * Seconds spent in the mood. Absent: the mood loops (30 s, 6 s when celebrating) on the
   * clock offset by `seed`.
   */
  local?: number;
  /** Microphone level 0…1 (listening). */
  level?: number;
  /** Gaze toward the pointer (-1…1); absent: it looks around. */
  gaze?: { x: number; y: number } | null;
  hover?: boolean;
  /** Seconds since the last click (wiggle and heart). */
  pokeAge?: number | null;
  /** False: no tic (reduced motion). True by default. */
  tic?: boolean;
}

/** One instant: the full grid and what drawing it takes. */
export interface BotImage {
  grid: BotGrid;
  framing: BotFraming;
  mood: BotMood;
  /** 1 during attention: the ember zones shift to amber. */
  warn: number;
  /** 1 during error: they shift to red. */
  alarm: number;
}

export function moodShift(mood: BotMood): { warn: number; alarm: number } {
  return { warn: mood === "attention" ? 1 : 0, alarm: mood === "error" ? 1 : 0 };
}

export function renderBotFrame(input: RenderBotFrameInput): BotImage {
  const seed = input.seed ?? 0;
  const shifted = input.local === undefined ? input.t + (seed % BOT_SEED_PERIOD) * BOT_SEED_STEP : input.t;
  const local =
    input.local ?? bMod(shifted, input.mood === "celebrating" ? BOT_LOOP_PERIOD_CELEBRATING : BOT_LOOP_PERIOD);
  const grid = composeBot({
    look: input.look,
    mood: input.mood,
    work: input.work ?? "typing",
    t: shifted,
    local,
    seed,
    gaze: input.gaze ?? null,
    hover: input.hover ?? false,
    pokeAge: input.pokeAge ?? null,
    level: input.level ?? 0,
    tic: input.tic ?? true,
  });
  return { grid, framing: input.framing ?? "head", mood: input.mood, ...moodShift(input.mood) };
}

/** Dithered dissolve between two frames (mood change): `k` from 0 (before) to 1 (after). */
export function dissolveBotImages(from: BotImage, to: BotImage, k: number): BotImage {
  return { ...to, grid: BotGrid.dissolve(from.grid, to.grid, k) };
}

/** The telling instant of each mood, for still frames. */
export function botShowcase(
  mood: BotMood,
  work: BotWorkMode = "thinking",
): { local: number; t: number; level: number } {
  const at = (local: number, level = 0) => ({
    local,
    t: Math.trunc(BOT_FROZEN_TIME) + local,
    level,
  });
  switch (mood) {
    case "idle":
      return at(1.2);
    case "sleeping":
      return at(1.6);
    case "working":
      return work === "typing" ? at(3.4) : at(1.1);
    case "attention":
      return at(0.3);
    case "celebrating":
      return at(0.75);
    case "listening":
      return at(1, 0.65);
    case "eating":
      return at(0.26);
    case "error":
      return at(0.95);
  }
}

/** The lit cells inside the framing, to compare two frames in tests. */
export function botCells(image: BotImage): { i: number; j: number; level: number; tint: BotTint }[] {
  const { firstCol, colCount } = framingBox(image.framing);
  const out: { i: number; j: number; level: number; tint: BotTint }[] = [];
  for (let j = 0; j < BOT_ROWS; j++) {
    for (let i = firstCol; i < firstCol + colCount; i++) {
      const c = image.grid.cell(i, j);
      if (c.level > 0) out.push({ i, j, ...c });
    }
  }
  return out;
}

/** Stable fingerprint of a frame (framing included): FNV-1a over levels at 1/255 and tints. */
export function botFingerprint(image: BotImage): string {
  let h = 0x811c9dc5;
  const { firstCol, colCount } = framingBox(image.framing);
  for (let j = 0; j < BOT_ROWS; j++) {
    for (let i = firstCol; i < firstCol + colCount; i++) {
      const c = image.grid.cell(i, j);
      const v = Math.round(c.level * 255);
      h = Math.imul(h ^ v, 0x01000193);
      h = Math.imul(h ^ (image.grid.tint[j * BOT_COLS + i] ?? 0), 0x01000193);
    }
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export interface FrozenBotInput {
  look: BotLook;
  mood: BotMood;
  work?: BotWorkMode;
  seed?: number;
  framing?: BotFraming;
  /** `true`: the mood's telling instant; a number: global time in seconds. */
  frozen: true | number;
  tic?: boolean;
}

/** A still frame: for captures and badges, never a loop. */
export function renderFrozenBot(input: FrozenBotInput): BotImage {
  const base = {
    look: input.look,
    mood: input.mood,
    seed: input.seed ?? 0,
    ...(input.work ? { work: input.work } : {}),
    ...(input.framing ? { framing: input.framing } : {}),
    ...(input.tic === undefined ? {} : { tic: input.tic }),
  };
  if (input.frozen === true) {
    const s = botShowcase(input.mood, input.work ?? "thinking");
    return renderBotFrame({ ...base, t: s.t, local: s.local, level: s.level });
  }
  return renderBotFrame({ ...base, t: input.frozen });
}
