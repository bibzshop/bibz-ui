/**
 * The Studio's colour schemes: from any primary, every scheme is a complete
 * scale for both modes, its text clears 7:1 and its muted text 4.5:1 on the
 * page, the surface and the fill, the label on the primary clears 4.5:1, and
 * a grey primary still gives five different schemes.
 */
import { describe, expect, it } from "vitest";
import { hexToOklch } from "@/registry/base/ui/color-picker";
import { contrast, isGrey, primaryPalette, SCALE_STEPS, schemeOf, schemesFor } from "../apps/site/src/studio/schemes";

const PRIMARIES = ["#2563eb", "#f97316", "#111111", "#eab308", "#16a34a", "#db2777", "#ffffff", "#7c3aed", "#6b7280"];

describe("colour schemes", () => {
  it("measures contrast like WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  for (const primary of PRIMARIES) {
    it(`gives five readable scales for ${primary}`, () => {
      const schemes = schemesFor(primary);
      expect(schemes.map((s) => s.id)).toEqual(["neutral", "tonal", "soft", "bold", "ink"]);
      for (const s of schemes) {
        for (const set of [s.light, s.dark]) {
          expect(contrast(set.accentText as string, set.accent as string), `${s.id} label`).toBeGreaterThanOrEqual(4.5);
          if (s.id === "neutral") {
            expect(set.page).toBeUndefined();
            continue;
          }
          for (const step of SCALE_STEPS) expect(set[step.key], `${s.id} ${step.key}`).toMatch(/^#[0-9a-f]{6}$/);
          const { page, surface, fill, text, muted } = set as Required<typeof set>;
          for (const ground of [page, surface, fill]) {
            expect(contrast(text, ground), `${s.id} text`).toBeGreaterThanOrEqual(7);
            expect(contrast(muted, ground), `${s.id} muted`).toBeGreaterThanOrEqual(4.5);
          }
        }
        expect(schemeOf(s.light, s.dark)?.id).toBe(s.id);
      }
      expect(schemes[0]?.light.accent).toBe(primary);
    });
  }

  it("keeps the light grounds light and the dark ones dark", () => {
    for (const s of schemesFor("#2563eb").slice(1)) {
      expect(hexToOklch(s.light.page as string).l).toBeGreaterThan(0.85);
      expect(hexToOklch(s.dark.page as string).l).toBeLessThan(0.3);
    }
  });

  it("gives a grey primary four distinct neutral families", () => {
    expect(isGrey("#141414")).toBe(true);
    const grounds = schemesFor("#141414")
      .slice(1)
      .map((s) => `${s.light.page}/${s.dark.page}/${s.light.text}`);
    expect(new Set(grounds).size).toBe(4);
    expect(schemesFor("#141414")[3]?.name).toBe("Contrast");
  });

  it("maps a colourful primary onto the custom palette, a grey one onto ink", () => {
    const blue = primaryPalette("#2563eb");
    expect(blue.palette === "custom" && blue.hue > 250 && blue.hue < 275).toBe(true);
    expect(primaryPalette("#111111").palette).toBe("ink");
  });
});
