"use client";

/**
 * AgentMascot — an animated pixel bot on a 2D canvas, to give an agent a face and a state.
 * Copied from Maestro (packages/ui/src/bot/bot.tsx), Leo's own code.
 *
 *   <AgentMascot look={DEFAULT_BOT_LOOK} mood="working" work="thinking" label="Agent at work" />
 *
 * Main props: `look` (head, eyes, mouth, antenna, ears, hat, face, neck, body, dots, trait, kind,
 * plate, arms, item, legs, pattern, back, aura, color), `mood` (idle, sleeping, working, attention, celebrating, listening, eating, error),
 * `work` (thinking | typing), `size` (head height in px), `framing` (`stage` | `head`), `frozen`,
 * `seed`, `background`, `label`, `colors`, `render` (dots, dither, pixel, morph, lowpoly, crt:
 * six ways to paint the same grid, so every part, mood and transition works in each).
 *
 * Colours follow the theme: accent `--agent-mascot-accent` (else `--primary`), hot
 * `--agent-mascot-hot` (else the accent mixed toward white), ink `--foreground`, smoke
 * `--muted-foreground`, amber `--warning`, red `--destructive`, water `--info`, leaf `--success`;
 * each is overridable as `--agent-mascot-<name>`, and the `colors` prop wins over all of them.
 * A look's preset `color` (ember, ruby, jade, cobalt, amethyst, flamingo, lagoon, gold, ice) is
 * the mascot's own fixed palette; `accent` follows the theme.
 *
 * It draws only while visible (tab, viewport, motion allowed) and shares one animation loop with
 * every other mascot on the page. OS reduced motion: one still frame; `data-motion="reduced"`:
 * the mood alone, slowed down.
 */
import type * as React from "react";
import { useLayoutEffect, useRef } from "react";

import { cn } from "@/registry/core/lib/utils";

import { BOT_SIZES } from "./constants";
import { BotController } from "./controller";
import type { BotColors } from "./palette";
import type { BotFraming } from "./raster";
import type { BotRender } from "./render-style";
import type { BotLook, BotMood, BotWorkMode } from "./types";

export {
  type BotBadgeOptions,
  botBadgeCacheSize,
  botBadgeKey,
  clearBotBadgeCache,
  renderBotBadge,
} from "./badge";
export { BOT_SIZES } from "./constants";
export { type BotContext, type BotDotShape, type DrawOptions, drawBotImage } from "./draw";
export { type BotMotion, readBotMotion } from "./motion";
export { type BotLayout, botLayout } from "./paint";
export { type BotColors, type BotPalette, botTintColor, makeBotPalette, readBotPalette } from "./palette";
export { type Rng, randomBotLook, seededRng } from "./random";
export {
  BOT_TINTS,
  type BotFraming,
  type BotImage,
  type BotTint,
  botCells,
  botFingerprint,
  botFrameSize,
  botShowcase,
  dissolveBotImages,
  type FrozenBotInput,
  framingBox,
  type RenderBotFrameInput,
  renderBotFrame,
  renderFrozenBot,
} from "./raster";
export { BOT_RENDERS, type BotRender, DEFAULT_BOT_RENDER } from "./render-style";
export { BotScheduler, botScheduler } from "./scheduler";
export {
  ACCENT_PRESETS,
  type AccentPreset,
  BOT_MOODS,
  BOT_PART_NAMES,
  BOT_PARTS,
  BOT_WORK_MODES,
  type BotColor,
  type BotLook,
  type BotMood,
  type BotPartName,
  type BotWorkMode,
  DEFAULT_BOT_LOOK,
  DEFAULT_MENTOR_LOOK,
  readBotLook,
} from "./types";

export interface AgentMascotProps
  extends Omit<React.ComponentProps<"canvas">, "children" | "width" | "height" | "role"> {
  look: BotLook;
  mood: BotMood;
  /** Sub-mode of `working`: thought bubble or tiny keyboard. */
  work?: BotWorkMode;
  /** Head height, antenna included, in CSS px. */
  size?: number;
  /** `stage`: the whole scene, props on the sides; `head`: the head alone. */
  framing?: BotFraming;
  /** One frame, no loop: `true` for the mood's telling instant, a number for a global time (s). */
  frozen?: boolean | number;
  /** Read by screen readers. Without it the mascot is decorative (hidden). */
  label?: string;
  /** Offsets the clock: two mascots side by side do not blink together. */
  seed?: number;
  /** Faint unlit dots around the mascot. */
  background?: boolean;
  /** CSS colours (`var(--chart-2)`, `currentColor`, `#0af`…) that win over the theme. */
  colors?: Partial<BotColors>;
  /** How the grid is painted: `dots` (default), `dither`, `pixel`, `morph`, `lowpoly`, `crt`. */
  render?: BotRender;
}

export function AgentMascot({
  look,
  mood,
  work = "typing",
  size = BOT_SIZES.medium,
  framing = "stage",
  frozen,
  label,
  seed = 0,
  background = false,
  colors,
  render = "dots",
  className,
  ref: forwardedRef,
  ...props
}: AgentMascotProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const setRef = (node: HTMLCanvasElement | null) => {
    ref.current = node;
    if (typeof forwardedRef === "function") return forwardedRef(node);
    if (forwardedRef) forwardedRef.current = node;
  };
  const controller = useRef<BotController | null>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const c = new BotController(canvas);
    controller.current = c;
    return () => {
      c.dispose();
      controller.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    controller.current?.update({ look, mood, work, size, framing, frozen, seed, background, colors, render });
  }, [look, mood, work, size, framing, frozen, seed, background, colors, render]);

  return (
    <canvas
      ref={setRef}
      data-slot="agent-mascot"
      className={cn("shrink-0", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    />
  );
}
