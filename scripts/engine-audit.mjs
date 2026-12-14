#!/usr/bin/env node
/**
 * Lists the component files that break the engine contract (docs/engine.md):
 *
 *   surface   a ground colour (bg-card, bg-popover, bg-surface-*) without its
 *             `surface-<level>` utility in the same class string
 *   overlay   `data-[state=open]:animate-in` without the closing half
 *   raw       a raw colour in a class string (bg-white, text-black, #hex, rgb())
 *   timing    a numeric duration or a raw easing instead of a role
 *
 * `node scripts/engine-audit.mjs [--json] [family…]`. Exit code 0 always: the
 * audit guides the migration, it does not gate CI (yet).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const args = process.argv.slice(2);
const json = args.includes("--json");
const families = args.filter((a) => !a.startsWith("--"));

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") && !p.endsWith(".test.tsx") ? [p] : [];
  });

const registry = join(root, "registry");
const dirs = readdirSync(registry)
  .filter((f) => !["core", "themes"].includes(f) && (!families.length || families.includes(f)))
  .map((f) => join(registry, f, "ui"))
  .filter((d) => {
    try {
      return statSync(d).isDirectory();
    } catch {
      return false;
    }
  });

const GROUND =
  /(?:^|\s)(?:[\w:[\]=-]*:)?bg-(card|popover|surface-(?:raised|overlay|floating|base|sunken))(?:\/\d+)?(?=\s|$)/;
const SURFACE = /(?:^|\s)(?:[\w:[\]=-]*:)?surface-(card|raised|overlay|floating|base|sunken|rail|page|scrim)(?=\s|$)/;
const RAW =
  /(?:^|\s)(?:[\w:[\]=-]*:)?(?:bg|text|border|from|to|via|fill|stroke|ring|shadow)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?:\/\d+)?(?=\s|$)|#[0-9a-fA-F]{3,8}\b|rgba?\(/;
const TIMING = /(?:^|\s)(?:[\w:[\]=-]*:)?(?:duration-\d+|ease-(?:in|out|in-out|linear)|ease-\[)(?=\s|$)/;

const strings = (src) => {
  const out = [];
  const re = /"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    const s = m[1] ?? m[2] ?? m[3] ?? "";
    if (/\s/.test(s) || /^(bg|text|surface|data-|animate)/.test(s)) out.push({ s, at: m.index });
  }
  return out;
};

const report = [];
for (const dir of dirs)
  for (const file of walk(dir)) {
    const src = readFileSync(file, "utf8");
    const line = (at) => src.slice(0, at).split("\n").length;
    const issues = [];
    for (const { s, at } of strings(src)) {
      const ground = s.match(GROUND);
      if (ground && !SURFACE.test(s)) issues.push({ rule: "surface", line: line(at), text: ground[0].trim() });
      if (s.includes("data-[state=open]:animate-in") && !s.includes("animate-out"))
        issues.push({ rule: "overlay", line: line(at), text: "animate-in without animate-out" });
      const raw = s.match(RAW);
      if (raw) issues.push({ rule: "raw", line: line(at), text: raw[0].trim() });
      const timing = s.match(TIMING);
      if (timing) issues.push({ rule: "timing", line: line(at), text: timing[0].trim() });
    }
    if (issues.length) report.push({ file: relative(root, file), issues });
  }

if (json) console.log(JSON.stringify(report, null, 2));
else {
  const count = (rule) => report.reduce((n, r) => n + r.issues.filter((i) => i.rule === rule).length, 0);
  for (const r of report) {
    console.log(r.file);
    for (const i of r.issues) console.log(`  ${r.file}:${i.line}  ${i.rule.padEnd(8)} ${i.text}`);
  }
  console.log(
    `\nengine-audit: ${report.length} file(s); surface ${count("surface")}, overlay ${count("overlay")}, raw ${count("raw")}, timing ${count("timing")}`,
  );
}
