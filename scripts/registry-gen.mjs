#!/usr/bin/env node
/**
 * Writes the generated registries: `registry/core/registry.json` (utils, icons,
 * motion, theme engine and stylesheet) and `registry/themes/registry.json`
 * (fonts, presets), `skills/registry.json` (the skill and the rules a project
 * gives its agents) and the showcase's font loaders (`apps/site/src/font-loaders.ts`).
 * Family registries (base, ai, agents, data, fx, gantt, motion, patterns, blocks) are written by hand next to
 * their sources.
 *
 * Run after adding a skin, a palette, a font or a preset: `pnpm registry:gen`.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { FONTS } = await import(join(root, "registry/core/lib/fonts.ts"));
const { skins } = await import("./theme-sync.mjs");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const v = (name) => `${name}@${pkg.dependencies[name] ?? pkg.devDependencies[name]}`;
const SCHEMA = "https://ui.shadcn.com/schema/registry.json";

const ls = (dir, ext = ".css") =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(ext))
    .sort();

// ── core ─────────────────────────────────────────────────────────────────
const coreDir = join(root, "registry/core");
const lib = (path, target) => ({ path, type: "registry:lib", target: `@lib/${target ?? path.replace(/^lib\//, "")}` });
const styleFile = (path) => ({
  path,
  type: "registry:file",
  target: `~/src/styles/bibz/${path.replace(/^styles\//, "")}`,
});
const iconSet = (set, deps, title) => ({
  name: `icons-${set}`,
  type: "registry:lib",
  title: `Icons: ${title}`,
  description: `The ${title} set for the swappable icon module: a core chunk loaded on switch, the rest on first use.`,
  dependencies: deps.map(v),
  registryDependencies: ["@bibz/icons"],
  files: readdirSync(join(coreDir, "lib/icons/sets", set))
    .sort()
    .map((f) => lib(`lib/icons/sets/${set}/${f}`)),
  categories: ["core", "icons"],
});

const core = {
  $schema: SCHEMA,
  items: [
    {
      name: "utils",
      type: "registry:lib",
      title: "cn",
      description: "clsx + tailwind-merge class combiner, as in shadcn.",
      dependencies: [v("clsx"), v("tailwind-merge")],
      files: [lib("lib/utils.ts"), lib("lib/theme-root.ts")],
      categories: ["core"],
    },
    {
      name: "slot",
      type: "registry:lib",
      title: "Slot",
      description:
        "What `asChild` renders: props, handlers, classes and ref merged into the child (docs/primitives.md).",
      dependencies: [v("radix-ui")],
      files: [lib("lib/slot.tsx")],
      categories: ["core"],
    },
    {
      name: "render-part",
      type: "registry:lib",
      title: "renderPart",
      description:
        "How the Base UI and UI SDK twins render a part: own tag or `asChild` child, plus Radix's `data-state`.",
      registryDependencies: ["@bibz/slot"],
      files: [lib("lib/render-part.tsx")],
      categories: ["core"],
    },
    {
      name: "icons",
      type: "registry:lib",
      title: "Icons",
      description: "One icon module: Lucide names, the theme swaps the set (Tabler, Phosphor, Hugeicons, Remix).",
      dependencies: [v("lucide-react")],
      files: ["index.ts", "store.ts", "swappable.tsx", "icons.tsx"].map((f) => lib(`lib/icons/${f}`)),
      categories: ["core", "icons"],
    },
    iconSet("tabler", ["@tabler/icons-react"], "Tabler"),
    iconSet("phosphor", ["@phosphor-icons/react"], "Phosphor"),
    iconSet("hugeicons", ["@hugeicons/react", "@hugeicons/core-free-icons"], "Hugeicons"),
    iconSet("remix", [], "Remix (Remix Icon License 1.0)"),
    {
      name: "icons-all",
      type: "registry:lib",
      title: "Icons: every set",
      description: "Loaders for the four non-Lucide sets, for `registerIconSets(allIconSets)`.",
      registryDependencies: [
        "@bibz/icons-tabler",
        "@bibz/icons-phosphor",
        "@bibz/icons-hugeicons",
        "@bibz/icons-remix",
      ],
      files: [lib("lib/icons/icon-sets.ts")],
      categories: ["core", "icons"],
    },
    {
      name: "motion",
      type: "registry:lib",
      title: "Motion preset",
      description: "The style's motion roles (durations, easings, distances) read live for the motion library.",
      dependencies: [v("motion")],
      files: [lib("lib/roles.ts"), lib("lib/motion.ts")],
      categories: ["core", "motion"],
    },
    {
      name: "theme",
      type: "registry:item",
      title: "Theme",
      description:
        "Roles, palettes, ThemeProvider and the procedural engine (materials, animation presets, atmosphere, tweaks). Styles: @bibz/style-<id>.",
      dependencies: [v("tw-animate-css")],
      registryDependencies: ["@bibz/utils", "@bibz/icons"],
      files: [
        lib("lib/theme.tsx"),
        lib("lib/theme-provider.tsx"),
        lib("lib/theme-script.ts"),
        lib("lib/theme-options.ts"),
        lib("lib/fonts.ts"),
        lib("lib/live-theme.ts"),
        ...ls("registry/core/lib/engine", ".ts").map((f) => lib(`lib/engine/${f}`)),
        ...[
          "styles/bibz.css",
          "styles/roles.css",
          "styles/roles.form.css",
          "styles/roles.motion.css",
          "styles/roles.effects.css",
          "styles/nerves.css",
          "styles/engine.css",
          "styles/render.css",
        ].map(styleFile),
        ...ls("registry/core/styles/palettes").map((f) => styleFile(`styles/palettes/${f}`)),
      ],
      docs: 'Add `@import "./styles/bibz/bibz.css";` after `@import "tailwindcss";` in your main CSS, then wrap the app in <ThemeProvider>.',
      categories: ["core", "theme"],
    },
    // One item per design style, so a project installs only the looks it wears.
    ...skins.map((style) => ({
      name: `style-${style.id}`,
      type: "registry:item",
      title: `Style: ${style.name}`,
      description: style.description,
      registryDependencies: ["@bibz/theme"],
      files: [styleFile(`styles/skins/${style.id}.css`)],
      docs: `Add \`@import "./styles/bibz/skins/${style.id}.css";\` after bibz.css, then set \`skin: "${style.id}"\` in your theme.`,
      categories: ["core", "style", style.kind],
    })),
    {
      name: "styles-all",
      type: "registry:item",
      title: "Styles: all of them",
      description: "Every design style at once, behind one import.",
      registryDependencies: skins.map((style) => `@bibz/style-${style.id}`),
      files: [styleFile("styles/skins/index.css")],
      docs: 'Add `@import "./styles/bibz/skins/index.css";` after bibz.css.',
      categories: ["core", "style"],
    },
  ],
};
writeFileSync(join(coreDir, "registry.json"), `${JSON.stringify(core, null, 2)}\n`);

// ── themes: fonts and presets ─────────────────────────────────────────────
const themesDir = join(root, "registry/themes");
const presets = readdirSync(join(themesDir, "presets"))
  .filter((f) => f.endsWith(".json"))
  .sort();
const themes = {
  $schema: SCHEMA,
  items: [
    ...FONTS.map((f) => ({
      name: `font-${f.id}`,
      type: "registry:item",
      title: `Font: ${f.name}`,
      description: `${f.name}, ${f.genre} (${f.roles.join(", ")}), self-hosted through Fontsource.`,
      dependencies: [f.pkg],
      docs: `Load the face once: \`import "${f.pkg}";\` in main.tsx, or on demand with \`import("${f.pkg}")\` when the theme picks it. Then pick "${f.id}" on the font axis of your theme.`,
      categories: ["theme", "font"],
    })),
    ...presets.map((file) => {
      const theme = JSON.parse(readFileSync(join(themesDir, "presets", file), "utf8"));
      const id = file.replace(/\.json$/, "");
      const fonts = [...new Set(Object.values(theme.fonts).filter((x) => x !== "style"))];
      return {
        name: `preset-${id}`,
        type: "registry:item",
        title: `Theme: ${theme.name}`,
        description: [
          `${theme.skin} style`,
          theme.material?.id && theme.material.id !== "auto" && `${theme.material.id} material`,
          theme.animation &&
            typeof theme.animation === "string" &&
            theme.animation !== "auto" &&
            `${theme.animation} motion`,
          `${theme.palette} palette, ${theme.icons.set} icons.`,
        ]
          .filter(Boolean)
          .join(", "),
        registryDependencies: [
          "@bibz/theme",
          ...(theme.icons.set === "lucide" ? [] : [`@bibz/icons-${theme.icons.set}`]),
          ...fonts.map((f) => `@bibz/font-${f}`),
        ],
        files: [{ path: `presets/${file}`, type: "registry:file", target: `~/src/styles/bibz/presets/${file}` }],
        docs: `Pass the preset to <ThemeProvider defaultTheme={preset}> (import it from ./styles/bibz/presets/${file}).`,
        categories: ["theme", "preset"],
      };
    }),
  ],
};
writeFileSync(join(themesDir, "registry.json"), `${JSON.stringify(themes, null, 2)}\n`);
// ── agents: the skill for using the library, and the rules to paste in AGENTS.md ──
const agentFile = (path, target) => ({ path, type: "registry:file", target });
const skills = {
  $schema: SCHEMA,
  items: [
    {
      name: "skill",
      type: "registry:file",
      title: "Skill: build with Bibz UI",
      description:
        "The agent skill for building UI with Bibz UI: setup, the component index, the rules, theming and recipes. Lands in .claude/skills/bibz-ui.",
      files: ["SKILL.md", "components.md", "recipes.md"].map((f) =>
        agentFile(`bibz-ui/${f}`, `~/.claude/skills/bibz-ui/${f}`),
      ),
      docs: "Claude Code loads .claude/skills/bibz-ui by itself. Other agents: add @bibz/agents-rules and point your AGENTS.md at it.",
      categories: ["agents"],
    },
    {
      name: "agents-rules",
      type: "registry:file",
      title: "Agent rules for Bibz UI",
      description:
        "A short block of rules for agents (the three hard rules, where the skill is). Lands in .claude/rules/bibz-ui.md; paste it into AGENTS.md for other agents.",
      files: [agentFile("agents-rules.md", "~/.claude/rules/bibz-ui.md")],
      docs: "Claude Code reads .claude/rules/*.md. For other agents, paste the block into AGENTS.md (or CLAUDE.md).",
      categories: ["agents"],
    },
  ],
};
writeFileSync(join(root, "skills/registry.json"), `${JSON.stringify(skills, null, 2)}\n`);

// ── the showcase's font loaders: one dynamic import per face, so none loads up front ──
writeFileSync(
  join(root, "apps/site/src/font-loaders.ts"),
  `// GENERATED by scripts/registry-gen.mjs from registry/core/lib/fonts.ts — do not edit by hand.
import type { FontId } from "@/registry/core/lib/fonts";

export const FONT_LOADERS: Record<FontId, () => Promise<unknown>> = {
${FONTS.map((f) => `  ${/^[a-z]\w*$/.test(f.id) ? f.id : `"${f.id}"`}: () => import("${f.pkg}"),`).join("\n")}
};
`,
);
console.log(
  `registry-gen: core ${core.items.length} items, themes ${themes.items.length} items (${relative(root, themesDir)})`,
);
