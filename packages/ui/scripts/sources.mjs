/**
 * What the package build reads from the registry sources: the families, the exports
 * of a file (barrels), its relative imports as an ES module needs them (`./x.js`) and
 * whether a React Server Component may only meet it through `"use client"`.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "@babel/parser";

export const FAMILIES = [
  "core",
  "base",
  "ai",
  "data",
  "fx",
  "gantt",
  "motion",
  "patterns",
  "agents",
  "editor",
  "whiteboard",
  "blocks",
  "flow",
  "graph",
  "three",
];

export const depName = (d) => (d.startsWith("@") ? `@${d.slice(1).split("@")[0]}` : d.split("@")[0]);

const program = (code, jsx = true) =>
  parse(code, { sourceType: "module", plugins: jsx ? ["typescript", "jsx"] : ["typescript"] }).program;

/**
 * `[{ name, type, from?, as? }]` for every named export written in a file (`export *`
 * excepted); `from` and `as` when it passes on `as` from another module.
 */
export function exportsOf(code, jsx) {
  const out = [];
  const { body } = program(code, jsx);
  const imported = new Map();
  for (const s of body)
    if (s.type === "ImportDeclaration")
      for (const x of s.specifiers)
        if (x.type === "ImportSpecifier") imported.set(x.local.name, { from: s.source.value, as: x.imported.name });
  for (const s of body) {
    if (s.type !== "ExportNamedDeclaration") continue;
    for (const x of s.specifiers)
      out.push({
        name: x.exported.name,
        type: s.exportKind === "type" || x.exportKind === "type",
        ...(s.source ? { from: s.source.value, as: x.local.name } : imported.get(x.local.name)),
      });
    const d = s.declaration;
    if (!d) continue;
    if (d.type === "VariableDeclaration")
      for (const v of d.declarations) if (v.id.type === "Identifier") out.push({ name: v.id.name, type: false });
    if (d.id?.type === "Identifier") out.push({ name: d.id.name, type: /^TS(Interface|TypeAlias)/.test(d.type) });
  }
  return out;
}

const HOOK = /(?:^|[^\w$.]|React\.)(?:use[A-Z]\w*(?:<[^()]*>)?\s*\(|use\()/;
const CLIENT_API = /\b(?:createContext|forwardRef|PureComponent)\b|\bextends\s+(?:React\.)?Component\b/;
const HANDLER = /\son[A-Z]\w*=\{/;
const DIRECTIVE = /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*["']use client["']/;
/** Called from the server too (`cn`, `themeScript`): what needs the browser in them is only called there. */
const SERVER_SAFE = new Set(["core/lib/utils", "core/lib/theme", "core/lib/theme-script"]);

const ICONS = "core/lib/icons/index";
let icons;
/** `Name` (or `NameIcon`) → `{ name, path }`, its Lucide name and module, from the generated icon module. */
function iconTable(code) {
  if (icons) return icons;
  const modules = new Map(
    [...code.matchAll(/^import (\w+) from "(lucide-react\/icons\/[^"]+)";$/gm)].map((m) => [m[1], m[2]]),
  );
  icons = new Map(
    [...code.matchAll(/^export const (\w+) = .*?swappable\("(\w+)", (\w+)\);$/gm)].map((m) => [
      m[1],
      { name: m[2], path: modules.get(m[3]) },
    ]),
  );
  for (const m of code.matchAll(/^export const (\w+) = (\w+);$/gm))
    if (icons.has(m[2])) icons.set(m[1], icons.get(m[2]));
  return icons;
}

/**
 * A component's icons without the icon module: `import { X } from "…/icons"` becomes
 * Lucide's own file and a local `swappable("X", …)`. Turbopack does not drop what a module
 * does not use, so going through the module of the 1,900 icons cost 170 kB per page.
 */
export function inlineIcons(key, { code, jsx, resolve }, iconCode) {
  if (key.startsWith("core/lib/icons/")) return code;
  const table = iconTable(iconCode);
  let out = code;
  for (const s of program(code, jsx).body.toReversed()) {
    if (s.type !== "ImportDeclaration" || s.importKind === "type" || resolve(s.source.value) !== ICONS) continue;
    const imports = [];
    const consts = [];
    const rest = [];
    for (const x of s.specifiers) {
      const icon = x.importKind !== "type" && x.type === "ImportSpecifier" && table.get(x.imported.name);
      if (!icon) {
        rest.push(code.slice(x.start, x.end));
        continue;
      }
      imports.push(`import Lucide${x.local.name} from "${icon.path}";`);
      consts.push(`const ${x.local.name} = /* @__PURE__ */ swappable("${icon.name}", Lucide${x.local.name});`);
    }
    if (!consts.length) continue;
    if (rest.length) imports.push(`import { ${rest.join(", ")} } from "${s.source.value}";`);
    imports.push('import { swappable } from "@/registry/core/lib/icons/swappable";');
    out = out.slice(0, s.start) + imports.join("\n") + out.slice(s.end);
    const body = program(out, jsx).body;
    const last = body.findLast((n) => n.type === "ImportDeclaration");
    out = `${out.slice(0, last.end)}\n${consts.join("\n")}${out.slice(last.end)}`;
  }
  return out;
}

/**
 * The files (keys of `sources`, `{ code, imports }`) that need `"use client"`: those that
 * say it, those that use a hook, a context or an event handler, and those that call or read
 * a plain value (`buttonVariants`, a constant) of such a file, which a server cannot.
 */
export function clientFiles(sources) {
  const client = new Set();
  const values = new Map();
  for (const [key, { code, jsx, resolve }] of sources) {
    if (DIRECTIVE.test(code)) client.add(key);
    if (SERVER_SAFE.has(key)) continue;
    const bare = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    if (HOOK.test(bare) || CLIENT_API.test(bare) || HANDLER.test(bare)) client.add(key);
    const plain = new Set();
    for (const s of program(code, jsx).body) {
      if (s.type !== "ImportDeclaration" || s.importKind === "type") continue;
      const from = resolve(s.source.value);
      if (!from) continue;
      if (
        s.specifiers.some(
          (x) => x.importKind !== "type" && !/^[A-Z][A-Za-z0-9]*[a-z]/.test(x.imported?.name ?? x.local.name),
        )
      )
        plain.add(from);
    }
    values.set(key, plain);
  }
  for (let grew = true; grew; ) {
    grew = false;
    for (const [key, plain] of values)
      if (!client.has(key) && [...plain].some((p) => client.has(p))) {
        client.add(key);
        grew = true;
      }
  }
  return client;
}

export const withDirective = (code) => (DIRECTIVE.test(code) ? code : `"use client";\n${code}`);

/** The comment a source opens with: how to use it. */
export const headerOf = (code) => /^\s*(?:["']use client["'];?\s*)?(\/\*\*[\s\S]*?\*\/)/.exec(code)?.[1] ?? "";

const KEPT = /^\s*[!#@]|@license|@preserve|__PURE__|Ignore:|webpack/;

/** Two packages without an `exports` map: Node wants the file itself. */
const BARE = [
  [/(from ")(graphology-layout\/\w+)"/g, '$1$2.js"'],
  [/(from "react-big-calendar\/lib\/addons\/dragAndDrop)"/g, '$1/index.js"'],
];

/** The emitted JS as it ships: no comments (the declarations keep the docs editors show), imports Node resolves. */
export function finishJs(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) finishJs(path);
    if (!e.name.endsWith(".js")) continue;
    const emitted = readFileSync(path, "utf8");
    const code = BARE.reduce((c, [from, to]) => c.replace(from, to), emitted);
    const comments = /\/[/*]/.test(code) ? parse(code, { sourceType: "module" }).comments : [];
    let out = "";
    let at = 0;
    for (const c of comments) {
      if (KEPT.test(c.value)) continue;
      const line = code.lastIndexOf("\n", c.start - 1) + 1;
      const whole = !code.slice(line, c.start).trim() && /[\r\n]/.test(code[c.end] ?? "\n");
      out += code.slice(at, whole ? Math.max(at, line) : c.start);
      at = whole ? c.end + 1 : c.end;
    }
    out += code.slice(at);
    if (out !== emitted) writeFileSync(path, out);
  }
}
