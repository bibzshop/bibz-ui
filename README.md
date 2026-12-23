# Bibz UI

Leo's component library: one set of components for every project. React 19, Tailwind 4, TypeScript strict, on Radix, Base UI or UI SDK. Site: https://ui.bibz-lab.fr

- **A shadcn registry**, `@bibz`: about 330 components and blocks, 20 styles, 54 fonts, 22 presets. `npx shadcn add @bibz/<name>` writes a one-line re-export of `@bibzshop/ui` that follows the library; `@bibz/<name>-src` copies the code instead.
- **A package**, `@bibzshop/ui`, on npm (MIT): the same components by import, one path each (`@bibzshop/ui/button`) or by family (`@bibzshop/ui/base`). Heavy libraries (charts, editor, flow, graph, 3D) are optional peers: `packages/ui/README.md` lists what to add.
- **A theme in layers**: style, nerves (how it moves in the hand), render (dots, pixels, lines…), tweaks, material, animation, atmosphere, then palette, icon set and fonts. One JSON changes every component (`docs/engine.md`).
- **A showcase site** (`apps/site`): live previews, code, props, a theme builder, the icons and fonts.
- **For agents**: a skill, an MCP server, `llms.txt`.

To use it in a project: `packages/ui/README.md`. From 1.x: `docs/upgrade-v3.md`.

## Working on it

```sh
pnpm install
pnpm dev              # the site on http://localhost:5175
pnpm gen              # regenerate what is generated (CI fails when it is stale)
pnpm registry:check   # items complete, imports declared, styles to contract
pnpm typecheck && pnpm lint && pnpm test
pnpm build            # registry, site, package
pnpm size             # weight of a dozen usual imports against their budget (after a package build)
pnpm consume:check    # the packed package and the registry in new Vite and Next projects (a minute; network and Chrome)
```

Rules and layout: `AGENTS.md`. Why these libraries: `docs/foundations.md`. Three primitive libraries: `docs/primitives.md`. Writing a style: `docs/style-contract.md`.

## Giving it to an agent

- **Skill**: `npx shadcn@latest add @bibz/skill @bibz/agents-rules -y -o` in the project. Sources in `skills/`.
- **MCP**: read-only, reads this checkout, no build: `{ "mcpServers": { "bibz": { "command": "node", "args": ["<this repo>/packages/mcp/src/server.mjs"] } } }`.
- **Text**: https://ui.bibz-lab.fr/llms.txt and `/llms-full.txt` (`pnpm llms`).

## Releasing

Bump `packages/ui/package.json` and add the release to `apps/site/src/changelog.ts`, then push to `release`: `.github/workflows/release.yml` publishes the package to npm (OIDC, with provenance), tags it, and deploys the site and the registry to Cloudflare (secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).

To try a registry before that: `pnpm registry:build`, serve `apps/site/public/r` with any static server, and point `@bibz` at `http://127.0.0.1:<port>/{name}.json`.

MIT (`LICENSE`). Copied code: `THIRD_PARTY_NOTICES.md`. Remix icons are under the Remix Icon License 1.0, not an open-source licence.
