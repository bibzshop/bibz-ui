#!/usr/bin/env node
/**
 * Contact sheets: every demo under one theme, twelve to an image, to judge the library with
 * the eye instead of component by component. Needs `pnpm dev`.
 *
 *   node scripts/sheet.mjs [name…] [--family base] [--skin glass] [--theme '{"material":"liquid"}']
 *                          [--mode light|dark] [--out .sheets] [--tag flat] [--cols 3] [--rows 4]
 *                          [--width 800] [--height 500] [--url http://localhost:5175]
 *
 * `--theme` is theme JSON (docs/engine.md). `PW_CHANNEL=chrome` uses the installed Chrome.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt, positionals: names } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string", default: "http://localhost:5175" },
    family: { type: "string" },
    skin: { type: "string", default: "flat" },
    theme: { type: "string", default: "{}" },
    mode: { type: "string", default: "light" },
    out: { type: "string", default: join(root, ".sheets") },
    tag: { type: "string" },
    cols: { type: "string", default: "3" },
    rows: { type: "string", default: "4" },
    width: { type: "string", default: "800" },
    height: { type: "string", default: "500" },
    wait: { type: "string", default: "1100" },
    workers: { type: "string", default: "4" },
  },
});

if (!(await fetch(opt.url).catch(() => null))) {
  console.error(`Cannot reach ${opt.url}. Start the site first: pnpm dev`);
  process.exit(2);
}

const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const items = read("registry.json")
  .include.filter((path) => path.startsWith("registry/") && !/\/(core|themes)\//.test(path))
  .flatMap((path) => read(path).items.map((item) => ({ ...item, family: path.split("/")[1] })))
  .filter((item) => !item.meta?.internal)
  .filter((item) => (names.length ? names.includes(item.name) : !opt.family || item.family === opt.family))
  .sort((a, b) => (names.length ? names.indexOf(a.name) - names.indexOf(b.name) : 0));

const theme = { skin: opt.skin, mode: opt.mode, ...JSON.parse(opt.theme) };
const tag = opt.tag ?? `${theme.skin}-${theme.mode}${opt.family ? `-${opt.family}` : ""}`;
const [cols, rows, width, height] = [opt.cols, opt.rows, opt.width, opt.height].map(Number);
mkdirSync(opt.out, { recursive: true });

const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const context = await browser.newContext({ viewport: { width, height }, colorScheme: theme.mode });
await context.addInitScript((value) => localStorage.setItem("bibz-theme", value), JSON.stringify(theme));

const shots = new Map();
const queue = [...items];
await Promise.all(
  Array.from({ length: Number(opt.workers) }, async () => {
    const page = await context.newPage();
    for (let item = queue.shift(); item; item = queue.shift()) {
      try {
        await page.goto(`${opt.url}/preview/${item.name}`, { waitUntil: "load", timeout: 15_000 });
        await page.waitForTimeout(Number(opt.wait));
        shots.set(item.name, (await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64"));
      } catch (error) {
        console.error(`${item.name}: ${String(error).split("\n")[0]}`);
      }
    }
    await page.close();
  }),
);

const cell = Math.floor(1560 / cols);
const sheet = await browser.newPage({ viewport: { width: 1560, height: 800 } });
for (let at = 0, n = 1; at < items.length; at += cols * rows, n++) {
  const part = items.slice(at, at + cols * rows);
  await sheet.setContent(
    `<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);gap:2px;background:#888;font:600 12px system-ui}
     figure{margin:0;position:relative;background:#fff}img{display:block;width:100%;height:${Math.round((cell * height) / width)}px;object-fit:cover}
     figcaption{background:#111;color:#fff;padding:2px 6px}</style>` +
      part
        .map(
          (i) =>
            `<figure><figcaption>${i.family}/${i.name}</figcaption><img src="${shots.has(i.name) ? `data:image/jpeg;base64,${shots.get(i.name)}` : ""}"></figure>`,
        )
        .join(""),
  );
  const path = join(opt.out, `${tag}-${String(n).padStart(2, "0")}.png`);
  await sheet.screenshot({ path, fullPage: true });
  console.log(`${path}  ${part.map((i) => i.name).join(" ")}`);
}
await browser.close();
