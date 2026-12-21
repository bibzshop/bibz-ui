# @bibzshop/ui

The components, theme engine and styles of [Bibz UI](https://ui.bibz-lab.fr) (React 19, Tailwind 4, Radix, Base UI or UI SDK, TypeScript), by import.

## Through the shadcn registry (recommended)

```json
// components.json
{ "registries": { "@bibz": "https://ui.bibz-lab.fr/r/{name}.json" } }
```

```sh
npx shadcn@latest add @bibz/theme @bibz/style-notion @bibz/button -y -o
```

- `@bibz/<name>` writes a one-line re-export of this package where the component sits (`@/components/ui/button`). It follows the library: `pnpm update @bibzshop/ui` brings each new version.
- `@bibz/<name>-src` copies the source instead: yours to change, it no longer follows.

On Base UI or UI SDK instead of Radix: `"@bibz": "https://ui.bibz-lab.fr/r/base-ui/{name}.json"` (or `/r/ui-sdk/`). Same items, same API.

pnpm waits a day before taking a new version (`minimumReleaseAge`); add `@bibzshop/ui` to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` to take it at once.

## Directly

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@bibzshop/ui/styles.css";
```

```tsx
import { ThemeProvider } from "@bibzshop/ui/core";
import { Button } from "@bibzshop/ui/base";
// also /patterns /data /gantt /ai /agents /motion /fx /blocks /flow /editor /whiteboard /graph /three
// /three needs its optional peers: pnpm add three @react-three/fiber @react-three/drei @types/three
// on Base UI or UI SDK: @bibzshop/ui/base-ui/base, @bibzshop/ui/ui-sdk/base (and every family); /core is shared
```

MIT. Code from other projects keeps its licence: see `THIRD_PARTY_NOTICES.md` in the repository.
