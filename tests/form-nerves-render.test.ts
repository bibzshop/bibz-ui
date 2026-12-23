import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NERVES, RENDERS, renderCell, resolveNerves, texture } from "@/registry/core/lib/engine";
import { FORM_ROLES, NERVE_ROLES } from "@/registry/core/lib/roles";
import { parseTheme, resolveThemeNerves, resolveThemeRender, themeEngine } from "@/registry/core/lib/theme";

const styles = join(import.meta.dirname, "../registry/core/styles");
const css = (name: string) => readFileSync(join(styles, name), "utf8");
const declared = (source: string, prefix: RegExp) =>
  [...new Set([...source.matchAll(/^\s+(--[\w-]+):/gm)].map((m) => m[1] ?? ""))].filter((n) => prefix.test(n)).sort();

describe("form roles", () => {
  it("mirrors the stylesheet", () => {
    expect(declared(css("roles.form.css"), /^--/)).toEqual([...FORM_ROLES].sort());
  });

  it("never gives an empty shadow as `none`: it would drop the focus ring", () => {
    for (const file of ["roles.form.css", ...readdirSync(join(styles, "skins")).map((f) => `skins/${f}`)])
      expect(css(file), file).not.toMatch(/--(?:tray|mark|slider|switch|check|progress)[\w-]*-shadow:\s*none/);
  });
});

describe("nerves", () => {
  it("declares a default for every token, and one block per personality", () => {
    const source = css("nerves.css");
    const defaults = source.slice(0, source.indexOf('[data-nerves="slide"]'));
    expect(declared(defaults, /^--nerve/)).toEqual([...NERVE_ROLES].sort());
    for (const { id } of NERVES) expect(source).toContain(`[data-nerves="${id}"][data-nerves][data-nerves]`);
  });

  it("follows the hand, then the animation, then the style", () => {
    expect(resolveNerves("ink", "spring", "soft")).toBe("ink");
    expect(resolveNerves("auto", "spring", "soft")).toBe("elastic");
    expect(resolveNerves("auto", "auto", "soft")).toBe("soft");
    expect(resolveNerves("auto", "auto")).toBe("slide");
    expect(resolveThemeNerves(parseTheme({ nerves: "nonsense" }))).toBe("slide");
  });

  it("writes the attribute only when there is something to say", () => {
    expect(themeEngine(parseTheme({}), false).attrs["data-nerves"]).toBeNull();
    expect(themeEngine(parseTheme({ nerves: "slide" }), false).attrs["data-nerves"]).toBe("slide");
  });
});

describe("render", () => {
  const marks = RENDERS.map((r) => r.id).filter((id) => id !== "plain");

  it("covers what it is asked to cover", () => {
    // Bounding check on the cell renders, whose coverage can be counted from the path.
    for (const id of ["dither", "pixel", "noise"] as const) {
      const area = (d: string) =>
        [...d.matchAll(/h([\d.]+)v([\d.]+)/g)].reduce((sum, m) => sum + Number(m[1]) * Number(m[2]), 0);
      const { width, height, d } = texture(id, { density: 0.5 });
      const share = area(d) / (width * height);
      expect(share, id).toBeGreaterThan(id === "pixel" ? 0.28 : 0.44);
      expect(share, id).toBeLessThan(0.56);
    }
  });

  it("stays on its lattice and thins out along a ramp", () => {
    for (const id of marks) {
      const tile = texture(id, { along: "y", length: 101, density: (t) => 1 - t });
      expect(tile.height % renderCell(id), id).toBeCloseTo(0);
      expect(tile.d.length, id).toBeGreaterThan(20);
      expect(texture(id, { along: "y", length: 101, density: 0 }).d, id).toBe("");
    }
  });

  it("goes from the theme to the effect to the style, and off with the texture level", () => {
    expect(resolveThemeRender(parseTheme({ render: "pixel", effect: "dot" }))).toBe("pixel");
    expect(resolveThemeRender(parseTheme({ effect: "dot" }))).toBe("dot");
    expect(resolveThemeRender(parseTheme({}))).toBe("plain");
    const on = themeEngine(parseTheme({ render: "dot" }), false);
    expect(on.attrs["data-render"]).toBe("dot");
    expect(on.vars["--render-fill"]).toMatch(/^url\("data:image\/svg/);
    expect(themeEngine(parseTheme({ render: "dot", texture: 0 }), false).attrs["data-render"]).toBeNull();
  });
});
