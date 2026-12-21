---

name: bibz-ui
description: Build React UI with Bibz UI, the `@bibz` shadcn registry (also the `@bibzshop/ui` package) - find, install, compose and theme its components. Use whenever you create or change UI (a page, form, table, kanban, calendar, chart, dashboard, chat, animation, background effect, theme) in a project that has `@bibz` in components.json, a `src/styles/bibz/` folder or `@bibzshop/ui` in package.json, or when asked to use Bibz UI. Read it before writing any component by hand.
---

# Building with Bibz UI

Bibz UI is about 140 React components (React 19, Tailwind 4, TypeScript strict, on Radix, Base UI or UI SDK) served as a shadcn registry named `@bibz` backed by the npm package `@bibzshop/ui`: `shadcn add @bibz/<name>` writes a one-line re-export of the package where the component would sit (it follows the library: `pnpm update @bibzshop/ui` brings new versions), and `@bibz/<name>-src` copies the source instead (to change it from the inside; it stops following). Import from `@/components/...` either way. Prefer the plain name; take `-src` only when a component must change inside, never for the theme, the icons or a provider alone. A theme made of independent layers (below) gives them their look. Your job is to **find the component that exists, install it, compose it** — not to write one.

Next to this file: `components.md` (every item, one line each: grep it) and `recipes.md` (ten worked screens: theme root, app shell, settings form, CRUD table, kanban, chat, dashboard, landing, agents, app with login and settings).

## Three rules

1. **Icons only from `@/lib/icons`**, under their Lucide names (`import { ChevronDown, Search } from "@/lib/icons"`). Never `lucide-react` or any icon package: the theme swaps the set.
2. **Tokens and roles only, never a raw colour.** `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `border-border`, `bg-surface-raised`, `border-line`, `rounded-(--card-radius)`, `shadow-(--card-shadow)`, `text-success|warning|info|destructive`, `var(--chart-1)`…`--chart-5`. No `bg-white`, `text-gray-500`, `#hex`, `dark:` colour pairs: they break every style, palette and dark mode.
3. **The style owns the look.** Do not restyle a component to change its identity (corners, shadows, borders, fonts): pick or write a style. `className` is for layout (size, spacing, grid).

## Set a project up (once)

Already done if `components.json` declares `@bibz` and `src/lib/theme.tsx` exists. Otherwise:

1. `npx shadcn@latest init` (needs the `@/` alias on `src/`).
2. In `components.json`: `"registries": { "@bibz": "https://ui.bibz-lab.fr/r/{name}.json" }`. That is Radix, the default; for Base UI use `https://ui.bibz-lab.fr/r/base-ui/{name}.json`, for UI SDK (beta) `https://ui.bibz-lab.fr/r/ui-sdk/{name}.json` (then `@import "@ui-sdk/core/layer.css";` first in the main CSS). Same items, names, props (`asChild`, `onOpenChange`…) and look on all three: keep the URL the project already has, and never mix two libraries. With the package: `@bibzshop/ui/base-ui/<family>`, `@bibzshop/ui/ui-sdk/<family>`.
3. `npx shadcn@latest add @bibz/theme @bibz/style-<id> -y -o < /dev/null` — styles: flat, modern, notion, tonal, glass, neumorph, clay, brutalist, myne, bitmap, nothing (`@bibz/styles-all` for all). `-o` is required: `-y` alone stops at "file already exists".
4. Main CSS: keep exactly these lines and delete what `shadcn init` wrote (`@import "shadcn/tailwind.css"`, the `@theme inline`, `:root`, `.dark` and `@layer base` blocks). Bibz defines every token; shadcn's copies would override the theme.

   ```css
   @import "tailwindcss";
   @import "tw-animate-css";
   @import "./styles/bibz/bibz.css";
   @import "./styles/bibz/skins/notion.css"; /* one per installed style, or skins/index.css with styles-all */
   ```

5. Wrap the app (replace shadcn's own `theme-provider` if the template has one):

   ```tsx
   import { DEFAULT_THEME, ThemeProvider, withStyle } from "@/lib/theme";

   <ThemeProvider defaultTheme={withStyle(DEFAULT_THEME, "notion")}>
     <App />
   </ThemeProvider>
   ```

By import instead of by copy: `import { Button } from "@bibzshop/ui/base"` (entries `/core /base /patterns /agents /data /gantt /flow /graph /three /editor /whiteboard /ai /motion /fx /blocks`), with `@import "@bibzshop/ui/styles.css";` after Tailwind. Same components, same rules; the theme and the icons come from `@bibzshop/ui/core`.

## Find a component

| I need                                                                           | Use                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A form                                                                           | `field` (layout) + `input` `select` `checkbox` `switch` `textarea`…; `form` for react-hook-form validation                                                                                                                                                                         |
| Typed fields                                                                     | `number-field` (spin-button keys, hold-to-repeat, Intl format) `money-field` `duration-field` `time-field` `stepper` `number-scrubber` `weekday-picker` `input-otp` `rating` `color-picker` `password-input`; a chord: `shortcut-recorder` (display: `KeyChord` in `kbd`); an icon id and colour: `icon-picker`                                    |
| Pick from a list, dates, files                                                   | `combobox` `autocomplete` (free text + suggestions) `multi-select` `tags-input` `choice-cards` `image-select` `date-picker` `date-time-picker` `calendar` `mini-calendar` `recurrence-picker` `file-upload`; a radial menu of rings you turn live: `dial` (a round button, a `DialHotspot` gesture or any event via its handle; rings or a `DialSlider`; arc, oval or line)                                                                                                                 |
| Search, edit in place                                                            | `search-input` (debounced, shortcut) `editable` (click-to-edit text)                                                                                                                                                                                                               |
| A data table (sort, filter, edit, 10k rows, server mode, saved views, tree rows) | `data-table`; ready-made: `table-users` `table-invoices` `table-virtual` `table-rich` `table-tree`. Static rows: `table`                                                                                                                                                           |
| Multi-view Notion-style data switcher & visual grids                             | `data-view` (shared tabs, search, facets, pagination, detail sheet); views: `constellation-grid` (Constellation ↔ Sphere WebGL2) `flex-carousel` (liquid-glass edge distortion) `accordion-gallery` `media-grid` (bento, masonry, cards, list); combos: `views-roadmap` `views-catalog` |
| Rich cells: progress, sparkline, delta, avatars, money, dates, tags              | `data-cells` (on the raw value); inline charts: `micro-chart`                                                                                                                                                                                                                      |
| A kanban, a sortable list                                                        | `kanban` (`kanban-issues` `kanban-crm` `kanban-swimlanes`), `sortable`                                                                                                                                                                                                             |
| A calendar of events, a planning                                                 | `big-calendar` (`calendar-planning`); a timeline of tasks: `gantt` (`gantt-roadmap`)                                                                                                                                                                                               |
| A node graph, workflow editor, pipeline diagram                                  | `flow` (canvas, controls, zoom slider, minimap, `flow.css`), `flow-node` (status comet/flash/shake, toolbar), `flow-handle` (typed ports), `flow-edge` (pulse, current, draw-in, connection line), `flow-nodes` (placeholder, annotation, resizable group, data schema)                |
| A laid-out graph: org chart, mind map, state machine, lineage, DAG, swimlanes     | `flow-layout` (`FlowLayout` + `FlowLayoutControls`, `useFlowLayout`, `layoutFlow`: Dagre or ELK, animated, groups as sub-flows); ready views: `flow-org-chart`, `flow-mind-map`, `flow-state-machine`, `flow-data-lineage`, `flow-decision-tree`, `flow-dependency-graph`, `flow-ci-pipeline`, `flow-swimlanes` |
| A network graph: knowledge map, social network, dependencies, citations          | `graph` (Sigma.js WebGL, colours from the style, `colorBy`, `nodeSize`/`edgeSize` mappings, neighbour highlight, SVG fallback) + `graph-layout` (ForceAtlas2 in a worker, circular, circlepack, Louvain `GraphCommunities`) `graph-controls` `graph-search` `graph-legend` `graph-tooltip` `graph-node-details` `graph-minimap`; ready-made: `graph-knowledge` `graph-social-network` `graph-service-map` `graph-citations` |
| A 3D part to show or tune: printed parts, assemblies, filaments                  | `model-viewer` (parts as arrays in mm, Z up: orbit, views, bed grid, build volume, dimensions, section, explode, selection; toolbar parts), `print-material` (filament finishes and layer lines; `createPrintMaterial`, `usePrintMaterial`), `material-swatch` (dozens of swatches, one shared renderer), `parameter-panel` (declared parameters: numbers, switches, text, choices; presets, `onChange`/`onCommit`). By import, `@bibzshop/ui/three` needs `three @react-three/fiber @react-three/drei` (optional peers) |
| A workflow builder (n8n, Zapier, LangGraph-like)                                | `flow-node-kinds` (17 kinds from one spec each, typed ports, in-node params; `FLOW_KINDS`, `defineFlowKind`), `flow-editor` (`FlowEditor`, `FlowEditorCanvas`, `FlowPalette`, `FlowInspector`, `FlowRunPanel`, menu, undo, clipboard, shortcuts, run); ready: `flow-agent-builder`, `flow-automation-builder`, `flow-etl-pipeline` |
| A chart                                                                          | `chart` (Recharts, with `mode="default" \| "dot" \| "dither"`; `ChartCard` + `ChartReadout` + `ChartScrub` for a header that reads the hovered point); flow: `sankey-chart`; uptime: `status-bars`; calendar activity: `activity-heatmap`; allocation: `ratio-balancer`; JSON tree & diff: `json-inspector`; inline: `micro-chart`                                        |
| Notifications, comments                                                          | `notification-center`, `comment-thread`                                                                                                                                                                                                                                            |
| A dashboard                                                                      | `stat-card` (KPI, delta, sparkline) + `chart` + `number-ticker`; ready-made shell: `dashboard-shell`; tile grid (static, drag, resize, free): `dashboard` (`dashboard-analytics`)                                                                                                  |
| A chat or agent UI                                                               | `chatbot` (complete drop-in workspace block) or `chat` (screen); parts: `message-scroller` (turn anchoring + jump rail) `conversation` `message` `prompt-input` `voice-pill` (live waveform capsule) `activity-thread` `tool` `reasoning` `sources` `model-selector` `chat-bubble` |
| An AI agent's face, card or team list | `persona` (the agent's character: five designs — pixel, bitmap, morph, paper, line — × five kinds × thirteen parts, eight moods; `PersonaLook` is plain JSON) `persona-creator` (build one) `agent-mascot` (the pixel bot) `agent-avatar` `agent-card` `agent-roster` (all take `persona`); provider marks: `agent-icon` |
| What an agent is doing right now (think, tool, write…)                           | `action-loader` (six designs, shimmering label, success and error hold)                                                                                                                                                                                                            |
| Create or edit an agent                                                          | `agent-editor` (character sheet: sections, persona stage, inventory; `draft.persona`; `AgentWizard` step by step from templates; pickers usable alone); launch one: `agent-launcher`                                                                                                                                                               |
| MCP servers, skills, plugins; an agent's sessions                                | `connector-card`; `session-list` (by date, live elapsed time, rename, search)                                                                                                                                                                                                      |
| An agent at work                                                                 | approve a tool call, plan or question: `approval-card`; context and token use: `context-gauge`; changes: `diff-viewer`; structured logs: `log-stream`; terminal output: `log-view`; files: `file-tree`                                                                             |
| An app frame                                                                     | `sidebar` (multi-slot, 5 animated designs, branched sub-menus, flyout, hover-expand, appearance customizer, mobile dock mode; header toggle in `SidebarTriggerGroup` so its separator hides with it; `useSidebarLayout()` for the effective design) + `mobile-dock` (standalone bottom bar) + `page-header` / `view-header`; `branched-menu` `breadcrumb` `tabs` `command` (palette) `resizable` `toolbar` (buttons and toggles, one tab stop); ready-made: `app-shell` `page-shell` |
| Something over the page                                                          | `dialog` `sheet` `drawer` `popover` `dropdown-menu` `alert-dialog` `confirm-dialog` (`await confirm()`, `await choose()`) `tooltip` `sonner` (toasts); images: `lightbox`; a guided tour: `tour`                                                                                   |
| Status, empty, loading                                                           | `badge` `status-indicator` `status-capsule` `status-mark` `alert` (inline) `banner` (page-wide) `empty` `skeleton` `spinner` `progress`; a reading in a range: `meter`; against a target and a date: `pace-bar`; a crash in one part: `error-boundary`                                                            |
| Row gestures, A-or-B choice                                                      | `swipe-actions` (swipe a list row to reveal actions) `duel` (Tinder-style swipeable versus/stack block with effects)                                                                                                                                                               |
| Media, images, codes                                                             | `media-player` (`VideoPlayer`, `AudioPlayer`) `image-reveal` (7 reveal styles incl. sand) `sand-away` (Canvas2D grain dissolve/reform for images & DOM cards) `image-viewer` (zoom, loupe, HUD) `image-compare` (before/after & dither split) `dither-image` (Bayer 8×8 image dithering) `qr-code` `refine-frame` |
| Details, history, hierarchy                                                      | `description-list` (term/value) `activity-feed` (events by day) `tree` (files, nested items) `avatar-group` (people); copy a value: `copy-button`                                                                                                                                  |
| A markdown or code editor                                                        | `markdown-editor`; show code: `code-block`; inspect JSON/diff: `json-inspector`                                                                                                                                                                                                    |
| A rich text editor (WYSIWYG, Notion-like, comments, e-mail)                     | `rich-text-editor` (root, prose, `editor.css`) + `editor-toolbar` `editor-bubble-menu` `editor-floating-menu` `editor-slash-command` `editor-mention` `editor-emoji` `editor-link` `editor-table` `editor-media` `editor-code-block` `editor-task-list` `editor-callout` `editor-drag-handle`; all of it: `block-editor`; chat field: `editor-composer`; read-only: `rich-text-viewer`; ready-made: `document-page` `rich-comment-thread` `email-composer` |
| A whiteboard, a sketch, a diagram drawn by hand                                  | `whiteboard` (Excalidraw, `whiteboard.css`) + `whiteboard-toolbar` `whiteboard-library` `whiteboard-export-menu` `whiteboard-collaborators`; static preview: `whiteboard-viewer`; ready-made: `brainstorm-board` `wireframe-sketch` `retro-board` |
| Animated text, icons or numbers                                                  | `animated-icons` (36 animated glyphs) `stamp` `text-reveal` `text-scramble` `text-typewriter` `text-shimmer` `text-rotate` `number-ticker`                                                                                                                                         |
| Entrances and scroll                                                             | `reveal` `stagger` `marquee` `parallax` `scroll-progress` `timeline`; pointer: `magnetic` `tilt` `spotlight` `ripple`; SVG: `draw` `morph`                                                                                                                                         |
| A glass / liquid / pixel / paper look for every surface | a **material** in the theme (`material: { id: "liquid" }`), not component edits |
| Different motion everywhere (calm, spring, cinema, glitch) | an **animation** preset in the theme (`animation: "spring"`) |
| A gradient, aurora or grid page background; paper cards, dotted charts | **atmosphere** in the theme (`atmosphere: { backdrop, targets }`) |
| A background, texture or composable effect                                       | `effect-surface` (one-line wrapper for any effect) `grainient` `dither` `dither-veil` (privacy mask) `afterglow` `dot-meter` `mesh-gradient` `ambient-background` `ascii` `dot-matrix` `liquid-glass`                                                                              |
| A media card (film, book, album)                                                 | `poster-card` (a pattern over `card`)                                                                                                                                                                                                                                              |
| A login, sign-up, 2FA code, password reset                                       | `auth-login` `auth-signup` `auth-otp` `auth-forgot-password`; your own auth screen: `auth-shell` (centred or split, provider buttons, submit)                                                                                                                                      |
| A whole app frame                                                                | `app-shell` `page-shell` `dashboard-shell` `chatbot`; parts: `workspace-switcher` `user-menu`                                                                                                                                                                                      |
| A settings, ops or developer console page                                        | `settings-page` `env-editor` `api-keys` `ip-allowlist` `team-members` `job-queue` `csv-import` `integrations`; your own settings: `settings`                                                                                                                                       |
| Onboarding, changelog, error pages, pricing                                      | `onboarding` `changelog-timeline` `error-pages` `pricing`                                                                                                                                                                                                                          |

Not in the table, or preparing a new screen: if a `bibz` MCP server is connected, start with `list_categories` to see every shelf and sub-category, drill in with `browse_category(shelf, category?)`, refine with `search_components(query, shelf?, category?, effectAware?)` (searches names, tags and use-cases in English or French), then call `get_component(name)` for props, effect support and a usage snippet. Without MCP, `grep -i "<word>" components.md` (in this folder, grouped by shelf and sub-category). With only the shadcn MCP server: `search_items_in_registries` with `registries: ["@bibz"]` and a **one-word** query (it matches names fuzzily; "animated text" finds nothing useful), then `get_add_command_for_items`; never call `get_item_examples_from_registries` with a broad word (it returns the full source of every match: 200 kB for "kanban"), give it an exact item name. If nothing fits, compose primitives; only then write a new component, following the same rules.

## Install and use

- `npx shadcn@latest add @bibz/<name> [@bibz/<name>…] -y -o < /dev/null`. Dependencies (other items, npm packages) come along.
- Where it lands: primitives `@/components/ui/<name>`, patterns `@/components/<name>`, templates `@/components/blocks/<name>`, libraries `@/lib/…`. Multi-file components import by file (`@/components/ui/data-table/data-table`, `…/data-table/types`).
- **Read the header comment of the installed file before using it**: it gives the parts, the main props and usually a usage sketch. That is the API reference.
- A **template** (`kanban-issues`, `table-users`, `chat`…) is a finished component with fixture data at the top: install it, replace the fixtures with props or real data, keep the structure.

## Compose

- Components are made of named parts, as in shadcn: `Card` `CardHeader` `CardTitle` `CardContent`; `Kanban` `KanbanBoard` `KanbanColumn` `KanbanCard`. Assemble the parts you need; leave out the others.
- Every part takes `className` and its element's props, and sets `data-slot="<component>-<part>"` (the hook for tests and for a style's recipes).
- `asChild` turns a part into your element: `<Button asChild><a href="/x">Open</a></Button>`, `<PosterCard asChild><Link …/></PosterCard>`.
- Containers render what you give them: a kanban column takes any card, a card any header or media. Need a specialised version (a product card)? Write a **pattern**: a small component of your own composed from the primitives. Do not edit the installed primitive or add a one-off variant to it.

## Theme

`Theme` (`@/lib/theme`) is plain JSON: `useTheme()` returns `{ theme, setTheme }`, saved in localStorage. It is a stack of independent layers, each changing every component at once:

| Layer | Field | Decides |
| --- | --- | --- |
| Primitives | registry URL | Radix, Base UI or UI SDK (install time) |
| Style | `skin` | the design language: the eleven above, each needs `@bibz/style-<id>` and its CSS import |
| Tweaks | `tweaks` | `radius`, `shadow`, `colors` / `dark` (page, surface, text, accent) over the style |
| Material | `material` | what surfaces are made of, and how overlays appear |
| Animation | `animation` | how things move |
| Atmosphere | `atmosphere` | backdrop, and a finish (texture + amount) for each part of the UI |
| Palette, icons, fonts | `palette` (+ `hue`, `chroma`), `mode`, `icons.set` / `.stroke`, `fonts.body` / `.display` / `.code` | accent, icon set (non-Lucide: `add @bibz/icons-all` + `<ThemeProvider iconSets={allIconSets}>`), faces (`"style"` or `add @bibz/font-<id>`) |

`texture` (0-2.2) scales the effects. Every field is optional and parsed tolerantly: an unknown value falls back on its default.

```json
{
  "skin": "modern", "palette": "ocean", "mode": "dark", "texture": 1,
  "animation": "spring",
  "material": { "id": "liquid", "params": { "variant": "organic", "liquidity": 60 } },
  "atmosphere": { "backdrop": "aurora", "targets": { "blocks": "paper", "data": { "texture": "halftone", "amount": 0.8 } } },
  "tweaks": { "radius": 26, "shadow": "float", "dark": { "page": "#0b1d2c", "accent": "#7fdcff" } }
}
```

Ids (params, ranges and the full spec: MCP `get_theme_engine`, `docs/engine.md`):
- **material**: solid, glass, liquid, pixel, riso, paper, clay; `reveal` auto or none, drop, pixel, ink, inflate, print.
- **animation**: auto (the style's), calm, spring, cinema, glitch, typewriter, origami, punk, or a spec `{ duration, stagger, easing, enter, overlay… }`.
- **atmosphere.backdrop**: style, plain, gradient, mesh, aurora, grid, orbs, shapes (orbs or shapes behind glass and liquid); **targets** (ground, blocks, primary, secondary, data, film): `{ texture: noise | paper | halftone | scan | pixel, amount 0-1 }` each; **vignette**, **glow** (0-1).
- **tweaks.shadow**: style, none, soft, float, hard, glow.

Component contract (what gets a component every layer for free):
- A surface carries its level next to its colour: `bg-card surface-card`, `bg-surface-raised surface-raised`, `bg-popover surface-overlay`.
- An overlay animates on `data-state` (`data-[state=open]:animate-in data-[state=closed]:animate-out`, `fade-in-0 zoom-in-95`).
- Content that arrives uses `animate-enter`, with `style={{ "--stagger": index }}` on siblings.
- Tokens only: roles and shadcn names, motion through `duration-base`, `ease-enter`, `press`, `lift`, `useMotionPreset`.
- A page or panel that should cascade in when it mounts: `data-enter` on its container (change the value to replay).
- A whole theme from a word: `seedTheme("harbour")` from the engine.

- Change style: `setTheme((t) => withStyle(t, "glass"))` takes the style's palette, icons, fonts and texture; `withStyle(t, id, ["palette"])` keeps the user's palette. A style may propose fonts (`SKINS` in `@/lib/theme-options`): install those `@bibz/font-<id>`.
- A ready-made theme: `add @bibz/preset-<name>` (apple, arcade, bibz, claude, clay, crystal, editorial, fanzine, frost, linear, liquid, mercury, myne, paper, perplexity, pixel, poster, riso, screen, soft, studio, vercel), then `defaultTheme={preset}` from `@/styles/bibz/presets/<name>.json`.
- Scope a theme to a subtree: `applyTheme(element, theme)`.
- A new design language ("make it look like X"): a new style file in the bibz-ui repository (its `/new-style` skill), not component edits in the app.

## Motion

- Micro-interactions: CSS utilities `press`, `lift`, `animate-enter`, `duration-base`, `ease-enter`.
- A component's life (open, close, layout, gestures): `motion/react`, with timings from `useMotionPreset()` (`@/lib/motion`) so they follow the style.
- Choreography (text, stagger, counters, SVG, scroll): the Anime.js components of the Motion shelf. Do not hand-roll these, and do not add GSAP, Lottie or another animation library.
- Reduced motion is handled by all of the above; keep it that way in your own code (`motion-reduced:` variant).

## Before you finish

- `grep -rnE "lucide-react|@tabler/icons|@phosphor-icons|bg-white|text-black|(bg|text|border)-(gray|zinc|slate|neutral)-[0-9]|#[0-9a-fA-F]{6}" src --include=*.tsx` (skip `src/lib/icons/`) returns nothing of yours.
- Typecheck and build pass; look at the screen in light and dark, and in a second style if several are installed.
