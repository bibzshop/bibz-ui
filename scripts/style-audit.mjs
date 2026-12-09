#!/usr/bin/env node
/**
 * Looks at a design style in a real browser: opens the style lab in light and
 * dark, measures the contrast of the role pairs that carry text, and saves
 * full-page screenshots to read by eye.
 *
 *   pnpm dev                          (in another terminal: the site on :5175)
 *   node scripts/style-audit.mjs notion [--url http://localhost:5175] [--palette ocean]
 *
 * Output: `.style-audit/<id>/<mode>[-<palette>]-<shelf>.png` (one image per
 * shelf of the lab), a contrast table, and a non-zero exit if a text pair is
 * under WCAG AA. Needs a Chromium: `pnpm exec playwright install chromium`,
 * or point `PW_CHROMIUM` at an executable.
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const opt = (name, fallback) => {
  const inline = args.find((a) => a.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  return args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback;
};
const url = opt("url", "http://localhost:5175");
const palette = opt("palette", "");
if (!id) {
  console.error("usage: node scripts/style-audit.mjs <style-id> [--url <site>] [--palette <id>]");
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
  ["--text-subtle", "--surface-page", 3, "hint text on the page"],
  ["--secondary-foreground", "--fill-secondary", 4.5, "label on a secondary button"],
  ["--fill-hover-text", "--fill-hover", 4.5, "text on a hovered row"],
  ["--fill-selected-text", "--fill-selected", 4.5, "text on a selected row"],
  ["--text-inverse", "--surface-inverse", 4.5, "text on a tooltip"],
  ["--destructive-foreground", "--fill-destructive", 4.5, "label on a destructive button"],
  ["--text", "--field-fill", 4.5, "text in a field"],
];
/** Decided by the PALETTE, not the style: reported apart, so a style is not blamed for an accent. */
const ACCENT = [["--primary-foreground", "--primary", 4.5, "label on a primary button"]];
/** Not text: reported, never failing. */
const SOFT = [["--line-control", "--surface-page", 3, "a field's outline against the page"]];

let browser;
try {
  browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
} catch (error) {
  console.error(`No Chromium to launch (${String(error).split("\n")[0]}).\nRun: pnpm exec playwright install chromium`);
  process.exit(2);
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

  const results = await page.evaluate(
    ([pairs, soft, accent]) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const probe = document.createElement("span");
      document.body.append(probe);
      /** The colour a custom property paints, over an optional backdrop, as sRGB. */
      const paint = (name, under) => {
        ctx.clearRect(0, 0, 1, 1);
        if (under) {
          ctx.fillStyle = `rgb(${under.join(",")})`;
          ctx.fillRect(0, 0, 1, 1);
        }
        probe.style.color = `var(${name})`;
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
      const measure = ([fg, bg, min, label]) => {
        const back = paint(bg, page).rgb;
        const front = paint(fg, back).rgb;
        const [hi, lo] = [lum(front), lum(back)].sort((a, b) => b - a);
        return { fg, bg, min, label, ratio: (hi + 0.05) / (lo + 0.05) };
      };
      const result = { text: pairs.map(measure), soft: soft.map(measure), accent: accent.map(measure) };
      probe.remove();
      return result;
    },
    [PAIRS, SOFT, ACCENT],
  );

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
