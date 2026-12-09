#!/usr/bin/env node
/**
 * Generates the icon module: every Lucide icon, and its equivalent in Tabler,
 * Phosphor, Hugeicons and Remix where a confident one exists.
 *
 *   node scripts/icons/generate.mjs
 *
 * Sources of an equivalent, first match wins:
 *  1. `scripts/icons/map.json`: hand-checked overrides, keyed by Lucide name
 *     (no `Icon` suffix). A `null` value means "no equivalent: keep Lucide".
 *  2. the same name (or one of Lucide's own aliases for that drawing) in the
 *     set's naming: `IconChevronDown`, `ChevronDown`, `ChevronDownIcon`,
 *     `ChevronDown01Icon`, `RiChevronDownLine`;
 *  3. Hugeicons only: its own aliases that are Lucide names;
 *  4. the same, after a small synonym table (Search→MagnifyingGlass…).
 * Every candidate is checked against the installed packages with exact case
 * (one file per icon, never a barrel; Remix only ships a barrel, so its path
 * data is written into the chunks).
 * A name with no match keeps its Lucide drawing in that set.
 *
 * Writes:
 *   registry/core/lib/icons/icons.tsx              every icon (Lucide base)
 *   registry/core/lib/icons/sets/<set>/index.ts    the set's loaders
 *   registry/core/lib/icons/sets/<set>/core.tsx    icons the library's own components use (loaded on switch)
 *   registry/core/lib/icons/sets/<set>/<a-c>.tsx   the rest, by first letter (loaded on first use)
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const nm = join(root, "node_modules");
const outDir = join(root, "registry/core/lib/icons");
const overrides = JSON.parse(readFileSync(join(root, "scripts/icons/map.json"), "utf8"));
const SETS = ["tabler", "phosphor", "hugeicons", "remix"];
/** Letter groups for the lazy chunks: one chunk per group and per set. */
const GROUPS = ["a-b", "c", "d-f", "g-l", "m-o", "p-r", "s", "t-z"];

// Exact file names, case-sensitive on every OS (macOS's file system is not).
const filesIn = (dir, ext) =>
  new Set(
    readdirSync(join(nm, dir))
      .filter((f) => f.endsWith(ext))
      .map((f) => f.slice(0, -ext.length)),
  );
const exportsOf = (source, fileRe) => {
  const byFile = new Map();
  for (const m of source.matchAll(new RegExp(`export \\{([^}]*)\\} from '${fileRe}'`, "g"))) {
    const names = m[1]
      .split(",")
      .map((p) => p.trim().split(/\s+as\s+/)[1])
      .filter(Boolean);
    byFile.set(m[2], [...(byFile.get(m[2]) ?? []), ...names]);
  }
  return byFile;
};
const kebab = (name) =>
  name
    .replace(/([a-z])([A-Z0-9])/g, "$1-$2")
    .replace(/([0-9])([A-Za-z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

// ── Lucide: every drawing, its canonical name and its aliases ─────────────
const lucideIndex = readFileSync(join(nm, "lucide-react/dist/esm/lucide-react.mjs"), "utf8");
const lucide = new Map(); // file → { name, aliases }
const lucideFileOf = new Map(); // any Lucide name → file
for (const [file, all] of exportsOf(lucideIndex, "\\./icons/([\\w-]+)\\.mjs")) {
  const names = all.filter((n) => !n.startsWith("Lucide") && !n.endsWith("Icon"));
  if (names.length === 0) continue;
  const name = names.find((n) => kebab(n) === file) ?? names[names.length - 1];
  lucide.set(file, { name, aliases: names.filter((n) => n !== name) });
  for (const n of names) lucideFileOf.set(n, file);
}

// ── the other sets' exact name lists ──────────────────────────────────────
const tablerFiles = filesIn("@tabler/icons-react/dist/esm/icons", ".mjs");
const phosphorFiles = filesIn("@phosphor-icons/react/dist/csr", ".es.js");
const hugeFiles = filesIn("@hugeicons/core-free-icons/dist/esm", ".js");
const hugeIndex = readFileSync(join(nm, "@hugeicons/core-free-icons/dist/esm/index.js"), "utf8");
const hugeAlias = new Map(); // alias → file
for (const [file, names] of exportsOf(hugeIndex, "\\./(\\w+)\\.js")) for (const n of names) hugeAlias.set(n, file);
const remixNames = new Set(
  [...readFileSync(join(nm, "@remixicon/react/index.d.ts"), "utf8").matchAll(/declare const (Ri\w+)/g)].map(
    (m) => m[1],
  ),
);
const hugeFile = (n) => (hugeFiles.has(n) ? n : hugeAlias.get(n));
const names = {
  tabler: [...tablerFiles],
  phosphor: [...phosphorFiles],
  // Real drawings only: Hugeicons' aliases are search tags, handled apart.
  hugeicons: [...hugeFiles],
  remix: [...remixNames],
};
// Exact name first, then a case-insensitive one if it is unique (`ArrowDownAz` / `ArrowDownAZ`).
const resolve = Object.fromEntries(
  Object.entries(names).map(([set, list]) => {
    const exact = new Set(list);
    const lower = new Map();
    for (const n of list) lower.set(n.toLowerCase(), lower.has(n.toLowerCase()) ? null : n);
    return [set, (n) => (exact.has(n) ? n : (lower.get(n.toLowerCase()) ?? undefined))];
  }),
);
/** How a set spells a base name, most faithful first. */
const spell = {
  tabler: (b) => [`Icon${b}`],
  phosphor: (b) => [b],
  // Hugeicons numbers its variants (ArrowDown01 is a chevron): a Lucide number means something else.
  hugeicons: (b) => (/[0-9]$/.test(b) ? [] : [`${b}Icon`, `${b}01Icon`]),
  remix: (b) => {
    const chevron = b.match(/^Chevron(Up|Down|Left|Right)$/);
    return chevron ? [`RiArrow${chevron[1]}SLine`] : [`Ri${b}Line`];
  },
};
const BRANDS = new Set(
  "Chrome Chromium Codepen Codesandbox Dribbble Facebook Figma Framer Github Gitlab Instagram Linkedin Pocket Slack Trello Twitch Twitter Youtube".split(
    " ",
  ),
);
const brand = {
  tabler: (b) => `IconBrand${b}`,
  phosphor: (b) => `${b}Logo`,
  hugeicons: (b) => `${b}Icon`,
  remix: (b) => `Ri${b}Line`,
};

// Token synonyms, tried after the names themselves. Every result is still
// checked against the set, so a synonym only helps where the set uses that word.
// A plain list applies to every set; an object names the sets it applies to.
const SYNONYMS = {
  Search: ["MagnifyingGlass"],
  Settings: ["Gear"],
  Chevron: ["Caret"],
  Chevrons: ["CaretDouble"],
  Trash: ["Delete", "DeleteBin"],
  Mail: ["Envelope"],
  Message: ["Chat"],
  Off: ["Slash"],
  Mic: ["Microphone"],
  Video: ["VideoCamera"],
  Loader: ["Spinner"],
  Ellipsis: ["DotsThree"],
  Filter: ["Funnel"],
  Plus: ["Add"],
  Minus: ["Subtract"],
  X: ["Close"],
  Image: ["Picture"],
  Pencil: ["PencilSimple"],
  Menu: ["List"],
  Home: ["House"],
  House: ["Home"],
  Share: ["ShareNetwork"],
  Refresh: ["ArrowsClockwise"],
  Copy: ["FileCopy"],
  Smartphone: ["DeviceMobile"],
  Tablet: ["DeviceTablet"],
  Tv: ["DeviceTv", "Television"],
  Gamepad: ["DeviceGamepad"],
  Watch: ["DeviceWatch"],
  Laptop: ["DeviceLaptop"],
  Monitor: { tabler: ["DeviceDesktop"] },
  Speaker: { tabler: ["DeviceSpeaker"] },
  Zap: { tabler: ["Bolt"], phosphor: ["Lightning"], remix: ["Flashlight"] },
  Sparkles: { phosphor: ["Sparkle"] },
  Wand: { phosphor: ["MagicWand"] },
  Ring: { phosphor: ["Ringing"] },
  Equal: { phosphor: ["Equals"] },
  Cast: { phosphor: ["Screencast"] },
  Film: { tabler: ["Movie"], phosphor: ["FilmStrip"] },
  Shuffle: { tabler: ["ArrowsShuffle"] },
  Pin: { phosphor: ["PushPin"] },
  Building: { phosphor: ["Buildings"] },
};
const synonymsOf = (token, set) => {
  const s = SYNONYMS[token];
  return Array.isArray(s) ? s : (s?.[set] ?? []);
};
const NUMBERED = /^(Heading|Dice|Clock|Columns|Rows|Grid|Battery|Signal|Hash|Square|Circle|Calendar)/;
const tokens = (name) => name.match(/[A-Z][a-z]*|[0-9]+|[a-z]+/g) ?? [name];
function variants(name, set) {
  const out = new Set();
  const t = tokens(name);
  // Lucide puts the shape first (CircleCheck), the others often last (CheckCircle).
  if (t.length > 1 && ["Circle", "Square"].includes(t[0])) out.add([...t.slice(1), t[0]].join(""));
  // A trailing 2 or 3 is Lucide's second drawing of a concept (Trash2, Loader2);
  // other numbers carry meaning (Heading4, Dice5, ArrowDown01, Clock7).
  if (/^[^0-9]+[23]$/.test(name) && !NUMBERED.test(name)) out.add(t.slice(0, -1).join(""));
  for (const v of [name, ...out]) {
    const parts = tokens(v);
    parts.forEach((p, i) => {
      for (const s of synonymsOf(p, set)) out.add([...parts.slice(0, i), s, ...parts.slice(i + 1)].join(""));
    });
  }
  out.delete(name);
  return [...out];
}

// Hugeicons' own aliases are search tags, looser than names: refuse known false
// friends, and any whose drawing lacks a modifier the Lucide name has (BugOff → Bug01).
const HUGE_ALIAS_DENY = new Set(["Delete", "Bolt", "Network", "ScanText", "Square", "Heart", "Piano", "Screw"]);
const MODIFIERS = new Set(
  "Off Plus Minus X Check Circle Square Star Heart Lock Search Question Exclamation Dashed Up Down Left Right".split(
    " ",
  ),
);
const HUGE_WORDS = { Add: "Plus", Remove: "Minus", Cancel: "X", Tick: "Check", Alert: "Exclamation", Help: "Question" };
function hugeAliasOf(name) {
  const file = hugeAlias.get(name) ?? hugeAlias.get(`${name}Icon`);
  if (HUGE_ALIAS_DENY.has(name) || !file) return undefined;
  const words = new Set(tokens(file).map((w) => HUGE_WORDS[w] ?? w));
  const numbers = (n) =>
    tokens(n)
      .filter((w) => /^[0-9]+$/.test(w))
      .map(Number);
  const sameNumbers = numbers(name).every((x) => numbers(file).includes(x));
  const ok = sameNumbers && tokens(name).every((w) => !MODIFIERS.has(w) || words.has(w));

  return ok ? file : undefined;
}

function match(set, names) {
  const first = (candidates) => {
    for (const c of candidates) {
      const hit = resolve[set](c);
      // Outline drawings only: Lucide has no filled icons.
      if (hit && !hit.endsWith("Filled")) return hit;
    }
  };
  return (
    first(names.flatMap(spell[set])) ??
    (set === "hugeicons" ? names.map(hugeAliasOf).find(Boolean) : undefined) ??
    first(names.filter((n) => BRANDS.has(n)).map(brand[set])) ??
    first(names.flatMap((n) => variants(n, set)).flatMap(spell[set]))
  );
}

// ── the icon list ─────────────────────────────────────────────────────────
const errors = [];
const entries = new Map(); // exported name → { file, names }
for (const [file, { name, aliases }] of lucide) entries.set(name, { file, names: [name, ...aliases] });
for (const name of Object.keys(overrides)) {
  const file = lucideFileOf.get(name);
  if (!file) errors.push(`lucide: no icon named ${name}`);
  else if (!entries.has(name)) {
    const { name: canonical, aliases } = lucide.get(file);
    entries.set(name, { file, names: [name, ...[canonical, ...aliases].filter((n) => n !== name)] });
  }
}
const overrideFor = (entry) => entry.names.map((n) => overrides[n]).find(Boolean) ?? {};

const icons = [...entries]
  .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  .map(([name, entry]) => {
    const own = overrideFor(entry);
    const icon = { name, file: entry.file };
    for (const set of SETS) {
      if (own[set] === null) continue;
      if (own[set] !== undefined) {
        if (!resolve[set](own[set]) && !(set === "hugeicons" && hugeAlias.has(own[set])))
          errors.push(`${set}: ${own[set]} (for ${name}) does not exist`);
        icon[set] = own[set];
      } else icon[set] = match(set, entry.names);
      if (set === "hugeicons" && icon[set]) icon[set] = hugeFile(icon[set]);
    }
    return icon;
  });
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}

// ── the core: icons the library's own components import ───────────────────
const used = new Set();
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (relative(root, p) !== "registry/core/lib/icons") walk(p);
    } else if (/\.tsx?$/.test(e.name)) {
      const src = readFileSync(p, "utf8");
      for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']@\/registry\/core\/lib\/icons["']/g)) {
        for (const part of m[1].split(",")) {
          const n = part
            .trim()
            .replace(/^type\s+/, "")
            .split(/\s+as\s+/)[0]
            .replace(/Icon$/, "");
          if (entries.has(n)) used.add(n);
        }
      }
    }
  }
};
walk(join(root, "registry"));

const groupOf = (name) => {
  const c = name[0].toLowerCase();
  return GROUPS.find((g) => c >= g[0] && c <= g[g.length - 1]);
};

// ── write ─────────────────────────────────────────────────────────────────
const header = "// GENERATED by scripts/icons/generate.mjs — do not edit by hand.\n";

writeFileSync(
  join(outDir, "icons.tsx"),
  `${header}
import { swappable } from "./swappable";
${icons.map((i) => `import Lucide${i.name} from "lucide-react/icons/${i.file}";`).join("\n")}

${icons.map((i) => `export const ${i.name} = /* @__PURE__ */ swappable("${i.name}", Lucide${i.name});\nexport const ${i.name}Icon = ${i.name};`).join("\n")}

/** Every icon name the module knows, in Lucide naming. */
export const ICON_NAMES = [
${icons.map((i) => `  "${i.name}",`).join("\n")}
] as const;
export type IconName = (typeof ICON_NAMES)[number];
`,
);

const uniq = (arr) => [...new Set(arr)];
const remixIcons = await import("@remixicon/react");
function remixPath(name) {
  const svg = renderToStaticMarkup(createElement(remixIcons[name]));
  const d = svg.match(/^<svg[^>]*><path d="([^"]+)"><\/path><\/svg>$/)?.[1];
  if (!d) throw new Error(`remix: ${name} is not a single path`);
  return d;
}
const writers = {
  tabler: (list) => ({
    imports: uniq(list.map((i) => `import ${i.tabler} from "@tabler/icons-react/icons/${i.tabler}";`)).join("\n"),
    value: (i) => i.tabler,
  }),
  phosphor: (list) => ({
    imports: uniq(
      list.map(
        (i) => `import { ${i.phosphor} as P${i.phosphor} } from "@phosphor-icons/react/dist/csr/${i.phosphor}";`,
      ),
    ).join("\n"),
    value: (i) => `P${i.phosphor}`,
  }),
  hugeicons: (list) => ({
    imports: `import { hi } from "./hi";\n${uniq(list.map((i) => `import ${i.hugeicons} from "@hugeicons/core-free-icons/${i.hugeicons}";`)).join("\n")}`,
    value: (i) => `hi(${i.hugeicons})`,
  }),
  // @remixicon/react ships one barrel, which a bundler cannot split across
  // chunks: each chunk carries its own path data instead (Remix Icon License 1.0).
  remix: (list) => ({
    imports: `import { ri } from "./ri";\n\n${uniq(list.map((i) => `const ${i.remix} = ri("${remixPath(i.remix)}");`)).join("\n")}`,
    value: (i) => i.remix,
  }),
};

const report = [];
for (const set of SETS) {
  const dir = join(outDir, "sets", set);
  rmSync(dir, { recursive: true, force: true });
  rmSync(join(outDir, "sets", `${set}.tsx`), { force: true });
  mkdirSync(dir, { recursive: true });
  const mapped = icons.filter((i) => i[set]);
  const chunks = [["core", mapped.filter((i) => used.has(i.name))]];
  for (const g of GROUPS) chunks.push([g, mapped.filter((i) => !used.has(i.name) && groupOf(i.name) === g)]);
  for (const [id, list] of chunks) {
    const w = writers[set](list);
    writeFileSync(
      join(dir, `${id}.tsx`),
      `${header}import type { IconTable as Table } from "../../store";
${list.length ? w.imports : ""}

export const icons: Table = {
${list.map((i) => `  ${i.name}: ${w.value(i)},`).join("\n")}
};
`,
    );
  }
  if (set === "hugeicons") {
    writeFileSync(
      join(dir, "hi.tsx"),
      `${header}import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react";
import type { ComponentProps } from "react";

/** A Hugeicons drawing as a component that takes the usual icon props. */
export function hi(icon: HugeiconsIconProps["icon"]) {
  return function Hugeicon(props: Omit<ComponentProps<typeof HugeiconsIcon>, "icon">) {
    return <HugeiconsIcon icon={icon} {...props} />;
  };
}
`,
    );
  }
  if (set === "remix") {
    writeFileSync(
      join(dir, "ri.tsx"),
      `${header}import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement> & { size?: number | string };

/** A Remix Icon drawing (one path, Remix Icon License 1.0) as an icon component. */
export function ri(d: string) {
  return function RemixIcon({ size = 24, color = "currentColor", className, ...props }: Props) {
    return (
      <svg
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        fill={color}
        {...props}
        className={\`remixicon \${className ?? ""}\`}
      >
        <path d={d} />
      </svg>
    );
  };
}
`,
    );
  }
  writeFileSync(
    join(dir, "index.ts"),
    `${header}import type { IconSetSource } from "../../store";

/** ${mapped.length} of ${icons.length} icons have a ${set} drawing; the others keep Lucide's. */
export const ${set}: IconSetSource = {
  size: ${mapped.length},
  core: () => import("./core").then((m) => m.icons),
  chunks: {
${GROUPS.map((g) => `    "${g}": () => import("./${g}").then((m) => m.icons),`).join("\n")}
  },
};
`,
  );
  report.push(
    `${set}: ${mapped.length}/${icons.length} (${((100 * mapped.length) / icons.length).toFixed(1)}%), core ${chunks[0][1].length}`,
  );
}
console.log(`icons: ${icons.length}, used by the library: ${used.size}\n${report.join("\n")}`);
