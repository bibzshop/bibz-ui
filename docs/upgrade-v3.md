# From 1.x to 3.0

3.0 follows 1.15.0; there is no 2.x. Every import path and stylesheet path of 1.x still works. What changes: the heavy libraries are no longer installed for you, some looks and defaults, and the names below.

## 1. Update

React 19.2 or later is now required (1.x took any 19): run `pnpm update react react-dom` first if yours is older.

With the registry (`@/components/ui/…` re-exports):

```sh
pnpm update @bibzshop/ui --latest
npx shadcn@latest add @bibz/theme -y -o     # two new files: theme-provider, theme-script
```

A component added with a 1.x registry did not write its heavy packages in your `package.json` (they came with `@bibzshop/ui`). Add them with the lines of section 2, or run `add` again on the components of its table: a 3.0 item brings its own.

`@bibz/<name>-src` copies do not change until you add them again.

By import: add the packages of the families you use (section 2). You may drop `@import "tw-animate-css"` from your CSS: the library's sheet brings it, and twice is harmless.

## 2. Packages to add

1.x installed every library of every family, 600 MB of them. 3.0 installs what the base components need; the rest are optional peers.

<!-- packages:start (scripts/docs-gen.mjs) -->
`/core` `/base` `/patterns` `/motion` `/fx` `/gantt` `/agents` need nothing more than `@bibzshop/ui`. The others, once per family used:

```sh
# /ai: messages, code, diffs
pnpm add shiki@4 streamdown@2
# /data: charts, big calendar, markdown editor
pnpm add @codemirror/autocomplete@6 @codemirror/commands@6 @codemirror/lang-markdown@6 @codemirror/language@6 @codemirror/state@6 @codemirror/view@6 @types/react-big-calendar@1 react-big-calendar@1 recharts@3 shiki@4 streamdown@2
# /flow: node graphs
pnpm add @dagrejs/dagre@3 @xyflow/react@13 elkjs@0.12
# /graph: network graphs
pnpm add graphology-communities-louvain@2 graphology-layout-forceatlas2@0.10 graphology-layout@0.6 graphology-types@0.24 graphology@0.26 sigma@4
# /three: the 3D viewer
pnpm add @react-three/drei@10 @react-three/fiber@9 @types/three@0.187 three@0.188
# /editor: rich text
pnpm add @tiptap/core@3 @tiptap/extension-bubble-menu@3 @tiptap/extension-code-block-lowlight@3 @tiptap/extension-code-block@3 @tiptap/extension-collaboration@3 @tiptap/extension-drag-handle-react@3 @tiptap/extension-drag-handle@3 @tiptap/extension-emoji@3 @tiptap/extension-floating-menu@3 @tiptap/extension-highlight@3 @tiptap/extension-image@3 @tiptap/extension-list@3 @tiptap/extension-mention@3 @tiptap/extension-node-range@3 @tiptap/extension-table@3 @tiptap/extension-text-align@3 @tiptap/extensions@3 @tiptap/markdown@3 @tiptap/pm@3 @tiptap/react@3 @tiptap/starter-kit@3 @tiptap/suggestion@3 @tiptap/y-tiptap@3 highlight.js@11 lowlight@3 y-protocols@1 yjs@13
# /whiteboard
pnpm add @excalidraw/excalidraw@0.18
# /icon-sets: the four other icon sets
pnpm add @tabler/icons-react@3 @phosphor-icons/react@2 @hugeicons/react@1 @hugeicons/core-free-icons@4
# /base-ui/…: every component on Base UI
pnpm add @base-ui/react@1
# /ui-sdk/…: every component on UI SDK (beta)
pnpm add @ui-sdk/react@0.1.0-beta.26 @ui-sdk/core@0.1.0-beta.26
```

`/ai` and `/data` by component, when you import one path (`@bibzshop/ui/chart`); one that is not listed needs nothing:

| Component | Packages |
| --- | --- |
| `big-calendar` | `@types/react-big-calendar@1 react-big-calendar@1` |
| `chart` `dashboard` | `recharts@3` |
| `markdown-editor` | `@codemirror/autocomplete@6 @codemirror/commands@6 @codemirror/lang-markdown@6 @codemirror/language@6 @codemirror/state@6 @codemirror/view@6 shiki@4 streamdown@2` |
| `message` `chat` `tool` `activity-thread` `code-block` `diff-viewer` `log-stream` | `shiki@4 streamdown@2` |

A block (`/blocks`) needs what its components need: `dashboard-analytics` takes the chart's packages, `document-page` the editor's. Import blocks one by one.
<!-- packages:end -->

A missing one names itself:

- Next: the build stops on `Can't resolve 'recharts'`.
- Vite: the build stops on `"Canvas" is not exported by "__vite-optional-peer-dep:@react-three/fiber:@bibzshop/ui"`. For the chart, the graph and the whiteboard it passes, and the page throws `Could not resolve "recharts" imported by "@bibzshop/ui". Is it installed?`: open those pages once after the update.

Two majors moved inside the library. Only code of yours that uses them directly is concerned: `animejs` 4 → 5, `react-grid-layout` 2 → 3. `@remixicon/react` is no longer a dependency: the Remix set is drawn from the package's own files.

## 3. Server rendering, no flash

New: `themeScript()` paints the visitor's theme before the first paint. Give it the same `defaultTheme` and `storageKey` as the provider.

```tsx
<html lang="en" suppressHydrationWarning>
  <head><script dangerouslySetInnerHTML={{ __html: themeScript({ defaultTheme }) }} /></head>
```

`suppressHydrationWarning` goes on `<html>` only: the script changes its attributes before React reads them. `ThemeProvider` now writes localStorage when the visitor changes the theme, not at the first mount: a new `defaultTheme` reaches everyone who never chose one.

## 4. Lighter imports (optional)

- `@bibzshop/ui/button`: one path per component, next to the families. Prefer it in Next's server components, where a family import ships the whole family.
- CSS by parts instead of `styles.css`: `theme.css`, `skins/<id>.css`, then one `<family>.css` per family used. About half the CSS.

## 5. Breaking changes

### Names gone or moved

| Before                                    | Now                                                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `Billing` type (`/blocks`)                | `import type { Billing } from "@bibzshop/ui/pricing"`; in `/blocks` the name is the new billing page |
| `CodeTheme`, `codeToTokens` (`/ai`)       | gone: code colours follow the theme, use `CodeBlock`                                                 |
| `StepDot` (`/ai`)                         | gone: `Run` and its parts draw the rail                                                              |
| `INLINE_EDITOR` (`/data`)                 | gone, internal                                                                                       |
| `effectFill`, `resolveFillMode` (`/data`) | gone: `fillMask` cuts an HTML bar into marks, `chartFill` fills a series                             |
| `DashSparkline`, `DashDonut` (`/data`)    | gone: `Sparkline` and `Donut` of `micro-chart`                                                       |
| `DashboardTab` (`/blocks`)                | gone with the dashboard's tabs: `DashboardView` names the views                                      |

### Props

| Component                  | Change                                                                                                                                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Input`, `InputGroupInput` | `size` is `"sm" \| "default" \| "lg"`, no longer the HTML attribute: set a width with a class                                                                                                                                             |
| `DashboardShell`           | `heading`, `defaultTab`, `defaultChartMode`, `onChartModeChange` gone; figures are given per period in `data`, with `chartMode` and `defaultView`. Once it has `data`, the Sources and Uptime views show only with `sources` and `uptime` |
| `PageShell`                | an item has no `branch` or `region`; `breadcrumb` also takes `{ label, href }` crumbs                                                                                                                                                     |
| `ChangelogTimeline`        | `showScrubber` gone; a release has no `author` or `highlight` (`label`, `metric`, `caption`), its `summary` is optional and `media` holds a picture                                                                                       |
| `TeamMembers`              | `animatedMeter` gone                                                                                                                                                                                                                      |
| `TableTree`                | `onExport` receives the selected ids                                                                                                                                                                                                      |
| `QuestionApproval`         | labels `single` and `keys` gone                                                                                                                                                                                                           |
| `ChartPatternDefs`         | `dotRadius`, `dotSpacing`, `ditherPixel` and `washOpacity` do nothing: the marks sit on the page's lattice, the wash is the style's `--chart-wash`. Remove them, they go in the next major                                                |
| `DataTable` internals      | `GridBody` takes `config` (required) and no `rowColor`; `GridCell` takes `rowId`, and its `onEdit` is `(id, field, value, row)`                                                                                                           |

If you pass a **whole** labels object (a translation typed with the full type), new keys are required:
`DataTableLabels` (`range`, `colorNone`, `saveFailed`, `clearSearch`, `yes`, `no`, `emptyCell`, `resizeColumn`, `moveColumn`, `loading`, `actions`), `MarkdownEditorLabels` (`source`), `WorkspaceSwitcherLabels` (`current`). The `labels` props themselves stay partial. Same for a full `GraphTheme` (`labelPlate`).

### Defaults and behaviour

- `SelectContent` opens under its trigger (`position="popper"`, `align="start"`); `position="item-aligned"` brings the old one back.
- Tooltips wait 300 ms (`TooltipProvider delayDuration={0}` for the old one), and work without a provider.
- Charts, gauges and progress bars are drawn in the page's **render** (dots, pixels, dither, halftone, lines, grain), which the style proposes: Nothing, Bitmap, Brutalist and Myne have one, the others are plain. Turn it off with `"render": "plain"` in the theme, or for one chart with `mode="default"`.
- A style no longer proposes an `effect`. A saved theme that says `"effect": "dot"` or `"dither"` keeps its drawing; in a new one write `"render": "dot"`.
- `AgentCard`: `glow` and `interactive` are off by default.
- `Spotlight` intensity 0.22 → 0.14; `TextTypewriter` speed 55 → 45 and delete speed 28 → 20.
- `DiffViewer` wraps long lines in a narrow box when `wrap` is unset; `wrap={false}` never does, as before.
- A loading `Button` ignores clicks and keys, does not submit its form, does not open the menu it triggers, and its clicks do not reach the element around it.
- `Skeleton` hides its children: it takes their exact size, and `loading={false}` shows them. In 1.x they stayed visible.
- `NativeSelect` is as wide as its longest option; `className="w-full"` fills the row, and inside a `Field` it still does by itself.
- A disabled field with a `name` (`Combobox`, `MultiSelect`, `DatePicker`, `MoneyField`…) is no longer sent with its form, like a native one.
- `TimeField` changes on the wheel only while focused. Its segments are inputs (still `role="spinbutton"`): a test reads their `value`, not their text.
- `DataTable` takes an edit at once and puts the old value back when saving fails.
- `DataTable` tints a row only with the profile's `rowColor` or a column picked in "Color rows". 1.x also guessed a tint from enum options and from `enabled`, `active` or `isDisabled`: write a `rowColor` to keep it.
- `PromptInput` ignores a send while its `status` is `"submitted"` or `"streaming"`, and the text stays in the field. Set `queue` if your app queues or steers messages during an answer: 1.x always called `onSubmit`.
- `PromptInput` gives the text back when `onSubmit` throws or its promise rejects.
- `MessageResponse` draws code fences with `CodeBlock`: no line numbers unless you pass `lineNumbers`, no download button, and `shikiTheme` or a fence's `startLine` has no effect.
- `TableInvoices` does not fetch again when only `fetcher` changes: change `refreshKey`.
- `Integrations` shows "Test connection" only with `onTestConnection`; 1.x played a sample check without it.

### Styles, for custom CSS and tests

- `text-primary`, `text-success`, `text-warning`, `text-info`, `text-destructive` are now inks readable on the page, not the raw fill. For the fill itself use the variable (`var(--success)`). They follow a wrapper that restates `--primary`, and a `.dark` island.
- CSS variables gone: `--clay-ink`, `--tonal-ground`, `--tonal-plane`.
- `data-slot`s gone: `approval-card-wash`, `approval-card-progress`, `confirm-dialog-icon`, `pace-bar-pulse`.
- The shape of the small parts (a slider's handle, a tray of tabs, a switch, a checkbox) comes from the style, through the form roles (`--slider-thumb-w`, `--tray-radius`, `--mark-fill`…). CSS of yours that resized one should set the role on it instead.
- The mark of tabs, segmented controls and toggle groups is one element that travels, `[data-slot$="-indicator"]`: do not paint the chosen item itself.
- Every style was redrawn: screenshot tests need new references.

## 6. Check

```sh
pnpm typecheck && pnpm build
```

The type errors name every prop and label above. Defaults and looks do not show there: open the screens that use a select, a tooltip or an agent card.
