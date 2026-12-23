#!/usr/bin/env node
/**
 * One photograph per style of the specimen page (`/specimen`), with everything the style proposes
 * (palette, fonts, icons, render, nerves), in light and in dark. Needs `pnpm dev`.
 *
 *   node scripts/specimen.mjs clay glass [--mode light|dark|both] [--theme '{"render":"dot"}']
 *                             [--out .sheets/specimen] [--url http://localhost:5175] [--scale 1]
 *
 * No name: every style. `PW_CHANNEL=chrome` uses the installed Chrome.
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { SKINS } = await import(join(root, "registry/core/lib/theme-options.ts"));
const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string", default: "http://localhost:5175" },
    mode: { type: "string", default: "both" },
    theme: { type: "string", default: "{}" },
    out: { type: "string", default: join(root, ".sheets/specimen") },
    tag: { type: "string", default: "" },
    scale: { type: "string", default: "1" },
  },
});
const ids = positionals.length ? positionals : SKINS.map((s) => s.id);
const modes = opt.mode === "both" ? ["light", "dark"] : [opt.mode];
mkdirSync(opt.out, { recursive: true });

const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const jobs = ids.flatMap((id) => modes.map((mode) => ({ id, mode })));
async function work() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { id, mode } = job;
    const { nerves: _n, render: _r, material: _m, ...proposed } = SKINS.find((s) => s.id === id)?.defaults ?? {};
    const theme = { skin: id, mode, ...proposed, ...JSON.parse(opt.theme) };
    const context = await browser.newContext({
      viewport: { width: 1500, height: 1060 },
      deviceScaleFactor: Number(opt.scale),
      colorScheme: mode,
    });
    await context.addInitScript((value) => localStorage.setItem("bibz-theme", value), JSON.stringify(theme));
    const page = await context.newPage();
    page.on("pageerror", (error) => console.error(`${id} ${mode}: ${error.message}`));
    await page.goto(`${opt.url}/specimen`, { waitUntil: "load", timeout: 20_000 });
    await page.waitForSelector("[data-slot=chart]", { timeout: 10_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2200);
    const path = join(opt.out, `${id}-${mode}${opt.tag ? `-${opt.tag}` : ""}.png`);
    await page.screenshot({ path });
    console.log(path);
    await context.close();
  }
}
await Promise.all(Array.from({ length: 4 }, work));
await browser.close();
