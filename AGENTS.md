# Bibz UI — rules for every agent

Read `docs/foundations.md` first (the library choices, one page), and `docs/primitives.md` before touching a component that uses Radix. Then this.

## Layout

```
registry.json              root registry: includes one registry.json per family, and skills/registry.json
registry/
  core/                    theme engine, icon module, motion preset, cn, stylesheet
    lib/icons/             THE icon module (generated icons.tsx + sets/)
    lib/slot*.tsx          Slot for `asChild`, one twin per primitive library
    styles/                bibz.css, roles*.css, skins/, palettes/
  base/ patterns/ data/ gantt/ ai/ motion/ fx/ blocks/
    registry.json          this family's items (hand-written)
    ui/<name>.tsx          the component sources (one file per component when possible)
    demos/<name>.tsx       one demo per item, same name as the item
  themes/                  fonts and presets (generated registry.json, presets/*.json)
skills/                    what a project gives its agents: bibz-ui/ (the skill for USING the library:
                           SKILL.md by hand, components.md and recipes.md generated), agents-rules.md,
                           registry.json (generated: the `skill` and `agents-rules` items)
apps/site/                 the showcase (Vite + React Router), reads the registry directly
packages/ui/               @bibzshop/ui, built from the registry sources
packages/mcp/              read-only MCP server; src/catalog.mjs is the one reader of the registry
                           for the skill, llms.txt and the server
scripts/                   generators and checks; primitives/ knows the primitive libraries (Radix, Base UI, UI SDK)
tests/                     demo render test, icon test, recipes/ (the skill's worked examples), agent test
```

## Add a component

1. **Copy, don't retype.** Take it from Myne (`repos/myne/packages/ui/src/components/…`) or Maestro (`repos/maestro/packages/ui/src/…`) with `cp`, then change only what must change. When it exists on both sides, keep the more complete one.
2. Put it in `registry/<family>/ui/<name>.tsx`. Several files: `registry/<family>/ui/<name>/<part>.tsx`.
3. **Imports:**
   - other library files: `@/registry/<family>/…` (e.g. `@/registry/base/ui/button`, `@/registry/core/lib/utils`). The shadcn CLI rewrites these on install.
   - icons: **only** `@/registry/core/lib/icons` (Lucide names: `ChevronDown` or `ChevronDownIcon`). Never `lucide-react` or another icon package. Missing icon → add it to `scripts/icons/map.json` with its Tabler, Phosphor, Hugeicons and Remix names, run `pnpm icons`.
   - motion: CSS first for micro-interactions (`animate-enter`, `press`, `lift`, `duration-base`); `motion/react` for a component's life (open, close, layout, gestures), with timings from `@/registry/core/lib/motion` (`useMotionPreset`); `animejs` for choreography (text, stagger, SVG, scroll) in the `motion` family. Nothing else.
   - never `@myne/*`, `@maestro/*`, Better Auth, an API client, a session, a router: anything app-specific comes in through props.
   - `asChild`: `Slot` from `@/registry/core/lib/slot`, never from `radix-ui`.
   - a Radix primitive (`radix-ui`): write the file's twins too, `<name>.base-ui.tsx` and `<name>.ui-sdk.tsx`, same exports, parts, `data-slot`s and classes (`docs/primitives.md`). `pnpm registry:check` compares them; the demo test renders every demo on the three libraries.
4. Start the file with a short header: what it is for, its main props.
5. Add the item to `registry/<family>/registry.json`:

   ```json
   {
     "name": "kanban",
     "type": "registry:ui",
     "title": "Kanban",
     "description": "One line.",
     "dependencies": ["@dnd-kit/react@0.5.3"],
     "registryDependencies": ["@bibz/utils", "@bibz/icons", "@bibz/button"],
     "files": [{ "path": "ui/kanban.tsx", "type": "registry:ui", "target": "@ui/kanban.tsx" }],
     "categories": ["data"]
   }
   ```

   Every file needs a `target` (`@ui/…`, `@components/…`, `@lib/…`, `@hooks/…`). New npm packages also go in the root `package.json` `dependencies` and `packages/ui/package.json`, at an exact version old enough for pnpm's minimum release age (never add a `minimumReleaseAgeExclude` entry: take the previous version).
6. Write `registry/<family>/demos/<name>.tsx`: a default export (the main preview), optionally `export const variants = { Label: () => … }`, `export const props = [{ name, type, default, description }]`, and `export const layout = "center" | "padded" | "fullscreen"`. Demos use fixture data inline, never a network call.
7. Run `pnpm gen`: the skill's index (`skills/bibz-ui/components.md`) lists every item, and CI fails when it is stale. If the component answers a common need, add it to the "I need → use" table of `skills/bibz-ui/SKILL.md`.
8. Check: `pnpm registry:check && pnpm typecheck && pnpm test && pnpm lint`. Then look at it: `pnpm dev`, open `http://localhost:5175/components/<name>`.

## What is an item

A catalogue entry is something a person would look for and install by name (like `sidebar`: many exports, one item).

- What only serves one parent (its sub-parts, types, i18n, helpers) is a **file of the parent item**, not an item: the Gantt is one `gantt` item with nine files in `ui/gantt/`. Keep each file's `target` so relative imports resolve after install; describe the parts in `meta.parts` (`{ "<file stem>": "one line" }`) and keep former item names in `meta.replaces`.
- What several items share (a lib like `fx-core`, `anime`, `ai-types`; a hook like `use-mobile`) stays its own `registry:lib`/`registry:hook` item, so `registryDependencies` keep working, with `"meta": { "internal": true }`: installable, but out of the site's browsing, the palette, the counts and the MCP search, and listed under "Internal" in `llms.txt` and the skill's index.
- `pnpm registry:check` enforces it: outside core and themes, every non-internal item has a demo, every lib or hook is internal, and an internal lib serves two items or more.

## Composition (the point of the library)

- Build components from small named parts, as shadcn does: each part accepts `className`, spreads its props, sets `data-slot="<component>-<part>"`, and takes `asChild` (Radix `Slot`) where it may be another element.
- Never hard-code a child a user may want to replace. A kanban column renders the card it is given; a card renders any header, media, action. Offer a default (`<KanbanCard>`), not an obligation.
- A specialised version of a primitive (a poster card, an agent card) is a **pattern**: `registry/patterns/ui/<name>.tsx`, composed from the primitives, depending on them with `registryDependencies`. Do not add a one-off variant prop to the primitive for it.
- A ready-made example with data (a kanban of issues, a users table) is a **template**: `registry/blocks/`, type `registry:block`.
- Base items carry a usage category in `categories`: `["base", "actions" | "forms" | "overlays" | "navigation" | "display" | "feedback" | "layout"]`.
- No style identity in a component: flat, neutral, tokens only. The identity comes from the active style.

## Rules

- React 19, Tailwind 4, TypeScript strict, Radix (`radix-ui`). shadcn token names (`bg-background`, `text-muted-foreground`, `border-border`…) and Bibz roles (`bg-surface-raised`, `border-line`, `shadow-(--card-shadow)`, `rounded-(--card-radius)`) — never raw colours, so every style and palette follows.
- Code and docs in English. Keep files lean: no dead code, no comment that repeats the code.
- Licences: copy only MIT/Apache/ISC sources and add them to `THIRD_PARTY_NOTICES.md`. React Bits, Animate UI, Aceternity, Skiper UI, lucide-animated: inspiration only, never copied.
- Generated files (`icons.tsx`, `icons/sets/*`, `theme-options.ts`, `core/registry.json`, `themes/registry.json`, `skills/registry.json`, `skills/bibz-ui/components.md`, `skills/bibz-ui/recipes.md`): edit the source and run `pnpm gen`. The registries are written by `scripts/registry-gen.mjs`, the skill's files by `scripts/skill-gen.mjs` (recipes come from `tests/recipes/*.tsx`).

## Commands

| Command | What it does |
| --- | --- |
| `pnpm gen` | Regenerates everything generated; CI runs it and fails on a diff. |
| `pnpm registry:check` | Every item: files, targets, imports against declared dependencies; then every style against the contract. |
| `pnpm style:check [id]` | One style or all against `docs/style-contract.md` (static). |
| `pnpm style:audit <id>` | The style in a browser: contrast, one screenshot per shelf (needs `pnpm dev`). |
| `pnpm registry:build` | The check, then `shadcn build` into `apps/site/public/r`. |
| `pnpm llms` | `llms.txt` and `llms-full.txt` into `apps/site/public` (also run by the site build). |
| `pnpm typecheck` / `pnpm test` / `pnpm lint` | TypeScript, Vitest (demos, recipes, icons, skill, MCP), Biome. |

## Release

Bump `packages/ui/package.json` and add the release on top of `apps/site/src/changelog.ts` in the same commit (`tests/changelog.test.ts` fails otherwise). Name the touched items in each change's `ref` (`"graph · whiteboard"`): a project that installed by copy re-adds exactly those.

## Styles and agents

- A new design style: `docs/style-contract.md` and the `/new-style` skill (`.claude/skills/new-style/`). Eleven exist: flat, modern, notion, tonal, glass, neumorph, clay, brutalist, myne, bitmap, nothing.
- `.claude/skills/new-style` is for working ON the library; `skills/bibz-ui` is shipped to projects that USE it. Keep `skills/bibz-ui/SKILL.md` short: an agent pays for every line.
