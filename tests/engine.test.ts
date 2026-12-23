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
  atmosphereOutput,
  BACKDROPS,
  engineOutput,
  MATERIALS,
  materialParams,
  materialVars,
  NO_FINISH,
  parseAnimation,
  parseAtmosphere,
  springEasing,
  staggerMax,
  TEXTURES,
} from "@/registry/core/lib/engine";
import { MOTION_DEFAULTS } from "@/registry/core/lib/motion";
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
    const theme = parseTheme({
      material: "lava",
      animation: 42,
      atmosphere: { backdrop: "x", shaders: { noise: -1 } },
    });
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

  it("wipes a typed line off forwards, never backwards", () => {
    const vars = animationVars(parseAnimation("typewriter"));
    expect(vars["--anim-clip-from"]).toBe("inset(-80px 100% -80px 0)");
    expect(vars["--anim-clip-to"]).toBe("inset(-80px 0 -80px 0)");
    expect(vars["--anim-clip-exit"]).toBe("inset(-80px 0 -80px 100%)");
  });

  it("caps a cascade so a long list is in within about a second", () => {
    for (const spec of ANIMATIONS) {
      const cap = staggerMax(spec.duration, spec.stagger);
      expect(cap + spec.duration <= 1000 || cap === spec.stagger * 3, spec.id).toBe(true);
      expect(animationVars(spec, 0.5)["--anim-stagger-max"]).toBe(`${Math.round(cap / 0.5)}ms`);
    }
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

  it("paints every backdrop, and every texture on the ground, with one tiling value per layer", () => {
    for (const backdrop of BACKDROPS)
      for (const texture of TEXTURES) {
        const out = engineOutput(
          {
            animation: "auto",
            material: { id: "auto", params: {}, reveal: "auto" },
            atmosphere: parseAtmosphere({
              backdrop: backdrop.id,
              targets: { ground: { texture: texture.id, amount: 1 } },
            }),
            tweaks: {},
            texture: 1,
          },
          false,
        );
        const layers = (out.vars["--atmosphere-under"] ?? "").split(/, (?=url|radial|linear|repeating|conic)/).length;
        if (backdrop.id === "style" && texture.id === "none") expect(out.attrs["data-backdrop"]).toBeNull();
        else expect(out.attrs["data-backdrop"]).toBe(backdrop.id);
        if (out.vars["--atmosphere-under-size"])
          expect(out.vars["--atmosphere-under-size"].split(/, (?![^(]*\))/)).toHaveLength(layers);
        expect(out.attrs["data-atmosphere"]).toBeNull();
      }
  });

  it("gives each part its own finish", () => {
    const { vars, attrs } = atmosphereOutput(
      parseAtmosphere({
        targets: {
          blocks: { texture: "paper", amount: 0.5 },
          primary: "noise",
          data: { texture: "halftone", amount: 1 },
        },
        vignette: 1,
      }),
    );
    expect(attrs["data-atmosphere"]).toBe("blocks primary data");
    expect(vars["--atmosphere-surface"]).toContain("feDiffuseLighting");
    expect(vars["--atmosphere-primary"]).toContain("feTurbulence");
    expect(vars["--atmosphere-data"]).toContain("circle");
    expect(vars["--atmosphere-secondary"]).toBeUndefined();
    expect(vars["--atmosphere-under"]).toBeUndefined();
    expect(attrs["data-shade"]).toBe("over");
    expect(vars["--atmosphere-over"]).toContain("ellipse");
  });

  it("reads the first model: shaders with a reach or a layer", () => {
    const layered = parseAtmosphere({ shaders: { noise: 0.8, scan: 0.2 }, layer: "surfaces" });
    expect(layered.targets.blocks).toEqual({ texture: "noise", amount: 0.8 });
    expect(layered.targets.ground.texture).toBe("none");
    const reached = parseAtmosphere({ shaders: { halftone: 1, vignette: 0.4 }, reach: { data: 0.5, primary: "x" } });
    expect(reached.targets.data).toEqual({ texture: "halftone", amount: 0.5 });
    expect(reached.targets.primary.texture).toBe("none");
    expect(reached.vignette).toBe(0.4);
    expect(parseAtmosphere({ shaders: { paper: 0.6 } }).targets.ground).toEqual({ texture: "paper", amount: 0.6 });
    expect(
      parseAtmosphere({ targets: { data: { texture: "lava" }, film: { texture: "scan", amount: 9 } } }).targets,
    ).toMatchObject({ data: NO_FINISH, film: { texture: "scan", amount: 1 } });
  });

  it("scales every finish with the effect level", () => {
    const atmosphere = parseAtmosphere({ targets: { primary: { texture: "scan", amount: 1 } } });
    expect(atmosphereOutput(atmosphere, 0).attrs["data-atmosphere"]).toBeNull();
    expect(atmosphereOutput(atmosphere, 0.5).vars["--atmosphere-primary"]).not.toBe(
      atmosphereOutput(atmosphere, 1).vars["--atmosphere-primary"],
    );
  });

  it("exports the atmosphere with the theme", () => {
    const css = themeToCss(parseTheme({ atmosphere: { backdrop: "grid", targets: { data: "pixel" } } }));
    expect(css).toContain('data-backdrop="grid"');
    expect(css).toContain("data-atmosphere=");
    expect(css).toContain("--atmosphere-data:");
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
    expect(css).toContain("--motion-duration-base: 220ms");
  });

  it("keeps the motion defaults equal in the stylesheet and in the script", () => {
    const css = readFileSync(join(import.meta.dirname, "../registry/core/styles/roles.motion.css"), "utf8");
    for (const [role, value] of Object.entries(MOTION_DEFAULTS)) {
      const declared = new RegExp(`${role}:\\s*([^;]+);`).exec(css)?.[1];
      expect(declared?.replace(/\s+/g, ""), role).toBe(value.replace(/\s+/g, ""));
    }
  });

  it("never lets a palette's accent and a style's text read each other", () => {
    // Clay and Tonal derive their text from `--accent-seed`; an accent that is the text
    // would make the pair circular, and every text colour would be dropped.
    const dir = join(import.meta.dirname, "../registry/core/styles/palettes");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".css"))) {
      const css = readFileSync(join(dir, file), "utf8");
      if (/--primary:\s*var\(--text\)/.test(css)) expect(css, file).toMatch(/--accent-seed:\s*oklch\(/);
    }
    for (const skin of ["clay", "tonal"]) {
      const css = readFileSync(join(import.meta.dirname, `../registry/core/styles/skins/${skin}.css`), "utf8");
      expect(css, skin).not.toContain("from var(--primary)");
    }
  });
});
