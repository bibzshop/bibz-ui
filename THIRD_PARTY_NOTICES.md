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
