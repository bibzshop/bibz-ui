/**
 * The procedural engine: every preset theme parses, every config compiles,
 * the export reproduces the inline output, and a re-apply clears what the
 * previous theme wrote.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ANIMATIONS,
  animationVars,
  BACKDROPS,
  engineOutput,
  MATERIALS,
  materialParams,
  materialVars,
  parseAnimation,
  SHADERS,
  springEasing,
} from "@/registry/core/lib/engine";
import { applyTheme, DEFAULT_THEME, parseTheme, themeEngine, themeToCss } from "@/registry/core/lib/theme";

const presets = join(import.meta.dirname, "../registry/themes/presets");

describe("engine", () => {
  it("parses every preset without losing its engine layers", () => {
    for (const file of readdirSync(presets)) {
      const raw = JSON.parse(readFileSync(join(presets, file), "utf8"));
      const theme = parseTheme(raw);
      if (raw.material) expect(theme.material.id, file).toBe(raw.material.id);
      if (typeof raw.animation === "string") expect(theme.animation, file).toBe(raw.animation);
      if (raw.atmosphere) expect(theme.atmosphere.backdrop, file).toBe(raw.atmosphere.backdrop);
    }
  });

  it("falls back on defaults for junk", () => {
    const theme = parseTheme({ material: "lava", animation: 42, atmosphere: { backdrop: "x", shaders: { noise: -1 } } });
    expect(theme.material.id).toBe("auto");
    expect(theme.animation).toBe("auto");
    expect(theme.atmosphere).toEqual(DEFAULT_THEME.atmosphere);
  });

  it("writes nothing for the default theme", () => {
    const out = themeEngine(DEFAULT_THEME, false);
    expect(out.vars).toEqual({});
    expect(Object.values(out.attrs).every((v) => v == null)).toBe(true);
  });

  it("compiles every animation preset to the motion roles", () => {
    for (const spec of ANIMATIONS) {
      const vars = animationVars(spec);
      expect(vars["--motion-duration-base"]).toMatch(/^\d+ms$/);
      expect(vars["--motion-ease-enter"]).toMatch(/^(cubic-bezier|linear|steps)\(/);
    }
    expect(parseAnimation({ duration: 99999, easing: { type: "nope" } }).duration).toBe(3000);
  });

  it("samples a spring that ends at rest", () => {
    const points = springEasing(0.4).slice(7, -1).split(", ").map(Number);
    expect(points[0]).toBe(0);
    expect(points.at(-1)).toBe(1);
    expect(Math.max(...points)).toBeGreaterThan(1);
  });

  it("clamps material params to their schema", () => {
    for (const m of MATERIALS) {
      const params = materialParams(m.id, { fill: 9999, cell: -5, variant: "lava" });
      for (const p of m.params) {
        if ("options" in p) expect(p.options).toContain(params[p.key]);
        else expect(Number(params[p.key])).toBeLessThanOrEqual(p.max);
      }
      expect(() => materialVars(m.id, {}, 1)).not.toThrow();
    }
  });

  it("falls back on auto for the removed holo material", () => {
    expect(parseTheme({ material: { id: "holo", params: { iris: 60 } } }).material.id).toBe("auto");
  });

  it("cuts pixel corners with a mask and paints no dither on surfaces", () => {
    const config = { animation: "auto", atmosphere: DEFAULT_THEME.atmosphere, tweaks: {}, texture: 1 } as const;
    const out = engineOutput({ ...config, material: { id: "pixel", params: { steps: 3 }, reveal: "auto" } }, false);
    expect(out.vars["--surface-raised-sheen"]).not.toContain("svg");
    expect(out.vars["--mat-px-mask"]?.split("linear-gradient").length).toBeGreaterThan(4);
    expect(out.vars["--surface-floating-shadow"]).toMatch(/^6px 6px 0 0/);
  });

  it("takes a material's dark-mode values in dark mode only", () => {
    const config = { animation: "auto", atmosphere: DEFAULT_THEME.atmosphere, tweaks: {}, texture: 1 } as const;
    const material = { id: "liquid", params: {}, reveal: "auto" } as const;
    expect(engineOutput({ ...config, material }, true).vars["--mat-backdrop"]).toContain("brightness(0.62)");
    expect(engineOutput({ ...config, material }, false).vars["--mat-backdrop"]).not.toContain("brightness");
    expect(Object.keys(engineOutput({ ...config, material }, true).vars).some((k) => k.endsWith("-dark"))).toBe(false);
  });

  it("puts every shader on the chosen layer", () => {
    const shaders = Object.fromEntries(SHADERS.map((s) => [s.id, 0.5]));
    for (const backdrop of BACKDROPS) {
      const out = engineOutput(
        {
          animation: "auto",
          material: { id: "auto", params: {}, reveal: "auto" },
          atmosphere: { backdrop: backdrop.id, colors: [], shaders, layer: "under" },
          tweaks: {},
          texture: 1,
        },
        false,
      );
      expect(out.attrs["data-backdrop"]).toBe(backdrop.id);
      expect(out.vars["--atmosphere-under"]).toContain("data:image/svg+xml");
    }
  });

  it("applies, then clears, the engine on an element", () => {
    const el = document.createElement("div");
    applyTheme(el, parseTheme({ material: { id: "liquid" }, animation: "spring", tweaks: { radius: 20 } }));
    expect(el.getAttribute("data-material")).toBe("liquid");
    expect(el.getAttribute("data-reveal")).toBe("drop");
    expect(el.getAttribute("data-animation")).toBe("spring");
    expect(el.style.getPropertyValue("--shape-xl")).toBe("20px");
    applyTheme(el, DEFAULT_THEME);
    expect(el.hasAttribute("data-material")).toBe(false);
    expect(el.hasAttribute("data-animation")).toBe(false);
    expect(el.style.getPropertyValue("--shape-xl")).toBe("");
  });

  it("exports the engine roles in the stylesheet", () => {
    const css = themeToCss(parseTheme({ material: { id: "glass" }, animation: "calm" }));
    expect(css).toContain('data-material="glass"');
    expect(css).toContain("--surface-overlay-backdrop: blur(");
    expect(css).toContain("--motion-duration-base: 240ms");
  });
});
