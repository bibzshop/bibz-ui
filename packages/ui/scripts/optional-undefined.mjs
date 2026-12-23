/**
 * Adds `| undefined` to every optional property of the emitted declarations, so a
 * consumer compiled with `exactOptionalPropertyTypes` may pass `undefined` where
 * the library accepts "not set" (`tone={maybeTone}`). TypeScript 7 has no
 * transformer API: the .d.ts files are parsed and patched in place.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "@babel/parser";

const NEEDS_PARENS = new Set(["TSFunctionType", "TSConstructorType", "TSConditionalType", "TSInferType"]);

function hasUndefined(type) {
  if (type.type === "TSUndefinedKeyword" || type.type === "TSAnyKeyword" || type.type === "TSUnknownKeyword")
    return true;
  return type.type === "TSUnionType" && type.types.some(hasUndefined);
}

function walk(node, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "leadingComments" || key === "trailingComments") continue;
    const value = node[key];
    if (Array.isArray(value)) for (const child of value) walk(child, visit);
    else if (value && typeof value === "object") walk(value, visit);
  }
}

export function patch(code) {
  if (!code.includes("?:")) return code;
  const ast = parse(code, { sourceType: "module", plugins: [["typescript", { dts: true }], "jsx"] });
  const edits = [];
  walk(ast.program, (node) => {
    if (node.type !== "TSPropertySignature" || !node.optional || !node.typeAnnotation) return;
    const type = node.typeAnnotation.typeAnnotation;
    if (hasUndefined(type)) return;
    if (NEEDS_PARENS.has(type.type)) edits.push([type.start, "("], [type.end, ") | undefined"]);
    else edits.push([type.end, " | undefined"]);
  });
  edits.sort((a, b) => b[0] - a[0]);
  let out = code;
  for (const [at, text] of edits) out = out.slice(0, at) + text + out.slice(at);
  return out;
}

export function patchDir(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) patchDir(path);
    else if (name.endsWith(".d.ts")) writeFileSync(path, patch(readFileSync(path, "utf8")));
  }
}
