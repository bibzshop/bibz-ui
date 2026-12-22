#!/usr/bin/env node
/**
 * Opens every component's demo in a real browser and reports what a person would trip on:
 * console errors, sideways scroll, clipped or escaping content, text too small, targets too
 * small, and the axe-core rules (names, roles, contrast).
 *
 *   node scripts/ui-audit.mjs [name…] [--url http://localhost:5175] [--mode light|dark]
 *                             [--width 1280] [--skin flat] [--family base] [--shots <dir>] [--json <file>]
 *
 * Exits non-zero when a demo throws or scrolls sideways. Uses Playwright's Chromium, or
 * `PW_CHANNEL=chrome` for the installed Chrome.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt, positionals: names } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string", default: "http://localhost:5175" },
    mode: { type: "string", default: "light" },
    width: { type: "string", default: "1280" },
    skin: { type: "string" },
    family: { type: "string" },
    shots: { type: "string" },
    json: { type: "string" },
    wait: { type: "string", default: "900" },
    workers: { type: "string", default: String(Math.min(6, Math.max(2, cpus().length >> 1))) },
  },
});

const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const items = read("registry.json")
  .include.filter((path) => path.startsWith("registry/") && !/\/(core|themes)\//.test(path))
  .flatMap((path) => read(path).items.map((item) => ({ ...item, family: path.split("/")[1] })))
  .filter((item) => !item.meta?.internal)
  .filter((item) => (names.length ? names.includes(item.name) : !opt.family || item.family === opt.family));

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
if (opt.shots) mkdirSync(opt.shots, { recursive: true });

/** Runs in the page: geometry a screenshot reader would call broken. */
function inspect() {
  const label = (el) => {
    const slot = el.closest("[data-slot]")?.getAttribute("data-slot");
    return `${el.tagName.toLowerCase()}${slot ? `[${slot}]` : ""} "${(el.textContent ?? "").trim().slice(0, 28)}"`;
  };
  const found = { clipped: [], escaping: [], tiny: [], target: [] };
  for (const el of document.querySelectorAll("#root *")) {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || style.visibility === "hidden" || style.opacity === "0") continue;
    if (el.closest("[aria-hidden=true], [inert], svg, .sr-only, canvas")) continue;
    const ownText = [...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim());
    if (ownText) {
      if (Number.parseFloat(style.fontSize) < 11) found.tiny.push(`${style.fontSize} ${label(el)}`);
      const cut =
        el.scrollWidth - el.clientWidth > 2 && style.overflowX === "hidden" && style.textOverflow !== "ellipsis";
      if (cut && style.webkitLineClamp === "none" && box.width > 4) found.clipped.push(label(el));
    }
    const parent = el.parentElement;
    if (parent && style.position === "static" && style.transform === "none" && style.display !== "inline") {
      const outer = parent.getBoundingClientRect();
      const margins = Number.parseFloat(style.marginLeft) < 0 || Number.parseFloat(style.marginRight) < 0;
      if (
        outer.width > 24 &&
        box.right - outer.right > 3 &&
        !margins &&
        getComputedStyle(parent).overflowX === "visible"
      )
        found.escaping.push(`${Math.round(box.right - outer.right)}px ${label(el)}`);
    }
    if (el.matches("button, [role=button], a[href], input:not([type=hidden]), select") && ownText === false)
      if (box.width < 20 || box.height < 20)
        found.target.push(`${Math.round(box.width)}x${Math.round(box.height)} ${label(el)}`);
  }
  for (const key of Object.keys(found)) found[key] = [...new Set(found[key])].slice(0, 6);
  // The preview's ground scrolls sideways on its own: read it, not only the page.
  const grounds = [document.documentElement, ...document.querySelectorAll("[data-preview-ground]")];
  return { ...found, sideways: Math.max(...grounds.map((el) => el.scrollWidth - el.clientWidth)) };
}

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
const context = await browser.newContext({
  viewport: { width: Number(opt.width), height: 800 },
  colorScheme: opt.mode,
  reducedMotion: "reduce",
});
await context.addInitScript((theme) => localStorage.setItem("bibz-theme", JSON.stringify(theme)), {
  mode: opt.mode,
  ...(opt.skin ? { skin: opt.skin } : {}),
});
const report = [];
const queue = [...items];
await Promise.all(
  Array.from({ length: Number(opt.workers) }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const page = await context.newPage();
      const errors = new Set();
      page.on("pageerror", (error) => errors.add(error.message.slice(0, 200)));
      page.on("console", (message) => message.type() === "error" && errors.add(message.text().slice(0, 200)));
      const entry = { name: item.name, family: item.family };
      try {
        await page.goto(`${opt.url}/preview/${item.name}`, {
          waitUntil: "load",
          timeout: 30_000,
        });
        await page.waitForTimeout(Number(opt.wait));
        Object.assign(entry, await page.evaluate(inspect));
        await page.evaluate(axe);
        entry.axe = await page.evaluate(async () => {
          const off = [
            "region",
            "page-has-heading-one",
            "landmark-one-main",
            "document-title",
            "html-has-lang",
            "landmark-unique",
            "landmark-no-duplicate-banner",
            "landmark-no-duplicate-main",
            "landmark-banner-is-top-level",
            "landmark-main-is-top-level",
            "landmark-contentinfo-is-top-level",
            "landmark-complementary-is-top-level",
            "heading-order",
            "bypass",
          ];
          const rules = Object.fromEntries(off.map((id) => [id, { enabled: false }]));
          const { violations } = await window.axe.run(document, { rules, resultTypes: ["violations"] });
          return violations.map((v) => `${v.id} x${v.nodes.length} ${v.nodes[0].target.join(" ").slice(0, 90)}`);
        });
        if (opt.shots) await page.screenshot({ path: join(opt.shots, `${item.name}.png`) });
      } catch (error) {
        errors.add(String(error).slice(0, 200));
      }
      entry.errors = [...errors];
      report.push(entry);
      await page.close();
    }
  }),
);
await browser.close();

report.sort((a, b) => a.family.localeCompare(b.family) || a.name.localeCompare(b.name));
if (opt.json) writeFileSync(opt.json, JSON.stringify(report, null, 2));
const KEYS = ["errors", "axe", "clipped", "escaping", "tiny", "target"];
for (const entry of report) {
  const lines = KEYS.flatMap((key) => (entry[key] ?? []).map((text) => `    ${key}: ${text}`));
  if (entry.sideways > 0) lines.unshift(`    sideways: ${entry.sideways}px`);
  if (lines.length) console.log(`${entry.family}/${entry.name}\n${lines.join("\n")}`);
}
const count = (test) => report.filter(test).length;
console.log(
  `\n${report.length} demos (${opt.mode}, ${opt.width}px${opt.skin ? `, ${opt.skin}` : ""}): ` +
    [`sideways ${count((e) => e.sideways > 0)}`, ...KEYS.map((key) => `${key} ${count((e) => e[key]?.length)}`)].join(
      " · ",
    ),
);
process.exit(count((e) => e.errors.length || e.sideways > 0) ? 1 : 0);
