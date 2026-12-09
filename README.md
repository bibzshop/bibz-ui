# Bibz UI

Leo's component library: one set of components for every project.

- **A shadcn registry**, `@bibz`: `npx shadcn add @bibz/<component>` copies the code into your project.
- **A package**, `@bibzshop/ui`: the same sources by import, one entry per family (`/core`, `/base`, `/ai`, `/data`, `/fx`, `/gantt`).
- **A showcase site** (`apps/site`): every component with a live preview, variants, install command, code and props, plus a theme builder.
- **A theme on four axes**: colours (10 palettes, light and dark), design style (flat, glass, neumorph, clay, bitmap…), icon set (Lucide, Tabler, Phosphor, Hugeicons, Remix) and fonts.

```sh
pnpm install
pnpm dev            # builds the registry, then the site on http://localhost:5175
pnpm build          # registry → apps/site/public/r, site → apps/site/dist, package → packages/ui/dist
pnpm test           # every demo renders; icon sets are consistent
```

Using it from another project: see `apps/site/src/pages/docs.tsx` (the site's Docs page). Adding a component: `AGENTS.md`. Why these libraries: `docs/foundations.md`. Licences of copied code: `THIRD_PARTY_NOTICES.md`. Remix icons are under the Remix Icon License 1.0, not an open-source licence.
