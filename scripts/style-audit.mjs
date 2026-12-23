#!/usr/bin/env node
/**
 * Looks at a design style in a real browser: opens the style lab in light and
 * dark, measures the contrast of the role pairs that carry text, and saves
 * full-page screenshots to read by eye.
 *
 *   pnpm dev                          (in another terminal: the site on :5175)
 *   node scripts/style-audit.mjs notion [--url http://localhost:5175] [--palette ocean]
 *   node scripts/style-audit.mjs all [--palette all]   (the figures only: every style, no screenshot)
 *
 * Output: `.style-audit/<id>/<mode>[-<palette>]-<shelf>.png` (one image per
 * shelf of the lab), a contrast table, and a non-zero exit if a text pair is
 * under WCAG AA. `all` measures every style with its own palette, `--palette all`
 * every style with every palette; both print only what fails.
 *
 * Needs a Chromium: `pnpm exec playwright install chromium`, or name an installed
 * browser with `PW_CHANNEL=chrome`, or point `PW_CHROMIUM` at an executable.
 */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const id = args.find((a, i) => !a.startsWith("--") && !(args[i - 1]?.startsWith("--") && !args[i - 1].includes("=")));
const opt = (name, fallback) => {
  const inline = args.find((a) => a.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  return args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback;
};
const url = opt("url", "http://localhost:5175");
const palette = opt("palette", "");
if (!id) {
  console.error("usage: node scripts/style-audit.mjs <style-id|all> [--url <site>] [--palette <id|all>]");
  process.exit(2);
}

/** [foreground, background, minimum ratio, what it is]. A background may be translucent: it is laid over the page. */
const PAIRS = [
  ["--text", "--surface-page", 4.5, "text on the page"],
  ["--text", "--surface-base", 4.5, "text on the rail"],
  ["--text", "--surface-raised", 4.5, "text on a card"],
  ["--text", "--surface-overlay", 4.5, "text on a menu"],
  ["--text", "--surface-floating", 4.5, "text on a dialog"],
  ["--text-muted", "--surface-page", 4.5, "secondary text on the page"],
  ["--text-muted", "--surface-raised", 4.5, "secondary text on a card"],
  ["--text-subtle", "--surface-page", 4.5, "hint text on the page"],
  ["--text-subtle", "--surface-raised", 4.5, "hint text on a card"],
  ["--text-subtle", "--surface-overlay", 4.5, "hint text on a menu"],
  ["--text-muted", "--fill-muted", 4.5, "secondary text on a muted well"],
  ["--secondary-foreground", "--fill-secondary", 4.5, "label on a secondary button"],
  ["--fill-hover-text", "--fill-hover", 4.5, "text on a hovered row"],
  ["--fill-selected-text", "--fill-selected", 4.5, "text on a selected row"],
  ["--fill-selected-muted", "--fill-selected", 4.5, "quiet text on a selected row"],
  ["--text-inverse", "--surface-inverse", 4.5, "text on a tooltip"],
  ["--destructive-foreground", "--fill-destructive", 4.5, "label on a destructive button"],
  ["--text", "--field-fill", 4.5, "text in a field"],
];
/** The accent and the status colours as text: on a card, and on a tint of their own fill. */
const INKS = ["primary", "success", "warning", "info", "destructive"];
/** Decided by the PALETTE, not the style: reported apart, so a style is not blamed for an accent. */
const ACCENT = [["--primary-foreground", "--primary", 4.5, "label on a primary button"]];
/** Not text: reported, never failing. */
const SOFT = [["--line-control", "--surface-page", 3, "a field's outline against the page"]];

let browser;
try {
  browser = await chromium.launch(
    process.env.PW_CHROMIUM
      ? { executablePath: process.env.PW_CHROMIUM }
      : process.env.PW_CHANNEL
        ? { channel: process.env.PW_CHANNEL }
        : {},
  );
} catch (error) {
  console.error(`No Chromium to launch (${String(error).split("\n")[0]}).\nRun: pnpm exec playwright install chromium`);
  process.exit(2);
}
/** Every pair, as the page now wears it. */
const measure = (page) =>
  page.evaluate(
    ([pairs, soft, accent, inks]) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const probe = document.createElement("span");
      document.body.append(probe);
      /** The colour a custom property paints, over an optional backdrop, as sRGB. */
      const paint = (value, under) => {
        ctx.clearRect(0, 0, 1, 1);
        if (under) {
          ctx.fillStyle = `rgb(${under.join(",")})`;
          ctx.fillRect(0, 0, 1, 1);
        }
        probe.style.color = value.startsWith("--") ? `var(${value})` : value;
        ctx.fillStyle = getComputedStyle(probe).color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { rgb: [r, g, b], opaque: a === 255 };
      };
      const lum = ([r, g, b]) => {
        const f = (v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const page = paint("--surface-page").rgb;
      const measure = ([fg, bg, min, label], ground = page) => {
        const back = paint(bg, ground).rgb;
        const front = paint(fg, back).rgb;
        const [hi, lo] = [lum(front), lum(back)].sort((a, b) => b - a);
        return { fg, bg, min, label, ratio: (hi + 0.05) / (lo + 0.05) };
      };
      const result = {
        text: pairs.map((p) => measure(p)),
        soft: soft.map((p) => measure(p)),
        accent: accent.map((p) => measure(p)),
      };
      const card = paint("--surface-raised", page).rgb;
      for (const ink of inks) {
        result.text.push(measure([`--${ink}-ink`, "--surface-raised", 4.5, `${ink} as text on a card`]));
        for (const [where, ground] of [
          ["the page", page],
          ["a card", card],
        ])
          result.text.push(
            measure(
              [
                `--${ink}-ink`,
                `color-mix(in oklab, var(--${ink}) 15%, transparent)`,
                4.5,
                `${ink} on its tint, over ${where}`,
              ],
              ground,
            ),
          );
      }
      probe.remove();
      return result;
    },
    [PAIRS, SOFT, ACCENT, INKS],
  );

/** `all`: the attributes are swapped on one page, so the whole matrix takes seconds. */
if (id === "all") {
  const ids = (dir) =>
    readdirSync(join(root, "registry/core/styles", dir))
      .filter((f) => f.endsWith(".css") && f !== "index.css")
      .map((f) => f.slice(0, -4));
  const own = (skin) =>
    /^ \* @palette (\S+)/m.exec(readFileSync(join(root, "registry/core/styles/skins", `${skin}.css`), "utf8"))?.[1] ??
    "default";
  const palettes = ["default", ...ids("palettes")];
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(`${url}/lab`, { waitUntil: "load" });
  let bad = 0;
  let sets = 0;
  for (const mode of ["light", "dark"])
    for (const skin of ids("skins"))
      for (const worn of palette === "all" ? palettes : [palette || own(skin)]) {
        await page.evaluate(
          ([mode, skin, worn]) => {
            const root = document.documentElement;
            root.removeAttribute("style");
            root.classList.toggle("dark", mode === "dark");
            root.dataset.skin = skin;
            root.dataset.palette = worn;
          },
          [mode, skin, worn],
        );
        const results = await measure(page);
        sets++;
        for (const r of [...results.text, ...results.accent])
          if (r.ratio < r.min) {
            bad++;
            console.log(`  ✗ ${r.ratio.toFixed(2).padStart(5)}:1  ${skin} · ${mode} · ${worn}  ${r.label}`);
          }
      }
  await browser.close();
  console.log(`style-audit: ${sets} combinations measured, ${bad} pair(s) under AA`);
  process.exit(bad ? 1 : 0);
}

const out = join(root, ".style-audit", id);
mkdirSync(out, { recursive: true });
let failed = 0;
let accentIssues = 0;

for (const mode of ["light", "dark"]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const target = `${url}/lab?skin=${id}&mode=${mode}${palette ? `&palette=${palette}` : ""}`;
  try {
    await page.goto(target, { waitUntil: "networkidle" });
  } catch {
    console.error(`Cannot reach ${target}. Start the site first: pnpm dev`);
    process.exit(2);
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const worn = await page.evaluate(() => document.documentElement.getAttribute("data-skin"));
  if (worn !== id) {
    console.error(
      `The lab is wearing "${worn}", not "${id}": is the style imported (pnpm gen) and known to the theme?`,
    );
    process.exit(1);
  }
  // One image per shelf (a whole lab is too tall to read), with the sticky header unpinned so
  // it is not stitched into the middle of a full-page capture.
  const tag = palette ? `${mode}-${palette}` : mode;
  const shelves = await page.evaluate(() =>
    [...document.querySelectorAll("[data-lab-shelf]")].map((el) => el.dataset.labShelf),
  );
  for (const shelf of shelves) {
    await page.goto(`${target}&shelf=${shelf}`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "header { position: static !important; }" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, `${tag}-${shelf}.png`), fullPage: true });
  }
  await page.goto(target, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  const results = await measure(page);

  console.log(`\n${id} · ${mode} · palette ${palette || "the style's own"}  (${target})`);
  for (const r of results.text) {
    const ok = r.ratio >= r.min;
    if (!ok) failed++;
    console.log(
      `  ${ok ? "✓" : "✗"} ${r.ratio.toFixed(2).padStart(5)}:1  (min ${r.min})  ${r.label}  [${r.fg} on ${r.bg}]`,
    );
  }
  for (const r of results.accent) {
    const ok = r.ratio >= r.min;
    if (!ok) accentIssues++;
    console.log(
      `  ${ok ? "✓" : "!"} ${r.ratio.toFixed(2).padStart(5)}:1  (min ${r.min})  ${r.label}  — the palette's doing${ok ? "" : ": fix the palette, not the style"}`,
    );
  }
  for (const r of results.soft) {
    console.log(
      `  ${r.ratio >= r.min ? "✓" : "·"} ${r.ratio.toFixed(2).padStart(5)}:1  (aim ${r.min})  ${r.label}  — not text, informative`,
    );
  }
  if (errors.length) {
    failed++;
    console.log(
      `  ✗ ${errors.length} console error(s):\n${[...new Set(errors)]
        .slice(0, 5)
        .map((e) => `      ${e.slice(0, 200)}`)
        .join("\n")}`,
    );
  }
  await context.close();
}
await browser.close();
console.log(
  `\nScreenshots: ${out}/<mode>[-<palette>]-<shelf>.png, one per shelf — read them: this script cannot judge taste.`,
);
if (failed) {
  console.error(`style-audit: ${failed} problem(s)`);
  process.exit(1);
}
console.log(
  `style-audit: contrast OK${accentIssues ? ` (${accentIssues} accent pair(s) under AA: a palette issue)` : ""}`,
);
