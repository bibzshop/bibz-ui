# @bibzshop/ui

The components, theme engine and styles of [Bibz UI](https://ui.bibz-lab.fr): React 19, Tailwind 4, on Radix, Base UI or UI SDK.

## Through the shadcn registry (recommended)

```json
// components.json
{ "registries": { "@bibz": "https://ui.bibz-lab.fr/r/{name}.json" } }
```

```sh
npx shadcn@latest add @bibz/theme @bibz/style-notion @bibz/data-table -y -o
```

- `@bibz/<name>` writes a one-line re-export of this package where the component sits (`@/components/ui/data-table`), with the packages it needs. `pnpm update @bibzshop/ui` brings each new version.
- `@bibz/<name>-src` copies the source instead: yours to change, it no longer follows. Adding a component that depends on it with `-o` writes the re-export back over your copy: leave `-o` out then, and answer no for that file.

On Base UI or UI SDK: `https://ui.bibz-lab.fr/r/base-ui/{name}.json` or `…/r/ui-sdk/{name}.json`. Same items, same API.

## By import

```sh
pnpm add @bibzshop/ui
```

```css
@import "tailwindcss";
@import "@bibzshop/ui/styles.css";
```

```tsx
import { ThemeProvider } from "@bibzshop/ui/theme";
import { Button } from "@bibzshop/ui/button"; // one path per component
import { Dialog, Tabs } from "@bibzshop/ui/base"; // or the whole family
```

On Base UI or UI SDK the same paths sit under `@bibzshop/ui/base-ui/` and `@bibzshop/ui/ui-sdk/`; `/core` is shared.

### Packages to add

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

A missing one names itself: `Can't resolve 'recharts'` in Next, `__vite-optional-peer-dep:recharts` or `Could not resolve "recharts" imported by "@bibzshop/ui"` in Vite.

### Lighter CSS

`styles.css` holds every style and every component's classes. To ship only yours, about half of it:

```css
@import "tailwindcss";
@import "@bibzshop/ui/theme.css";
@import "@bibzshop/ui/skins/notion.css";
@import "@bibzshop/ui/base.css"; /* one per family used */
```

## Next.js

```tsx
// app/layout.tsx
import { DEFAULT_THEME, ThemeProvider, themeScript, withStyle } from "@bibzshop/ui/theme";

const defaultTheme = withStyle(DEFAULT_THEME, "notion");

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript({ defaultTheme }) }} />
      </head>
      <body>
        <ThemeProvider defaultTheme={defaultTheme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

- The script paints the saved theme before the first paint: no flash, no hydration mismatch. `suppressHydrationWarning` goes on `<html>` only. With a CSP, give the script a nonce.
- Components carry `"use client"` themselves: use them from a server component as they are.
- In a server component, import by component (`@bibzshop/ui/button`): a family import ships the whole family. With webpack, `experimental.optimizePackageImports: ["@bibzshop/ui/base", "@bibzshop/ui/icons"]` does the same.
- Import icons in client components: from a server component, Turbopack ships the whole icon module.

## Notes

- ESM only, no build step to add, no `window` at import time.
- pnpm waits a day before taking a new version (`minimumReleaseAge`).
- From 1.x: [upgrade guide](https://github.com/bibzshop/bibz-ui/blob/main/docs/upgrade-v3.md).

MIT. Code from other projects keeps its licence: see `THIRD_PARTY_NOTICES.md` in the repository.
