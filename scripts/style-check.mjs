#!/usr/bin/env node
/**
 * Checks every design style (`registry/core/styles/skins/<id>.css`) against
 * the style contract (`docs/style-contract.md`). Static: it reads the files,
 * it does not open a browser (`pnpm style:audit` does that).
 *
 *   node scripts/style-check.mjs           all styles
 *   node scripts/style-check.mjs notion    one style
 *
 * A style passes when:
 *  - its header has @id (= file name), @name, a one-line @description, 2-3
 *    @swatch colours, a valid @kind, and defaults (@palette, @icons, @font-*,
 *    @texture) that exist;
 *  - every rule is scoped to `[data-skin="<id>"]`, so it can never leak into
 *    another style;
 *  - its root rules (the light one and the dark one) set only roles, the
 *    listed component tokens, or its own private `--<id>-*` variables, and
 *    never read a shadcn alias (`var(--background)`: a cycle);
 *  - recipes live in `@layer bibz-recipes`, target parts by `data-slot`, and
 *    draw corners, shadows and colours from roles (a literal would ignore the
 *    theme's tweaks).
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { palettes, readHeader } from "./theme-sync.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "registry/core/styles/skins");
const { ALIAS_TOKENS, STYLE_COMPONENT_TOKENS, THEME_ROLES } = await import(join(root, "registry/core/lib/roles.ts"));
const { FONTS } = await import(join(root, "registry/core/lib/fonts.ts"));
const { ICON_SETS, ICON_STROKES } = await import(join(root, "registry/core/lib/icons/store.ts"));

const ALLOWED = new Set([...THEME_ROLES, ...STYLE_COMPONENT_TOKENS]);
const ALIASES = new Set(ALIAS_TOKENS.filter((t) => !STYLE_COMPONENT_TOKENS.includes(t)));
const { NERVES } = await import(join(root, "registry/core/lib/engine/nerves.ts"));
const { RENDERS } = await import(join(root, "registry/core/lib/engine/render.ts"));
// material.ts imports its neighbours without an extension, which Node cannot follow: read its ids.
const MATERIALS = [
  ...readFileSync(join(root, "registry/core/lib/engine/material.ts"), "utf8").matchAll(
    /^\s{4}id: "([a-z]+)",\n\s{4}name:/gm,
  ),
].map((m) => ({ id: m[1] }));
const PALETTE_IDS = new Set(["default", ...palettes.map((p) => p.id)]);
const FONT_IDS = new Set(FONTS.map((f) => f.id));

/** A tiny CSS reader: nested `{ prelude, body | children }`, comments removed. */
function parse(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let i = 0;
  function rules() {
    const out = [];
    let start = i;
    while (i < src.length) {
      const c = src[i];
      if (c === "{") {
        const prelude = src.slice(start, i).trim().replace(/\s+/g, " ");
        i++;
        const bodyStart = i;
        const children = rules();
        const body = src.slice(bodyStart, i - 1);
        out.push({ prelude, body, children });
        start = i;
      } else if (c === "}") {
        i++;
        return out;
      } else if (c === ";") {
        i++;
        start = i;
      } else i++;
    }
    return out;
  }
  return rules();
}

const LITERAL_IN_RECIPE = /^(border(-[a-z]+)*-radius|box-shadow|background(-color)?|color|border(-[a-z]+)?-color)$/;

/** A selector list split on its top-level commas (not those inside `:is(…)`, `:not(…)`). */
function topLevel(list) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === "(") depth++;
    else if (list[i] === ")") depth--;
    else if (list[i] === "," && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...out, list.slice(start).trim()];
}

const declsOf = (body) =>
  [...body.replace(/\{[\s\S]*\}/g, "").matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]);

function check(id) {
  const errors = [];
  const err = (m) => errors.push(m);
  const css = readFileSync(join(dir, `${id}.css`), "utf8");
  const field = readHeader(css);

  if (field("id") !== id) err(`@id must be "${id}" (the file name)`);
  if (!field("name")) err("@name is missing");
  const description = field("description");
  if (!description) err("@description is missing");
  else if (description.length > 180) err("@description must be one line, 180 characters at most");
  const swatch = (field("swatch") ?? "").match(/(oklch|rgb|hsl)\([^)]*\)|#[0-9a-fA-F]{3,8}/g) ?? [];
  if (swatch.length < 2 || swatch.length > 3) err("@swatch needs 2 or 3 colours");
  if (!["brand", "aesthetic"].includes(field("kind") ?? "")) err("@kind must be brand or aesthetic");
  if (field("palette") && !PALETTE_IDS.has(field("palette"))) err(`@palette "${field("palette")}" is not a palette`);
  if (field("icons")) {
    const [set, stroke = "regular"] = field("icons").split(/\s+/);
    if (!ICON_SETS.includes(set)) err(`@icons set "${set}" is not one of ${ICON_SETS.join(", ")}`);
    if (!ICON_STROKES.includes(stroke)) err(`@icons stroke "${stroke}" is not one of ${ICON_STROKES.join(", ")}`);
  }
  for (const role of ["body", "display", "code"]) {
    const font = field(`font-${role}`);
    if (font && !FONT_IDS.has(font)) err(`@font-${role} "${font}" is not in lib/fonts.ts`);
  }
  for (const [name, known] of [
    ["nerves", NERVES],
    ["render", RENDERS],
    ["material", MATERIALS],
  ]) {
    const value = field(name);
    if (value && !known.some((o) => o.id === value))
      err(`@${name} "${value}" is not one of ${known.map((o) => o.id).join(", ")}`);
  }
  if (field("texture") && !(Number(field("texture")) >= 0 && Number(field("texture")) <= 2.2)) {
    err("@texture must be between 0 and 2.2");
  }

  const scope = `[data-skin="${id}"]`;
  const rootLight = `[data-skin="${id}"][data-skin]`;
  const rootDark = `:is(.dark, .dark :not([data-light], [data-light] *))[data-skin="${id}"][data-skin]`;
  const privatePrefix = `--${id}-`;

  const recipeScope = `@scope (${scope}) to ([data-skin]:not(${scope}))`;

  function walk(rules, inRecipes, scoped = false) {
    for (const rule of rules) {
      if (rule.prelude.startsWith("@layer")) {
        if (rule.prelude !== "@layer bibz-recipes") err(`${rule.prelude}: recipes go in "@layer bibz-recipes"`);
        walk(rule.children, true);
        continue;
      }
      if (rule.prelude.startsWith("@keyframes")) continue;
      if (rule.prelude.startsWith("@scope")) {
        if (rule.prelude !== recipeScope) err(`${rule.prelude}: write "${recipeScope}"`);
        walk(rule.children, inRecipes, true);
        continue;
      }
      if (rule.prelude.startsWith("@")) {
        walk(rule.children, inRecipes, scoped);
        continue;
      }
      for (const selector of topLevel(rule.prelude)) {
        if (inRecipes && !scoped) err(`"${selector}" must be inside "${recipeScope}"`);
        else if (!selector.includes(scoped ? ":scope" : scope))
          err(`"${selector}" is not scoped to ${scoped ? ":scope" : scope}`);
        if (inRecipes && !selector.includes("[data-slot")) err(`recipe "${selector}" must target a part by data-slot`);
      }
      const isRoot = rule.prelude === rootLight || rule.prelude === rootDark;
      for (const [prop, value] of declsOf(rule.body)) {
        if (isRoot) {
          if (!prop.startsWith("--")) err(`${rule.prelude}: "${prop}" — a root rule sets custom properties only`);
          else if (!ALLOWED.has(prop) && !prop.startsWith(privatePrefix)) {
            err(`"${prop}" is not a role; use a role, a component token, or a private ${privatePrefix}* variable`);
          }
        } else if (
          inRecipes &&
          LITERAL_IN_RECIPE.test(prop) &&
          !/var\(|^(0|none|transparent|inherit|currentcolor)$/i.test(value)
        ) {
          // Tweaks (radius, shadow, exact colours) reach a component through its roles only.
          err(`recipe "${rule.prelude}" sets "${prop}: ${value}"; read a role so the theme's tweaks reach it`);
        } else if (!inRecipes && !prop.startsWith("--") && !rule.prelude.includes("[data-slot")) {
          // A scoped rule outside the recipes layer may still set roles on a subtree; real
          // properties on components belong to recipes.
          if (!/^(transition|animation|backdrop-filter|-webkit-backdrop-filter)/.test(prop) && !inMediaOnly(rule)) {
            err(`"${rule.prelude}" sets "${prop}" outside @layer bibz-recipes`);
          }
        }
        for (const ref of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
          if (ALIASES.has(ref[1])) err(`"${prop}" reads the alias ${ref[1]}; read the role behind it`);
        }
      }
      walk(rule.children, inRecipes, scoped);
    }
  }
  const inMediaOnly = () => false;
  walk(parse(css), false);
  return errors;
}

const only = process.argv[2];
const ids = readdirSync(dir)
  .filter((f) => f.endsWith(".css") && f !== "index.css")
  .map((f) => f.slice(0, -4))
  .filter((id) => !only || id === only);
if (ids.length === 0) {
  console.error(`style-check: no style named "${only}"`);
  process.exit(1);
}
let failed = 0;
for (const id of ids) {
  const errors = check(id);
  if (errors.length) {
    failed++;
    console.error(`✗ ${id}\n${[...new Set(errors)].map((e) => `    - ${e}`).join("\n")}`);
  } else console.log(`✓ ${id}`);
}
if (failed) process.exit(1);
console.log(`style-check: ${ids.length} style(s) OK`);
