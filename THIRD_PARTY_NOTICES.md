# Third-party notices

Bibz UI copies code from the projects below. Each keeps its licence; the full text of each licence is reproduced here or linked.

## Leo's own projects

- **Myne** (`@myne/ui`) and **Maestro** (`@maestro/ui`): the theme (roles, styles, palettes, motion), the components and the icon module come from them. Same author.

## shadcn/ui

- https://github.com/shadcn-ui/ui — MIT License, Copyright (c) 2023 shadcn.
- The base components (via Myne's copies, or straight from the `new-york-v4` registry for the ones Myne lacks) and the icon name equivalences (from its `IconPlaceholder` sources).

## Icon sets (dependencies, not copied)

- Lucide — ISC. Tabler Icons — MIT. Phosphor Icons — MIT. Hugeicons free — MIT. Remix Icon — Remix Icon License 1.0 (https://github.com/Remix-Design/RemixIcon/blob/master/License): usable inside a larger work whose primary value is not the icons.

<!-- Families append their sources below: project, URL, licence, copyright line, what was copied. -->

## Vercel AI Elements (AI family)

- https://github.com/vercel/ai-elements — Apache License 2.0, Copyright Vercel, Inc. Full text: http://www.apache.org/licenses/LICENSE-2.0
- The structure and API of `registry/ai/ui/` (conversation, message, prompt-input, tool, code-block, shimmer, reasoning, plan, task, suggestion, actions, loader), via Myne's and Maestro's adaptations. Notice kept in `registry/ai/NOTICE`.
- Dependencies of the AI family (not copied): Streamdown (Apache-2.0, Vercel), Shiki (MIT), use-stick-to-bottom (MIT, StackBlitz), nanoid (MIT).
## data family

- **shadcn/ui chart** — https://github.com/shadcn-ui/ui — MIT, Copyright (c) 2023 shadcn. `registry/data/ui/chart.tsx` (via Myne's copy).
- **shadcn-ui-big-calendar** — https://github.com/list-jonas/shadcn-ui-big-calendar — MIT. The themed react-big-calendar stylesheet in `registry/data/ui/big-calendar/big-calendar.css` (via Myne's copy).
- **react-big-calendar** — https://github.com/jquense/react-big-calendar — MIT, Copyright (c) 2015 Jason Quense. Its base stylesheet (inside the themed one above) and the drag-and-drop addon stylesheet, appended to `big-calendar.css`.
- Dependencies, not copied: TanStack Table (MIT), react-big-calendar (MIT), date-fns (MIT), Recharts (MIT), react-grid-layout (MIT), CodeMirror 6 (MIT).
## ReUI (gantt family)

- https://github.com/keenthemes/reui (registry https://reui.io/r/radix-nova/gantt.json) — MIT License, Copyright (c) 2025 Keenthemes Inc.
- Copied: the Gantt (the `gantt` item: `gantt`, `gantt-view`, `gantt-nav`, `gantt-bar`, `gantt-dnd`, `gantt-lib`, `gantt-recurrence`, `gantt-i18n`, `gantt-types` files) in `registry/gantt/ui/gantt/`, fetched on 2026-12-08. Changed: imports (Bibz base primitives, icon module, `cn`), bar colour presets on the Bibz `--cat-*` slots, non-null assertions for `noUncheckedIndexedAccess`, an unused type removed for `noUnusedLocals`.

MIT License

Copyright (c) 2025 Keenthemes Inc

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## motion family

- Written for Bibz UI; no third-party source copied. React Bits, Magic UI, Motion Primitives and Animate UI were looked at as a catalogue of ideas only.
- Dependency, not copied: Anime.js 4 (https://github.com/juliangarnier/anime) — MIT, Copyright (c) 2025 Julian Garnier.

## base family: display and feedback additions (tree, activity-feed, banner, avatar-group, stat-card, description-list, copy-button, lightbox, tour)

- `copy-button`: `useCopy` keeps the clipboard logic of Vercel AI Elements' `CodeBlockCopyButton` (Apache-2.0, see above), as `registry/ai/ui/code-block.tsx` had it; that button now uses the hook.
- `stat-card`: the sparkline and the delta chip are adapted from Myne's dashboard (`viz.tsx`), Leo's own.
- `avatar-group`: built on shadcn/ui's `AvatarGroup` and `AvatarGroupCount` (MIT, see above), already in `avatar`.
- `tree`, `activity-feed`, `banner`, `description-list`, `lightbox`, `tour`: written for Bibz UI (no equivalent in Myne, Maestro or shadcn/ui); no third-party source copied.

## base family: form primitives (combobox, date-picker, file-upload, tags-input, color-picker, password-input, search-input, rating, editable)

- **shadcn/ui** — https://github.com/shadcn-ui/ui — MIT, Copyright (c) 2023 shadcn. The combobox (popover + command) and date picker (popover + calendar) patterns of its docs, rebuilt on the Bibz `popover`, `command` and `calendar`.
- **Myne** (same author): `PasswordInput` and the `passwordScore` heuristic in `password-input.tsx` (from `@myne/ui` auth primitives); the tags editor of Myne's Memento app as the model for `tags-input`.
- **OKLab** — https://bottosson.github.io/posts/oklab/ — Björn Ottosson, the sRGB ↔ OKLab matrices in `color-picker.tsx` (published as public domain / MIT).
- The rest (file-upload, rating, editable, search-input, color-picker's area and sliders) is written for Bibz UI. Dice UI's API names (MIT) were looked at; no code copied.

## agents family

- Copied from Maestro and Myne, Leo's own code (no licence notice needed).
- **Simple Icons** — https://github.com/simple-icons/simple-icons — CC0 1.0. The Claude, OpenAI (Codex) and OpenCode paths in `registry/agents/ui/agent-icon.tsx`. The marks remain their owners' trademarks; they only identify the provider.

## ai family: agent runtime additions (approval-card, context-gauge, diff-viewer, log-view, file-tree; prompt-input mentions, model-selector effort)

- Copied from Maestro, Leo's own: the decision card and its gesture guard, the decision stack and the permission, plan and question cards (`approval-card`); the prompt editor, mention chips, trigger, match score and composer menus (`prompt-input-editor`, `prompt-input-menu`, `prompt-mentions`); the model menu's effort section (`model-selector`); the diff view, file row and diff model (`diff-viewer`); the terminal search and status bar (`log-view`); the file icons and file menu (`file-tree`).
- `context-gauge`: the stacked segments and legend come from Myne's usage context bar, Leo's own.
- Written for Bibz UI, no third-party source copied: the unified-diff parser and text diff, the ANSI parser, `buildFileTree`.


## base family: v6 extras

- From Leo's own Myne and Maestro (same author, no third-party code): `confirm-dialog`, `recurrence-picker`, `mini-calendar`, `icon-picker`, `qr-code`, `pace-bar`, `duel` (Myne); `shortcut-recorder`, `KeyChord` in `kbd`, `swipe-actions`, `error-boundary` (Maestro). `media-player` is new.
- Dependency, not copied: **uqr** 0.1.3 — https://github.com/unjs/uqr — MIT, Copyright (c) Pooya Parsa and unjs contributors. Computes the QR module matrix for `qr-code`.

## React Flow (flow family)

- **@xyflow/react** — https://github.com/xyflow/xyflow (https://reactflow.dev) — MIT License, Copyright (c) 2019–2025 webkid GmbH.
- Dependency (not copied directly; its structural `base.css` is imported via `@import "@xyflow/react/dist/base.css" layer(components);` in `registry/flow/ui/flow/flow.css`). Component structure (`FlowNode`, `FlowHandle`, `FlowLabeledHandle`, `FlowEdge`, `FlowZoomSlider`, `FlowPlaceholderNode`, `FlowAnnotationNode`, `FlowGroupNode`, `FlowDataNode`) inspired by React Flow UI (MIT) and rebuilt on the Bibz theme roles and Motion presets.

## TipTap (editor family)

- Dependencies, not copied: **TipTap** 3.35.1 (`@tiptap/core`, `react`, `pm`, `starter-kit`, `extensions`, `markdown`, `suggestion`, `extension-*`) and **@tiptap/y-tiptap** 3.3.1 — https://github.com/ueberdosis/tiptap — MIT, Copyright (c) Tiptap GmbH. Only the open-source MIT packages; no Pro or Cloud package, no account or key.
- **lowlight** 3.3.0 — https://github.com/wooorm/lowlight — MIT, Copyright (c) Titus Wormer. **highlight.js** 11.11.1 — https://github.com/highlightjs/highlight.js — BSD-3-Clause, Copyright (c) 2006 Ivan Sagalaev and contributors (grammars for `editor-code-block`).
- **yjs** 13.6.33 and **y-protocols** 1.0.7 — https://github.com/yjs — MIT, Copyright (c) Kevin Jahns. Required peers of TipTap's drag handle (`editor-drag-handle`); no collaboration server is used.

## Excalidraw (whiteboard family)

- **@excalidraw/excalidraw** 0.18.1 — https://github.com/excalidraw/excalidraw — MIT License, Copyright (c) 2020 Excalidraw. A dependency: its stylesheet is imported via `@import "@excalidraw/excalidraw/index.css" layer(components);` in `registry/whiteboard/ui/whiteboard/whiteboard.css`, whose rules only rewrite Excalidraw's CSS variables. Copied: the three-line colour-from-id formula of its `getClientColor` (`collaboratorColor` in `registry/whiteboard/ui/whiteboard-collaborators.tsx`), so an avatar's ring matches the cursor Excalidraw draws.

## Sigma.js and graphology (graph family)

- Dependencies, not copied: **sigma** 4.0.6 — https://github.com/jacomyal/sigma.js — MIT, Copyright (C) 2012-2026 Alexis Jacomy, Guillaume Plique, Benoît Simard. The React wrapper is Bibz's own (thin context and hooks); `@react-sigma/core` is not used.
- **graphology** 0.26.0, **graphology-types** 0.24.8, **graphology-layout** 0.6.1, **graphology-layout-forceatlas2** 0.10.1, **graphology-communities-louvain** 2.0.2 — https://github.com/graphology/graphology — MIT, Copyright (c) 2016-2021 Guillaume Plique (Yomguithereal).

## three.js and React Three Fiber (three family)

- Dependencies, not copied: **three** 0.186.1 — https://github.com/mrdoob/three.js — MIT, Copyright © 2010-2026 three.js authors. `RoomEnvironment` and `RoundedBoxGeometry` are imported from its `examples/jsm`. The section caps follow the technique of its `webgl_clipping_stencil` example (written anew, not copied).
- **@react-three/fiber** 9.8.2 and **@react-three/drei** 10.7.9 — https://github.com/pmndrs — MIT, Copyright (c) 2019-2026 Poimandres. Only drei's `CameraControls` is used (on **camera-controls**, MIT, Copyright © 2017 yomotsu).
- **@types/three** 0.186.0 — https://github.com/DefinitelyTyped/DefinitelyTyped — MIT.
