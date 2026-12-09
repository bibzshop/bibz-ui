import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { EFFECT_SLOTS } from "@/registry/core/lib/roles";
import { PATTERN_COVERAGE, patternRecipe } from "./pattern";
import { resolveEffect, type StyleSource } from "./resolve";
import { EFFECT_SLOT_SPECS } from "./slots";

const styles = (vars: Record<string, string>): StyleSource => ({ getPropertyValue: (name) => vars[name] ?? "" });

describe("fx-core", () => {
  it("mirrors the slot engines of the Myne style, whose recipes these are", () => {
    // The neutral base paints no effect (roles.effects.css: every slot `none`); the recipes
    // in slots.ts are Myne's, so the style that turns them all on is the reference.
    const css = readFileSync(join(process.cwd(), "registry/core/styles/skins/myne.css"), "utf8");
    for (const slot of EFFECT_SLOTS) {
      const declared = new RegExp(`--fx-${slot}:\\s*([a-z-]+);`).exec(css)?.[1];
      expect(declared, slot).toBe(EFFECT_SLOT_SPECS[slot].engine);
    }
  });

  it("multiplies the Texture dial, the style's slot gain and the call site's gain", () => {
    const r = resolveEffect(
      styles({ "--fx-hero": "gradient", "--fx-hero-gain": "2", "--texture-gain": "0.5" }),
      "hero",
      {
        gain: 0.5,
      },
    );
    expect(r.engine).toBe("gradient");
    expect(r.gain).toBeCloseTo(0.5);
  });

  it("renders nothing for an unknown engine", () => {
    expect(resolveEffect(styles({ "--fx-page": "sparkles" }), "page").engine).toBe("none");
  });

  it("keeps a recipe verbatim in its own trame and rescales it in another", () => {
    const own = EFFECT_SLOT_SPECS.hero.dither;
    expect(patternRecipe("block", own).ink).toBe(1);
    const dots = patternRecipe("dot", own);
    expect(dots.ink).toBeCloseTo(PATTERN_COVERAGE.block / PATTERN_COVERAGE.dot);
    expect(patternRecipe("ascii", own).engine).toBe("ascii");
  });
});
