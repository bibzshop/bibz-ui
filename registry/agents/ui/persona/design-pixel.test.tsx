import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { pixelAct } from "./design-pixel";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PALETTE,
  PERSONA_PART_KEYS,
  PERSONA_PARTS,
  PERSONA_SUPPORT,
  Persona,
  type PersonaLook,
  type PersonaRgb,
  randomPersonaLook,
} from "./persona";
import { buildPalette } from "./pixel/pixel-color";
import { Role } from "./pixel/pixel-raster";
import { rasterizePixel, stableCrop } from "./pixel/pixel-render";

afterEach(cleanup);

const base: PersonaLook = { ...DEFAULT_PERSONA_LOOK, design: "pixel", kind: "robot", hat: "none" };
const grid = (look: PersonaLook, t = 1.3, mood: (typeof PERSONA_MOODS)[number] = "idle") =>
  Array.from(rasterizePixel({ look, t, ...pixelAct(mood) }).buf).join("");

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

describe("pixel design", () => {
  it("renders every kind × random looks × every mood on a canvas, without a React error", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const rng = seeded(3);
      for (const kind of PERSONA_KINDS)
        for (let i = 0; i < 3; i++) {
          const look = randomPersonaLook(rng, { design: "pixel", kind }, PERSONA_SUPPORT.pixel);
          for (const mood of PERSONA_MOODS) {
            const { container, unmount } = render(<Persona look={look} mood={mood} frozen={i > 0} />);
            expect(container.querySelector("[data-slot=persona] canvas[data-part=pixel]")).not.toBeNull();
            unmount();
          }
        }
      expect(errors.mock.calls.map((c) => String(c[0]))).toEqual([]);
    } finally {
      errors.mockRestore();
    }
  });

  it("draws every value of every part", () => {
    expect(PERSONA_SUPPORT.pixel).toEqual(PERSONA_PARTS);
    const plain = grid(base);
    for (const key of PERSONA_PART_KEYS)
      for (const value of PERSONA_PARTS[key]) {
        if (value === base[key]) continue;
        expect(grid({ ...base, [key]: value }), `${key}: ${value}`).not.toBe(plain);
      }
  });

  it("gives each kind and each mood its own drawing", () => {
    const kinds = new Set(PERSONA_KINDS.map((kind) => grid({ ...base, kind })));
    expect(kinds.size).toBe(PERSONA_KINDS.length);
    const moods = new Set(PERSONA_MOODS.map((mood) => grid(base, 1.3, mood)));
    expect(moods.size).toBe(PERSONA_MOODS.length);
    expect(pixelAct("working", "thinking")).not.toEqual(pixelAct("working", "typing"));
  });

  it("brings a visor plate with visor eyes, the eyes glowing on it", () => {
    const r = rasterizePixel({ look: { ...base, eyes: "visor" }, t: 1.3 });
    expect(r.buf.filter((v) => v === Role.Eye).length).toBeGreaterThan(8);
  });

  it("makes an entity out of night sky: a dark body, lit eyes, dust around it", () => {
    const look: PersonaLook = { ...base, kind: "entity" };
    const r = rasterizePixel({ look, t: 1.3 });
    const count = (role: number) => r.buf.filter((v) => v === role).length;
    expect(count(Role.Void)).toBeGreaterThan(150);
    expect(count(Role.Eye)).toBeGreaterThan(20);
    expect(grid(look, 1.3)).not.toBe(grid(look, 2.1));
  });

  it("animates the new limbs, the back pieces that move and every aura", () => {
    const moving: Partial<PersonaLook>[] = [
      { hands: "tentacles" },
      { feet: "tentacles" },
      { feet: "hover" },
      { back: "jetpack" },
      { back: "tail" },
      { back: "fins" },
      { back: "tendrils" },
      ...PERSONA_PARTS.aura.filter((aura) => aura !== "none").map((aura) => ({ aura })),
    ];
    // A hat-less robot only moves by bobbing: the same bob at both times leaves the part's own motion.
    expect(grid(base, 1.3)).toBe(grid(base, 1.45));
    for (const part of moving)
      expect(grid({ ...base, ...part }, 1.3), JSON.stringify(part)).not.toBe(grid({ ...base, ...part }, 1.45));
  });

  it("crops the head framing on the face, with room for the hat, whatever the aura", () => {
    const [x, y, size] = stableCrop(base);
    expect(size).toBeGreaterThan(20);
    expect(size).toBeLessThan(40);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(stableCrop({ ...base, hat: "wizard" })[1]).toBeLessThan(y);
    expect(stableCrop({ ...base, aura: "nebula", back: "tendrils" })).toEqual([x, y, size]);
    for (const shape of PERSONA_PARTS.shape)
      for (const hat of PERSONA_PARTS.hat) {
        const [cx, cy, s] = stableCrop({ ...base, shape, hat });
        expect(cx, `${shape} ${hat}`).toBeGreaterThanOrEqual(0);
        expect(cy, `${shape} ${hat}`).toBeGreaterThanOrEqual(0);
        expect(cx + s).toBeLessThanOrEqual(72);
        expect(cy + s).toBeLessThanOrEqual(72);
      }
  });

  it("lifts a body too dark for its ink face", () => {
    const grey: PersonaRgb = [128, 128, 128];
    const colours = Object.fromEntries(PERSONA_PALETTE.map((k) => [k, grey])) as Parameters<typeof buildPalette>[0];
    const body = buildPalette({ ...colours, main: [10, 10, 14] })[Role.Body] ?? [0, 0, 0];
    expect(body[0]).toBeGreaterThan(80);
    expect(buildPalette(colours)[Role.Body]).toEqual(grey);
  });
});
