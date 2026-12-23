/** The studio's and the lab's rules that no eye would catch: links, locks, words. */
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, parseTheme, withStyle } from "@/registry/core/lib/theme";
import { looksOf, readScene, readTheme, writeScene } from "../apps/site/src/lab/scene";
import { diffThemes, themeWords } from "../apps/site/src/studio/describe";
import {
  decodeTheme,
  encodeTheme,
  keepLocked,
  pickStyle,
  renderChoice,
  themeFromWord,
  withEffect,
  withNerves,
  withRender,
} from "../apps/site/src/studio/theme-ops";

const custom = parseTheme({
  ...themeFromWord("glacier"),
  name: "Été 北",
  tweaks: { radius: 22, colors: { accent: "#ff5500" } },
});

describe("studio", () => {
  it("carries a whole theme in a link", () => {
    expect(decodeTheme(encodeTheme(custom))).toEqual(custom);
    expect(decodeTheme(encodeTheme(DEFAULT_THEME))).toEqual(DEFAULT_THEME);
    expect(encodeTheme(custom)).toMatch(/^[\w-]+$/);
  });
  it("refuses a broken link", () => {
    for (const code of [null, "", "%%%", "bm90IGpzb24"]) expect(decodeTheme(code)).toBeNull();
  });
  it("draws the same theme from the same word", () => {
    expect(themeFromWord("Ada")).toEqual(themeFromWord("Ada"));
    expect(themeFromWord("Ada")).not.toEqual(themeFromWord("Jun"));
  });
  it("keeps what is locked", () => {
    const next = themeFromWord("ember");
    const kept = keepLocked(custom, next, ["colour", "type"]);
    expect(kept.tweaks.colors).toEqual(custom.tweaks.colors);
    expect(kept.palette).toBe(custom.palette);
    expect(kept.fonts).toEqual(custom.fonts);
    expect(kept.skin).toBe(next.skin);
    expect(kept.tweaks.radius).toBe(next.tweaks.radius);
  });

  const voiced = withRender(withNerves(withStyle(DEFAULT_THEME, "clay"), "snap"), "halftone");
  it("carries the behaviour and the render in a link, and says them", () => {
    expect(decodeTheme(encodeTheme(voiced))).toMatchObject({ nerves: "snap", render: "halftone" });
    expect(themeWords(voiced)).toBe("Claymorphism · Snap · Halftone · Violet");
    const said = diffThemes(withStyle(DEFAULT_THEME, "clay"), voiced).map((c) => c.text);
    expect(said).toEqual(["Behaviour Snap", "Render Halftone", "Strength 1.00×"]);
  });
  it("gives a new style its own behaviour and render, unless they are locked", () => {
    expect(pickStyle(voiced, "nothing")).toMatchObject({ nerves: "auto", render: "auto", texture: 0.5 });
    expect(pickStyle(voiced, "nothing", ["motion", "surface"])).toMatchObject({ nerves: "snap", render: "halftone" });
  });
  it("shows a render on a style that keeps its textures at zero", () => {
    expect(withStyle(DEFAULT_THEME, "clay").texture).toBe(0);
    expect(voiced.texture).toBe(1);
  });
  it("reads dots and dither as renders, and keeps the render under an effect of light", () => {
    const old = parseTheme({ skin: "flat", effect: "dither" });
    expect(renderChoice(old)).toBe("dither");
    expect(withRender(old, "auto")).toMatchObject({ effect: "auto", render: "auto" });
    expect(withEffect(withStyle(DEFAULT_THEME, "nothing"), "afterglow")).toMatchObject({ render: "dot" });
  });
});

describe("lab", () => {
  const scene = readScene(new URLSearchParams("item=button&w=390&zoom=0.75&split=glass&dir=rtl&show=states"));
  it("reads a scene and writes it back", () => {
    const p = writeScene(scene, { ...withStyle(DEFAULT_THEME, "clay"), mode: "dark" }, "base-ui");
    expect(readScene(p)).toEqual(scene);
    expect(p.get("lib")).toBe("base-ui");
    expect(p.get("t")).toBeNull();
    expect(readTheme(p, DEFAULT_THEME)).toEqual({ ...withStyle(DEFAULT_THEME, "clay"), mode: "dark" });
  });
  it("writes a tuned theme whole", () => {
    const p = writeScene(scene, custom, "radix");
    expect(readTheme(p, DEFAULT_THEME)).toEqual(custom);
  });
  it("says a behaviour and a render in a short link", () => {
    const worn = withRender(
      withNerves({ ...withStyle(DEFAULT_THEME, "clay"), mode: "light" as const }, "elastic"),
      "dot",
    );
    const p = writeScene(scene, worn, "radix");
    expect([p.get("nerves"), p.get("render"), p.get("t")]).toEqual(["elastic", "dot", null]);
    expect(readTheme(p, DEFAULT_THEME)).toEqual(worn);
  });
  it("falls back on what does not exist", () => {
    const s = readScene(new URLSearchParams("item=nope&w=9999999&split=nope&view=nope"));
    expect(s).toMatchObject({ w: 2560, split: "", view: "bench" });
    expect(s.item).not.toBe("nope");
  });
  it("still opens the audit's addresses", () => {
    expect(readScene(new URLSearchParams("skin=notion&shelf=forms"))).toMatchObject({ view: "audit", shelf: "forms" });
    expect(readScene(new URLSearchParams("view=primitives")).view).toBe("audit");
  });
  it("puts the other mode, or another style, beside", () => {
    expect(looksOf(DEFAULT_THEME, "mode", false).map((l) => l.theme.mode)).toEqual(["light", "dark"]);
    expect(looksOf(DEFAULT_THEME, "clay", true).map((l) => [l.theme.skin, l.theme.mode])).toEqual([
      ["flat", "dark"],
      ["clay", "dark"],
    ]);
  });
});
