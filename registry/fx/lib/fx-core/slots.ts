import type { EffectEngine, EffectSlot } from "@/registry/core/lib/roles";
import type { EffectShape } from "./shapes";
import type { DitherParams } from "./types";

/**
 * A slot's Myne recipe: the engine `roles.effects.css` gives it by default, and
 * how the layer is masked and budgeted. Opacity is the ceiling the call sites
 * converged on for a dot/block dither in that place; engines that are not a
 * texture (liquid glass) ignore it and read the gain directly.
 */
export interface EffectSlotSpec {
  readonly id: EffectSlot;
  /** What the place is, in one line. */
  readonly description: string;
  /** Mirrors `--fx-<slot>` in `roles.effects.css` (checked by fx-core.test.ts). */
  readonly engine: EffectEngine;
  readonly shape: EffectShape;
  readonly idleOpacity: number;
  readonly activeOpacity: number;
  readonly dither: DitherParams;
}

/**
 * Every slot's recipe, as Myne tuned it. A recipe's `dither.mode` is the trame
 * its opacities were TUNED in, not the one drawn: the style's `--fx-pattern`
 * (or the user's `data-pattern`) decides that, and `patternRecipe`
 * (pattern.ts) rescales cell and budget to match.
 */
export const EFFECT_SLOT_SPECS: Record<EffectSlot, EffectSlotSpec> = {
  page: {
    id: "page",
    description: "Ambient field behind a whole view or a settings stage.",
    engine: "dither",
    shape: "soft",
    idleOpacity: 0.4,
    activeOpacity: 0.4,
    dither: {
      mode: "dot",
      cellSize: 4,
      levels: 4,
      strength: 0.9,
      wave: 0.6,
      fps: 8,
    },
  },
  header: {
    id: "header",
    description: "A page or section header strip, solid at its right edge.",
    engine: "dither",
    shape: "side-right",
    idleOpacity: 0.5,
    activeOpacity: 0.5,
    dither: {
      mode: "dot",
      cellSize: 4,
      levels: 4,
      strength: 0.9,
      wave: 0.35,
      fps: 6,
    },
  },
  hero: {
    id: "hero",
    description: "An artwork panel: sign-in art, a film backdrop, an agent's stage.",
    engine: "dither",
    shape: "full",
    idleOpacity: 1,
    activeOpacity: 1,
    dither: { mode: "block", cellSize: 3, levels: 4, strength: 0.92, fps: 20 },
  },
  "chat-backdrop": {
    id: "chat-backdrop",
    description: "The chat's two-panel field, parting when a conversation starts.",
    engine: "dither",
    shape: "side-left",
    // Roughly 3× the block-mode figures — the dot mask keeps only about a
    // third of each cell (see `DitherCanvas`).
    idleOpacity: 0.36,
    activeOpacity: 0.44,
    // The swell is the whole point of the idle state, so it runs hard; the
    // frame rate stays low because what travels is slow.
    dither: {
      mode: "dot",
      cellSize: 4,
      levels: 4,
      strength: 0.95,
      wave: 0.9,
      fps: 12,
    },
  },
  "card-corner": {
    id: "card-corner",
    description: "Texture anchored in the corner of a card, a tile or a selected row.",
    engine: "dither",
    shape: "corner",
    idleOpacity: 0.34,
    activeOpacity: 0.34,
    dither: {
      mode: "dot",
      cellSize: 4,
      levels: 3,
      strength: 0.9,
      wave: 0.35,
      fps: 6,
    },
  },
  "empty-state": {
    id: "empty-state",
    description: "Behind an empty, loading or no-result state.",
    engine: "dither",
    shape: "corner",
    // The memento empty state ran a 25% veil inside a 25% wrapper; a single
    // layer at the product of the two composites identically.
    idleOpacity: 0.0625,
    activeOpacity: 0.0625,
    dither: { mode: "dot", cellSize: 5, levels: 2, strength: 0.9, fps: 8 },
  },
  dialog: {
    id: "dialog",
    description: "Inside a modal's header.",
    engine: "dither",
    shape: "corner",
    idleOpacity: 0.5,
    activeOpacity: 0.5,
    dither: {
      mode: "dot",
      cellSize: 4,
      levels: 3,
      strength: 0.9,
      wave: 0.3,
      fps: 6,
    },
  },
  activity: {
    id: "activity",
    description: "Work in flight: a reasoning trace, a tool call, a delegation, a drop target.",
    engine: "dither",
    shape: "band",
    idleOpacity: 0.1,
    activeOpacity: 0.18,
    dither: { mode: "block", cellSize: 3, levels: 3, strength: 0.9, fps: 12 },
  },
};
