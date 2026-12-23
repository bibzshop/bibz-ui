---

name: bibz-ui
description: Build React UI with Bibz UI, the `@bibz` shadcn registry (also the `@bibzshop/ui` package) - find, install, compose and theme its components. Use whenever you create or change UI (a page, form, table, kanban, calendar, chart, dashboard, chat, landing page, animation, background effect, theme) in a project that has `@bibz` in components.json, a `src/styles/bibz/` folder or `@bibzshop/ui` in package.json, or when asked to use Bibz UI. Read it before writing any component by hand.
---

# Building with Bibz UI

About 330 React components, blocks included (React 19, Tailwind 4, TypeScript strict; on Radix, Base UI or UI SDK). Your job is to **find the component that exists, install it, compose it**, not to write one.

A project takes them in one of two ways; look at which one it uses and keep it:

- **Registry** (`@bibz` in `components.json`): `npx shadcn@latest add @bibz/<name> -y -o`, then import from `@/components/…`. The file written is a one-line re-export of `@bibzshop/ui`, so `pnpm update @bibzshop/ui` brings new versions. `@bibz/<name>-src` copies the source instead, only for a component you must change inside; never for the theme or the icons.
- **Package** (`@bibzshop/ui` in `package.json`, no `@bibz`): `import { Button } from "@bibzshop/ui/button"`, one path per item name below, or a family (`@bibzshop/ui/base`). See "By import".

Next to this file: `components.md` (every item, one line each: grep it) and `recipes.md` (twelve worked screens: theme root, app shell, settings form, CRUD table, kanban, chat, dashboard, landing, agents, login and settings, chart card, list page).

## Three rules

1. **Icons only from `@/lib/icons`** (package: `@bibzshop/ui/icons`), under their Lucide names (`import { ChevronDown, Search } from "@/lib/icons"`). Never `lucide-react` or any icon package: the theme swaps the set.
2. **Tokens and roles only, never a raw colour.** `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `border-border`, `bg-surface-raised`, `border-line`, `rounded-(--card-radius)`, `shadow-(--card-shadow)`, `text-success|warning|info|destructive`, `var(--chart-1)`…`--chart-5`. No `bg-white`, `text-gray-500`, `#hex`, `dark:` colour pairs: they break every style, palette and dark mode. The smallest text is `text-2xs`.
3. **The style owns the look.** Do not restyle a component to change its identity (corners, shadows, borders, fonts): pick or write a style. `className` is for layout (size, spacing, grid).

## Find a component

| I need                                                                                            | Use                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A button, a choice among a few                                                                    | `button` `icon-button` `button-group`; one of two to five views: `segmented-control`; on or off: `switch` `toggle` `toggle-chip` (a filter); one of a list: `radio-group`, or `toggle-group` in a toolbar; a value in a range: `slider`                                       |
| A form                                                                                            | `field` (layout) + `input` `select` `checkbox` `switch` `textarea`…; `form` for react-hook-form validation                                                                                                                                                                    |
| A typed field                                                                                     | `number-field` `money-field` `duration-field` `time-field` `stepper` `number-scrubber` `weekday-picker` `input-otp` `rating` `color-picker` `password-input` `path-field`; a key chord: `shortcut-recorder` (shown with `kbd`); an icon and its colour: `icon-picker`         |
| Pick from a list, dates, files                                                                    | `combobox` `autocomplete` (free text + suggestions) `multi-select` `tags-input` `choice-cards` `image-select` `date-picker` `date-time-picker` `calendar` `mini-calendar` `recurrence-picker` `file-upload`; a round menu you turn: `dial`                                    |
| Search, edit in place                                                                             | `search-input` (debounced, shortcut) `editable`                                                                                                                                                                                                                               |
| A data table (sort, filter, edit, 10k rows, server mode, saved views, tree rows)                  | `data-table`; ready-made: `table-users` `table-invoices` `table-virtual` `table-rich` `table-tree`. Static rows: `table`                                                                                                                                                      |
| Filters as chips over any list or board                                                           | `filter-bar` (field, operator, value, saved views; `filterItems` runs them). `data-table` has its own                                                                                                                                                                         |
| Something to do on selected rows                                                                  | `action-bar` (floats up with the count and the actions)                                                                                                                                                                                                                       |
| A long list, thousands of rows, infinite loading                                                  | `virtual-list` (sticky groups, keyboard); a table: `data-table`; a short list row: `item`                                                                                                                                                                                     |
| One data set in several views                                                                     | `data-view` (tabs, search, facets, detail sheet) with `views-roadmap` `views-catalog` ready-made; visual grids: `media-grid` (bento, masonry) `accordion-gallery` `flex-carousel` `constellation-grid`                                                                        |
| Rich cells: progress, sparkline, delta, avatars, money, dates, tags                               | `data-cells`; inline charts: `micro-chart`                                                                                                                                                                                                                                    |
| A kanban, a sortable list                                                                         | `kanban` (`kanban-issues` `kanban-crm` `kanban-swimlanes`), `sortable`                                                                                                                                                                                                        |
| A calendar of events, a planning, a timeline of tasks                                             | `big-calendar` (`calendar-planning`), `gantt` (`gantt-roadmap`)                                                                                                                                                                                                               |
| A chart                                                                                           | `chart` (Recharts; `ChartCard` + `ChartReadout` + `ChartScrub` for a header that reads the hovered point); `sankey-chart`; uptime: `status-bars`; activity by day: `activity-heatmap`; allocation: `ratio-balancer`; inline: `micro-chart`                                    |
| A dashboard                                                                                       | `stat-card` + `chart` + `number-ticker`; whole: `dashboard-shell`; tiles to drag and resize: `dashboard` (`dashboard-analytics`)                                                                                                                                              |
| A node graph or workflow editor                                                                   | canvas and parts: `flow` `flow-node` `flow-handle` `flow-edge` `flow-nodes`; a builder (n8n-like): `flow-editor` + `flow-node-kinds`; ready: `flow-agent-builder` `flow-automation-builder` `flow-etl-pipeline`                                                               |
| A laid-out diagram                                                                                | `flow-layout`; ready: `flow-org-chart` `flow-mind-map` `flow-state-machine` `flow-data-lineage` `flow-decision-tree` `flow-dependency-graph` `flow-ci-pipeline` `flow-swimlanes`                                                                                              |
| A network graph (knowledge, social, dependencies)                                                 | `graph` + `graph-layout` `graph-controls` `graph-search` `graph-legend` `graph-tooltip` `graph-node-details` `graph-minimap`; ready: `graph-knowledge` `graph-social-network` `graph-service-map` `graph-citations`                                                           |
| A 3D part to show or tune                                                                         | `model-viewer` `print-material` `material-swatch` `parameter-panel`                                                                                                                                                                                                           |
| A chat                                                                                            | `chat` (screen) or `chatbot` (whole workspace); parts: `message-scroller` `conversation` `message` `chat-bubble` `prompt-input` `suggestion` `actions` `sources` `citations` `model-selector` `speech-input` `voice-pill`                                                     |
| What an agent does                                                                                | its steps on one rail: `run` (`tool`, `reasoning`, `plan` and `task` are its rows; `activity-thread` draws it all from data); right now: `action-loader`; approve a call, a plan, a question: `approval-card`; tokens: `context-gauge`                                        |
| Code, changes, output, files                                                                      | `code-block` `diff-viewer` `log-view` (terminal) `log-stream` (structured) `file-tree` `json-inspector`                                                                                                                                                                       |
| The home of an agent app                                                                          | `command-center` (what needs you, runs in progress, a prompt)                                                                                                                                                                                                                 |
| An agent's face, card, team, settings                                                             | `persona` (its character, plain JSON) `persona-creator` `agent-mascot` `agent-avatar` `agent-card` `agent-roster` `agent-icon` (provider marks) `agent-editor` `agent-launcher` `session-list`; MCP servers and skills: `connector-card`                                      |
| An app frame                                                                                      | `sidebar` + `page-header` or `view-header`, `mobile-dock` `breadcrumb` `branched-menu` `toolbar`; ready: `app-shell` `page-shell`; parts: `workspace-switcher` `user-menu`                                                                                                    |
| Move around                                                                                       | `tabs` `navigation-menu` `menubar` `pagination` `table-of-contents` (follows the reading) `command` (palette) `resizable`                                                                                                                                                     |
| Something over the page                                                                           | `dialog` `sheet` `drawer` `popover` `dropdown-menu` `context-menu` `hover-card` `tooltip` `sonner` (toasts); "are you sure": `confirm-dialog` (`await confirm()`) or `alert-dialog`; images: `lightbox`; a guided tour: `tour`                                                |
| Status, empty, loading                                                                            | `badge` `status-indicator` `status-capsule` `status-mark` `alert` (inline) `banner` (page-wide) `empty` `skeleton` `spinner` `progress`; a reading in a range: `meter`; against a target: `pace-bar`; a crash in one part: `error-boundary`                                   |
| A block of content                                                                                | `card` `accordion` `collapsible` `carousel` `separator` `scroll-area` `aspect-ratio`                                                                                                                                                                                          |
| Text, dates, facts                                                                                | `relative-time` ("5 minutes ago", live) `show-more` (cut long text or lists) `description-list` `activity-feed` (events by day) `timeline` `tree` `avatar` `avatar-group` `copy-button`                                                                                       |
| Notifications, comments                                                                           | `notification-center` `comment-thread`                                                                                                                                                                                                                                        |
| Mail, files                                                                                       | `inbox` (three panes) `file-manager` (grid or list, upload, preview)                                                                                                                                                                                                          |
| Row gestures, A-or-B choice                                                                       | `swipe-actions` `duel`                                                                                                                                                                                                                                                        |
| Media, images, codes                                                                              | `picture` (an `<img>` that follows the page's render) `media-player` `image-viewer` `image-compare` `image-reveal` `dither-image` `sand-away` `qr-code`                                                                                                                       |
| A markdown editor                                                                                 | `markdown-editor`                                                                                                                                                                                                                                                             |
| A rich text editor (Notion-like, comments, e-mail)                                                | `block-editor` (all of it) or `rich-text-editor` + `editor-toolbar` `editor-bubble-menu` `editor-slash-command` `editor-mention` `editor-table`…; chat field: `editor-composer`; read-only: `rich-text-viewer`; ready: `document-page` `rich-comment-thread` `email-composer` |
| A whiteboard                                                                                      | `whiteboard` + `whiteboard-toolbar` `whiteboard-library` `whiteboard-export-menu` `whiteboard-collaborators`; static: `whiteboard-viewer`; ready: `brainstorm-board` `wireframe-sketch` `retro-board`                                                                         |
| A landing page                                                                                    | `landing-hero` `landing-features` `pricing` `landing-footer`                                                                                                                                                                                                                  |
| Login, sign-up, 2FA, password reset                                                               | `auth-login` `auth-signup` `auth-otp` `auth-forgot-password`; your own: `auth-shell`                                                                                                                                                                                          |
| Settings, billing, admin                                                                          | `settings-page` (your own: `settings`) `billing` (plan, usage, invoices) `team-members` `api-keys` `env-editor` `ip-allowlist` `job-queue` `integrations` `csv-import`                                                                                                        |
| Onboarding, changelog, error pages                                                                | `onboarding` `changelog-timeline` `error-pages`                                                                                                                                                                                                                               |
| Animated text, icons, numbers                                                                     | `text-reveal` `text-scramble` `text-typewriter` `text-shimmer` `text-rotate` `number-ticker` `number-roll` `animated-icons` `stamp`                                                                                                                                           |
| Entrances, scroll, pointer                                                                        | `reveal` `stagger` `marquee` `parallax` `scroll-progress`; `magnetic` `tilt` `spotlight` `ripple`; SVG: `draw` `morph`                                                                                                                                                        |
| A glass, liquid, pixel or paper look everywhere; other motion; a gradient or grid behind the page | not a component: the theme's material, animation and atmosphere (below)                                                                                                                                                                                                       |
| A background or effect in one place                                                               | `effect-surface` (any effect, one wrapper) `grainient` `mesh-gradient` `ambient-background` `dither` `ascii` `liquid-glass` `afterglow` `dot-matrix`; hide a secret: `dither-veil`                                                                                            |
| A media card (film, book, album)                                                                  | `poster-card`                                                                                                                                                                                                                                                                 |

Not in the table: with a `bibz` MCP server, `search_components("<two or three words>")` then `get_component(name)` for props and a snippet. Without it, `grep -i "<word>" components.md`. With only the shadcn MCP server, `search_items_in_registries` with `registries: ["@bibz"]` and **one word**, and `get_item_examples_from_registries` with an exact item name only (a broad word returns 200 kB). If nothing fits, compose primitives; only then write a component, with the same rules.

## Install and use

- `npx shadcn@latest add @bibz/<name> [@bibz/<name>…] -y -o < /dev/null`. Dependencies (items and npm packages) come along. `-o` also writes over a `-src` copy the project owns when it is a dependency: check `git status` after.
- Where it lands: primitives `@/components/ui/<name>`, patterns `@/components/<name>`, templates `@/components/blocks/<name>`, libraries `@/lib/…`. Multi-file components import by file (`@/components/ui/data-table/data-table`, `…/data-table/types`).
- **Know the parts and props before using it**: `get_component(name)`; or the types of the file it re-exports, whose header comment gives the parts, the main props and a sketch: `@bibzshop/ui/data/ui/filter-bar/filter-bar` is `node_modules/@bibzshop/ui/dist/data/ui/filter-bar/filter-bar.d.ts`.
- A **template** (`kanban-issues`, `table-users`, `chat`…) renders with fixture data: give it your data through its props. To change its structure, add its `-src`.

### By import

- `pnpm add @bibzshop/ui`; CSS: `@import "tailwindcss"; @import "@bibzshop/ui/styles.css";`.
- `@bibzshop/ui/<item>` for one component; families: `/core /base /patterns /agents /data /gantt /flow /graph /three /editor /whiteboard /ai /motion /fx /blocks`. Theme: `@bibzshop/ui/theme`.
- Base UI: `@bibzshop/ui/base-ui/<item>`; UI SDK: `@bibzshop/ui/ui-sdk/<item>`.
- Charts, the big calendar, markdown, code, flow, graph, 3D, editor and whiteboard need their own packages: `get_component` or the package's README gives the `pnpm add` line. `Can't resolve 'recharts'` and `Could not resolve "recharts" imported by "@bibzshop/ui"` mean that.

## Set a project up (once)

Already done if `components.json` declares `@bibz` and `src/lib/theme.tsx` exists. Otherwise:

1. `npx shadcn@latest init` (needs the `@/` alias on `src/`).
2. In `components.json`: `"registries": { "@bibz": "https://ui.bibz-lab.fr/r/{name}.json" }`: Radix, the default. Base UI: `…/r/base-ui/{name}.json`; UI SDK (beta): `…/r/ui-sdk/{name}.json`, then `@import "@ui-sdk/core/layer.css";` first in the main CSS. Same items, props and look: keep the URL a project already has, never mix two.
3. `npx shadcn@latest add @bibz/theme @bibz/style-<id> -y -o < /dev/null`. Styles: flat, modern, tonal, glass, liquid, neumorph, clay, brutalist, bitmap, notion, nothing, myne, and after a brand: apple, claude, perplexity, linear, vercel, stripe, raycast, supabase (`@bibz/styles-all` for all). `-o` is required: `-y` alone stops at "file already exists".
4. Main CSS: keep exactly these lines and delete what `shadcn init` wrote (`@import "shadcn/tailwind.css"`, the `@theme inline`, `:root`, `.dark` and `@layer base` blocks): shadcn's tokens would override the theme.

   ```css
   @import "tailwindcss";
   @import "tw-animate-css";
   @import "./styles/bibz/bibz.css";
   @import "./styles/bibz/skins/notion.css"; /* one per installed style, or skins/index.css with styles-all */
   ```

5. Wrap the app (replace shadcn's own `theme-provider` if the template has one):

   ```tsx
   import { DEFAULT_THEME, ThemeProvider, withStyle } from "@/lib/theme";

   const defaultTheme = withStyle(DEFAULT_THEME, "notion");
   <ThemeProvider defaultTheme={defaultTheme}><App /></ThemeProvider>
   ```

6. Server-rendered (Next): `<html suppressHydrationWarning>`, and in `<head>` `<script dangerouslySetInnerHTML={{ __html: themeScript({ defaultTheme }) }} />` (`themeScript` from `@/lib/theme`), so the saved theme is there before the first paint. Components work from server components; import icons in client components.

## Compose

- Components are made of named parts, as in shadcn: `Card` `CardHeader` `CardTitle` `CardContent`; `Kanban` `KanbanBoard` `KanbanColumn` `KanbanCard`. Assemble the parts you need; leave out the others.
- Every part takes `className` and its element's props, and sets `data-slot="<component>-<part>"`.
- **Buttons, one filled one per view.** `default` is the main action, `outline` or `secondary` the others, `ghost` in a toolbar or a row, `destructive` for what cannot be undone, `link` in text. The rest are for a moment: `gradient` for the one action a landing page or an AI feature is about; `inverse` on a coloured or busy ground; `elevated` for a control that floats over content; `glass` over a picture or a gradient, never on a plain page; `keycap` for a key; `soft` for a quiet yes. Do not mix more than three on a screen. `size="xl"` is for a landing page; `shape="pill"` or `"square"` only when the layout needs it, the corner is the style's. An arrow that moves on hover: `<ArrowRight data-nudge="right" />`.
- `asChild` turns a part into your element: `<Button asChild><a href="/x">Open</a></Button>`.
- Containers render what you give them: a kanban column takes any card. A specialised version (a product card) is a small component of your own composed from the primitives, not an edit of the primitive.

## Theme

`Theme` (`@/lib/theme`) is plain JSON: `useTheme()` returns `{ theme, setTheme }`, saved in localStorage. It is a stack of independent layers, each changing every component at once:

| Layer                 | Field                                                                                               | Decides                                                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Primitives            | registry URL                                                                                        | Radix, Base UI or UI SDK (install time)                                                                                                     |
| Style                 | `skin`                                                                                              | the design language: the styles above, each needs `@bibz/style-<id>` and its CSS import                                                     |
| Nerves                | `nerves`                                                                                            | how the parts answer a hand: how a mark travels, a press gives, a menu opens                                                                |
| Render                | `render`                                                                                            | what a tone is drawn with, in charts, gauges, pictures and the filled buttons                                                               |
| Tweaks                | `tweaks`                                                                                            | `radius`, `shadow`, `colors` / `dark` (page, surface, text, accent) over the style                                                          |
| Material              | `material`                                                                                          | what surfaces are made of, and how overlays appear                                                                                          |
| Animation             | `animation`                                                                                         | how things move                                                                                                                             |
| Atmosphere            | `atmosphere`                                                                                        | backdrop, and a finish (texture + amount) for each part of the UI                                                                           |
| Palette, icons, fonts | `palette` (+ `hue`, `chroma`), `mode`, `icons.set` / `.stroke`, `fonts.body` / `.display` / `.code` | accent, icon set (non-Lucide: `add @bibz/icons-all` + `<ThemeProvider iconSets={allIconSets}>`), faces (`"style"` or `add @bibz/font-<id>`) |

`texture` (0-2.2) scales the effects; at 0 the render is plain. Every field is optional and parsed tolerantly: an unknown value falls back on its default.

```json
{
  "skin": "modern",
  "palette": "ocean",
  "mode": "dark",
  "texture": 1,
  "nerves": "liquid",
  "render": "dot",
  "animation": "spring",
  "material": { "id": "liquid", "params": { "variant": "organic", "liquidity": 60 } },
  "atmosphere": {
    "backdrop": "aurora",
    "targets": { "blocks": "paper", "data": { "texture": "halftone", "amount": 0.8 } }
  },
  "tweaks": { "radius": 26, "shadow": "float", "dark": { "page": "#0b1d2c", "accent": "#7fdcff" } }
}
```

Ids (params, ranges and the full spec: MCP `get_theme_engine`, `docs/engine.md`):

- **nerves**: auto (the animation's, else the style's), slide, liquid, elastic, snap, ink, soft, still.
- **render**: auto (the style's), plain, dot, pixel, dither, halftone, lines, noise. Do not use `effect` for dots or dither any more.
- **material**: solid, glass, liquid, pixel, riso, paper, clay; `reveal` auto or none, drop, pixel, ink, inflate, print.
- **animation**: auto (the style's), calm, spring, cinema, glitch, typewriter, origami, punk, or a spec `{ duration, stagger, easing, enter, overlay… }`.
- **atmosphere.backdrop**: style, plain, gradient, mesh, aurora, grid, orbs, shapes (orbs or shapes behind glass and liquid); **targets** (ground, blocks, primary, secondary, data, film): `{ texture: noise | paper | halftone | scan | pixel, amount 0-1 }` each; **vignette**, **glow** (0-1).
- **tweaks.shadow**: style, none, soft, float, hard, glow.

Render doses itself: strong on a landing page, quiet in a form, none in a table or a menu. Two attributes when the page knows better:

- `data-render-role="hero"` on the block that opens a landing page (`<LandingHero data-render-role="hero">`): its button carries the marks in full. One per page, never on a card or a form.
- `data-render="plain"` on a region where marks would get in the way: a dense admin screen, a print view, a brand logo. A chart takes `mode="default"` for that.
  Never draw dots, grain or a halftone by hand over a button or a card.

Component contract (what gets a component every layer for free):

- A surface carries its level next to its colour: `bg-card surface-card`, `bg-surface-raised surface-raised`, `bg-popover surface-overlay`.
- An overlay animates on `data-state` (`data-[state=open]:animate-in data-[state=closed]:animate-out`, `fade-in-0 zoom-in-95`).
- Content that arrives uses `animate-enter`, with `style={{ "--stagger": index }}` on siblings.
- Tokens only: roles and shadcn names, motion through `duration-base`, `ease-enter`, `press`, `lift`, `useMotionPreset`.
- A set where one item is chosen: use `tabs`, `segmented-control` or `toggle-group`, whose mark travels with the nerves. Do not animate a pill of your own.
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
