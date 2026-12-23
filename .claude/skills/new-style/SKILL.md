---

name: new-style
description: Create a new Bibz UI design style (a design language such as "Notion", "brutalist", "terminal") from a short description, check it and look at it. Use when asked for a new style, skin, look or design language for the library.
---

# New design style

You are adding a design style to Bibz UI from a short brief (for example "a Notion-like style" or "something like a 90s operating system"). A style is ONE file of role values, plus a header; components are never edited. Read `docs/style-contract.md` first: it is the contract, and this skill is only the procedure.

## Steps

1. **Understand the brief.** Name the style (a short lowercase id, a display name). If the brief names a product or a movement, write down what actually defines its look: what separates things (tone, lines, depth), corners, density, type, how it moves, what it never does. Five to eight concrete traits. If the brief is too vague to do that, ask one question; otherwise decide.
2. **Read two existing styles**: `registry/core/styles/roles.css` (the neutral base and every role, with comments; motion and effect defaults are in `roles.motion.css` and `roles.effects.css`) and the closest style in `registry/core/styles/skins/` (`glass.css` is the most complete example of depth; `tonal.css` of tone; `bitmap.css` of a hard, loud look; `myne.css` of a full restatement).
3. **Write `registry/core/styles/skins/<id>.css`**: the header (`@id @name @description @swatch @kind`, and the defaults `@palette @icons @font-body @font-display @font-code @texture` when the style has an opinion — font ids must exist in `registry/core/lib/fonts.ts`), the idea as a comment, then the light rule, the dark rule (only what differs), motion roles if the style has a tempo of its own, effect slots if it uses textures. Add a recipe (`@layer bibz-recipes`, by `data-slot`) only for a structural change no role can express.
4. **Register and check**: `pnpm gen`, then `pnpm style:check <id>`. Fix every message.
5. **Look at it**: the site must be running (`pnpm dev`, port 5175; or another port passed with `--url`). Run `pnpm style:audit <id>`: it measures text contrast in light and dark and writes one image per shelf of the style lab in `.style-audit/<id>/` (`light-actions.png`, `dark-forms.png`…). **Open them all and read them** (actions, forms, menus and overlays, navigation, display, feedback, layout). Look for: text that does not read, a field that does not look like a field, an overlay that does not detach from the page, a state that is invisible (hover, selected, focus, disabled), a corner or a shadow that breaks the idea, a component that still looks like the base.
6. **Iterate** steps 3 to 5 until the whole lab is right in both modes. Then try two other palettes (`pnpm style:audit <id> --palette ocean`, `--palette rose`): the style must hold with any accent.
7. **Finish**: `pnpm registry:check && pnpm typecheck && pnpm test && pnpm lint`. Optionally add a preset (`registry/themes/presets/<name>.json`, same shape as the others) and run `pnpm gen` again. Report: the idea in two sentences, the traits you implemented, what you could not express with roles, the contrast results, and the screenshot paths.

## Rules

- Never edit a component, `roles.css`, or another style to make yours work. If a role is missing for what you need, say so in the report: that is a decision for the library, not for one style.
- Never set `--primary` or any palette token: the palette owns the accent.
- Do not copy another product's assets (logos, illustrations, proprietary fonts). A style evokes a design language with values; it does not clone a brand.
- Keep it one file. No JavaScript, no new dependency.
