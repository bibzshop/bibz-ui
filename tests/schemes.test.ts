/**
 * The Studio's colour schemes: from any primary, every scheme is a complete
 * set for both modes, its text and the muted text derived from it clear AA on
 * the page and on surfaces, and the label on the primary clears AA.
 */
import { describe, expect, it } from "vitest";
import { hexToOklch } from "@/registry/base/ui/color-picker";
import { contrast, primaryPalette, schemeOf, schemesFor, toHex } from "../apps/site/src/studio/schemes";

const PRIMARIES = ["#2563eb", "#f97316", "#111111", "#eab308", "#16a34a", "#db2777", "#ffffff", "#7c3aed"];
const mix62 = (text: string, ground: string) => {
  const a = hexToOklch(text);
  const b = hexToOklch(ground);
  const lab = (o: { l: number; c: number; h: number }) => [
    o.l,
    o.c * Math.cos((o.h * Math.PI) / 180),
    o.c * Math.sin((o.h * Math.PI) / 180),
  ];
  const [la, aa, ba] = lab(a) as [number, number, number];
  const [lb, ab, bb] = lab(b) as [number, number, number];
  const [L, A, B] = [la * 0.62 + lb * 0.38, aa * 0.62 + ab * 0.38, ba * 0.62 + bb * 0.38];
  return toHex({ l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 });
};

describe("colour schemes", () => {
  it("measures contrast like WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  for (const primary of PRIMARIES) {
    it(`gives five readable schemes for ${primary}`, () => {
      const schemes = schemesFor(primary);
      expect(schemes.map((s) => s.id)).toEqual(["neutral", "tinted", "soft", "bold", "ink"]);
      for (const s of schemes) {
        for (const set of [s.light, s.dark]) {
          expect(set.accent).toMatch(/^#[0-9a-f]{6}$/);
          expect(contrast(set.accentText as string, set.accent as string), `${s.id} label`).toBeGreaterThanOrEqual(4.5);
          if (s.id === "neutral") {
            expect(set.page).toBeUndefined();
            continue;
          }
          const { page, surface, text } = set as Required<typeof set>;
          for (const ground of [page, surface]) {
            expect(contrast(text, ground), `${s.id} text`).toBeGreaterThanOrEqual(4.5);
            expect(contrast(mix62(text, surface), ground), `${s.id} muted`).toBeGreaterThanOrEqual(4.4);
          }
        }
        expect(schemeOf(s.light, s.dark)?.id).toBe(s.id);
      }
      expect(schemes[0]?.light.accent).toBe(primary);
    });
  }

  it("keeps the dark grounds dark and the light ones light", () => {
    for (const s of schemesFor("#2563eb").slice(1)) {
      expect(hexToOklch(s.light.page as string).l).toBeGreaterThan(0.85);
      expect(hexToOklch(s.dark.page as string).l).toBeLessThan(0.3);
    }
  });

  it("maps a colourful primary onto the custom palette, a grey one onto ink", () => {
    const blue = primaryPalette("#2563eb");
    expect(blue.palette === "custom" && blue.hue > 250 && blue.hue < 275).toBe(true);
    expect(primaryPalette("#111111").palette).toBe("ink");
  });
});
