# Bibz UI

Leo's component library: one set of components for every project.

- **A shadcn registry**, `@bibz`, in two ways per component. `npx shadcn add @bibz/<component>` writes a one-line re-export of `@bibzshop/ui` where the component sits: it follows the library, and `pnpm update @bibzshop/ui` brings each new version. `npx shadcn add @bibz/<component>-src` copies the code: yours to change, it no longer follows. The split is made at build time by `scripts/registry-split.mjs`. About 225 items (some 130 components; shared libs and hooks are internal items) in ten families: `core` (theme engine, icons, 11 design styles), `themes` (54 fonts, 8 presets), `base` (primitives by usage), `patterns`, `data`, `gantt`, `ai`, `motion`, `fx`, `blocks` (templates) — plus `skills` for agents.
- **A package**, `@bibzshop/ui`, public on npm under the MIT licence: the same sources by import, one entry per family (and every file by its path, which the re-exports use) (`/core`, `/base`, `/patterns`, `/data`, `/gantt`, `/ai`, `/motion`, `/fx`, `/blocks`).
- **A showcase site** (`apps/site`): every component with a live preview, variants, install command, code and props; a theme builder, a style lab, an icon explorer, the fonts.
- **A theme on four axes**: design style (flat, modern, notion, tonal, glass, neumorph, clay, brutalist, myne, bitmap, nothing), colours (a neutral default, 9 palettes and a custom one, light and dark), icon set (Lucide, Tabler, Phosphor, Hugeicons, Remix) and fonts.
- **For agents**: a skill (`skills/bibz-ui/`, installed in a project with `npx shadcn add @bibz/skill`), an MCP server (`packages/mcp`), `llms.txt` and `llms-full.txt`.

```sh
pnpm install
pnpm dev            # builds the registry, then the site on http://localhost:5175
pnpm build          # registry → apps/site/public/r, site → apps/site/dist, package → packages/ui/dist
pnpm test           # every demo and recipe renders; icon sets, skill and llms files match the registry; the MCP server answers
pnpm gen            # regenerate what is generated (theme options, icons, registries, the skill's index and recipes)
pnpm registry:check # every item is complete and imports only what it declares; every style follows the contract
pnpm style:check    # one style or all against docs/style-contract.md
pnpm style:audit    # a style in the browser: contrast and screenshots (needs pnpm dev)
```

## Using it from another project

**Releasing.** A push to the `release` branch runs `.github/workflows/release.yml`: the site and the registry (`/r/{name}.json`) are deployed as a static Cloudflare Worker (`apps/site/wrangler.jsonc`, on the custom domain `ui.bibz-lab.fr`), and, before them, `@bibzshop/ui` is published to npm (public, with provenance) and tagged `v<version>` when the version of `packages/ui/package.json` is not published yet. A release is a version bump of `packages/ui/package.json`: the registry's items depend on `@bibzshop/ui@^<that version>`. npm trusts the workflow by OIDC (a trusted publisher on the package's npm settings), so no npm token; Cloudflare needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The site is https://ui.bibz-lab.fr and the registry entry is `"@bibz": "https://ui.bibz-lab.fr/r/{name}.json"` (Radix), `…/r/base-ui/{name}.json` (Base UI) or `…/r/ui-sdk/{name}.json` (UI SDK): see `docs/primitives.md`.

Two ways also work from a checkout.

1. **A local build.** `pnpm registry:build`, then `python3 -m http.server 4873 --bind 127.0.0.1 --directory apps/site/public/r`, and in the project's `components.json`: `"registries": { "@bibz": "http://127.0.0.1:4873/{name}.json" }`. Then `npx shadcn@latest add @bibz/theme @bibz/style-notion @bibz/kanban -y -o`. Tested end to end (a fresh Vite project installs, builds and renders).
2. **The GitHub repository as a registry.** `npx shadcn@latest add bibzshop/bibz-ui/<item>` reads the root `registry.json` of the default branch and follows its `include` entries; a private repository needs `gh auth login` or `GH_TOKEN`. **Not tested**: the registry is not on `main` yet. Known limit: items name their dependencies `@bibz/<name>`, so only items without dependencies (`skill`, `agents-rules`) install this way without the `@bibz` entry above.

The full walkthrough is the site's Docs page (`apps/site/src/pages/docs.tsx`).

## Giving it to an agent

- **Skill**: in the project, `npx shadcn@latest add @bibz/skill @bibz/agents-rules -y -o` writes `.claude/skills/bibz-ui/` (SKILL.md, the index of every item, eight recipes) and `.claude/rules/bibz-ui.md`. Sources: `skills/`; `components.md` and `recipes.md` are generated (`pnpm gen`), the recipes from `tests/recipes/*.tsx`, which the tests compile and render.
- **MCP**: the shadcn server (`npx shadcn@latest mcp`) lists and searches `@bibz` once it is in `components.json`. `packages/mcp` is a small read-only server that answers by need and returns one component's props and usage; it reads this checkout, so it needs no build: `{ "mcpServers": { "bibz": { "command": "node", "args": ["<this repo>/packages/mcp/src/server.mjs"] } } }`.
- **Text**: `pnpm llms` writes `apps/site/public/llms.txt` (about 5k tokens) and `llms-full.txt` (about 50k tokens: every component with props and a usage snippet).

Adding a component: `AGENTS.md`. Why these libraries: `docs/foundations.md`. Writing a style: `docs/style-contract.md`. Licence: MIT (`LICENSE`). Licences of copied code: `THIRD_PARTY_NOTICES.md`. Remix icons are under the Remix Icon License 1.0, not an open-source licence.
