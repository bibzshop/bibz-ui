# Bibz UI — rules for every agent

Read `docs/foundations.md` first (the library choices, one page). Then this.

## Layout

```
registry.json              root registry: includes one registry.json per family
registry/
  core/                    theme engine, icon module, motion preset, cn, stylesheet
    lib/icons/             THE icon module (generated icons.tsx + sets/)
    styles/                bibz.css, roles*.css, skins/, palettes/
  base/ ai/ data/ fx/ gantt/
    registry.json          this family's items (hand-written)
    ui/<name>.tsx          the component sources (one file per component when possible)
    demos/<name>.tsx       one demo per item, same name as the item
  themes/                  fonts and presets (generated registry.json, presets/*.json)
apps/site/                 the showcase (Vite + React Router), reads the registry directly
packages/ui/               @bibzshop/ui, built from the registry sources
scripts/                   generators and checks
tests/                     demo render test, icon test
```

## Add a component

1. **Copy, don't retype.** Take it from Myne (`repos/myne/packages/ui/src/components/…`) or Maestro (`repos/maestro/packages/ui/src/…`) with `cp`, then change only what must change. When it exists on both sides, keep the more complete one.
2. Put it in `registry/<family>/ui/<name>.tsx`. Several files: `registry/<family>/ui/<name>/<part>.tsx`.
3. **Imports:**
   - other library files: `@/registry/<family>/…` (e.g. `@/registry/base/ui/button`, `@/registry/core/lib/utils`). The shadcn CLI rewrites these on install.
   - icons: **only** `@/registry/core/lib/icons` (Lucide names: `ChevronDown` or `ChevronDownIcon`). Never `lucide-react` or another icon package. Missing icon → add it to `scripts/icons/map.json` with its Tabler, Phosphor, Hugeicons and Remix names, run `pnpm icons`.
   - motion: `motion/react` (Motion is the only animation library), with timings from `@/registry/core/lib/motion` (`useMotionPreset`). CSS first for micro-interactions (`animate-enter`, `press`, `lift`, `duration-base`).
   - never `@myne/*`, `@maestro/*`, Better Auth, an API client, a session, a router: anything app-specific comes in through props.
4. Start the file with a short header: what it is for, its main props.
5. Add the item to `registry/<family>/registry.json`:

   ```json
   {
     "name": "kanban",
     "type": "registry:ui",
     "title": "Kanban",
     "description": "One line.",
     "dependencies": ["@dnd-kit/core"],
     "registryDependencies": ["@bibz/utils", "@bibz/icons", "@bibz/button"],
     "files": [{ "path": "ui/kanban.tsx", "type": "registry:ui", "target": "@ui/kanban.tsx" }],
     "categories": ["data"]
   }
   ```

   Every file needs a `target` (`@ui/…`, `@components/…`, `@lib/…`, `@hooks/…`). New npm packages also go in the root `package.json` `dependencies` and `packages/ui/package.json`, at an exact version.
6. Write `registry/<family>/demos/<name>.tsx`: a default export (the main preview), optionally `export const variants = { Label: () => … }`, `export const props = [{ name, type, default, description }]`, and `export const layout = "center" | "padded" | "fullscreen"`. Demos use fixture data inline, never a network call.
7. Check: `pnpm registry:check && pnpm typecheck && pnpm test && pnpm lint`. Then look at it: `pnpm dev`, open `http://localhost:5175/components/<name>`.

## Rules

- React 19, Tailwind 4, TypeScript strict, Radix (`radix-ui`). shadcn token names (`bg-background`, `text-muted-foreground`, `border-border`…) and Bibz roles (`bg-surface-raised`, `border-line`, `shadow-(--card-shadow)`, `rounded-(--card-radius)`) — never raw colours, so every style and palette follows.
- Code and docs in English. Keep files lean: no dead code, no comment that repeats the code.
- Licences: copy only MIT/Apache/ISC sources and add them to `THIRD_PARTY_NOTICES.md`. React Bits, Animate UI, Aceternity, Skiper UI, lucide-animated: inspiration only, never copied.
- Generated files (`icons.tsx`, `icons/sets/*`, `theme-options.ts`, `core/registry.json`, `themes/registry.json`): edit the source and run `pnpm gen`.
