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

## ReUI (gantt family)

- https://github.com/keenthemes/reui (registry https://reui.io/r/radix-nova/gantt.json) — MIT License, Copyright (c) 2025 Keenthemes Inc.
- Copied: the Gantt (`gantt`, `gantt-view`, `gantt-nav`, `gantt-bar`, `gantt-dnd`, `gantt-lib`, `gantt-recurrence`, `gantt-i18n`, `gantt-types`) in `registry/gantt/ui/gantt/`, fetched on 2026-12-08. Changed: imports (Bibz base primitives, icon module, `cn`), bar colour presets on the Bibz `--cat-*` slots, non-null assertions for `noUncheckedIndexedAccess`.

MIT License

Copyright (c) 2025 Keenthemes Inc

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
