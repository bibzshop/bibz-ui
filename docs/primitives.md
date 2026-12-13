# Primitive libraries

Bibz UI runs on three headless libraries. **Radix** (`radix-ui`) is the default and stays the one every existing install uses; **Base UI** (`@base-ui/react`) and **UI SDK** (`@ui-sdk/react` + `@ui-sdk/core`, beta) are the two others. A project picks one, once, and gets the same components, with the same names, parts, props, `data-slot`s, classes and tokens, so every style looks identical whichever library sits underneath. Decided on 2026-12-13.

## The rule: twins

A source file that touches a primitive library has **twins** next to it, one per other library:

```
registry/base/ui/dialog.tsx           Radix (the default, and what tsc checks callers against)
registry/base/ui/dialog.base-ui.tsx   Base UI
registry/base/ui/dialog.ui-sdk.tsx    UI SDK
```

- A twin exports **exactly the same names** as its Radix file, with compatible props. `pnpm registry:check` compares the export lists.
- A twin keeps the Radix file's parts, `data-slot`s and classes; only the state selectors and CSS variables change (table below).
- A twin imports other library files by their **plain path** (`@/registry/base/ui/button`), never a twin path. Whoever resolves the library (the registry build, the site, the tests, the package) swaps every import for its twin when one exists.
- A file with no twin is shared by all three libraries. That is most of the library: patterns, blocks, data, AI, motion… compose the primitives and never import a primitive library themselves.
- An item is the same item in every library: one entry in `registry/<family>/registry.json`, one demo. Its `dependencies` list the Radix flavour's packages; the other flavours' are derived (below).

### `asChild` everywhere

`asChild` stays the public composition API in all three libraries, so demos, patterns and blocks never change.

- The 49 files that only used Radix's `Slot` import it from `@/registry/core/lib/slot` (item `slot`), which exports `Slot` and `Slottable`. Its Radix file re-exports Radix's; its twins implement the same contract on Base UI's `useRender` + `mergeProps` and on UI SDK's `mergeProps`. One twin pair instead of 49×2 files.
- A twin wrapping a Base UI or UI SDK part turns `asChild` into that library's `render` prop: `render={children}` when `asChild` is set. Both libraries merge props, handlers, class names and refs into the element, as Radix's `Slot` does.

### What changes inside a twin

| Radix                                         | Base UI                                       | UI SDK                                           |
| --------------------------------------------- | --------------------------------------------- | ------------------------------------------------ |
| `asChild` on the part                         | `render={child}`                              | `render={child}`                                 |
| `data-[state=open]:` / `data-[state=closed]:` | `data-open:` / `data-closed:`                 | `data-open:` / `data-closed:`                    |
| exit animation on `data-[state=closed]`       | `data-closed:animate-out` (awaited)           | `data-ending-style:animate-out` (awaited)        |
| `data-[state=checked]` / `active` / `on`      | `data-checked` / `data-active` / `data-pressed` | `data-checked` / `data-selected` / `data-pressed` |
| `data-[disabled]`, `data-[highlighted]`       | `data-disabled`, `data-highlighted`           | `data-disabled`, `data-highlighted`              |
| `--radix-*-content-transform-origin`          | `--transform-origin`                          | `--transform-origin`                             |
| `--radix-*-trigger-width`                     | `--anchor-width`                              | `--anchor-width`                                 |
| `--radix-*-content-available-height`          | `--available-height`                          | `--available-height`                             |
| Portal → Content                              | Portal → Positioner → Popup                   | Content (top layer, no portal needed)            |

UI SDK sets each part's `data-slot` itself (`<component>-<part>`, e.g. `menu-content`). Where that differs from ours (`dropdown-menu-content`, `sheet-content`…), the twin renders the part through a render function that puts our `data-slot` back, so styles and tests find the same names.

## The default is one flag

Two things not to confuse. The **source** library is Radix: its files are the plain ones, the others are twins. The **default** library is the one served at `/r/{name}.json` and imported as `@bibzshop/ui/<family>`: `"default": true` in `scripts/primitives/primitives.json`, Radix today. Everything reads that flag (registry build, package build, site, MCP, `llms.txt`): changing it is the whole switch. The plan is to move it to UI SDK once UI SDK reaches 1.0.

Every library is also served under its own name, the default included (`/r/radix/{name}.json`), so a project can pin one and keep it whatever the default becomes. Existing installs keep working: what they copied does not change, and they pin `/r/radix/` before re-adding items after a default switch.

## Where a project chooses: the registry URL

Like shadcn's styles (`/r/styles/<style>/…`), each library is a full registry with the same item names:

| Library | `components.json`                                           |
| ------- | ----------------------------------------------------------- |
| Radix   | `"@bibz": "https://ui.bibz-lab.fr/r/{name}.json"` (unchanged; pinned: `/r/radix/{name}.json`) |
| Base UI | `"@bibz": "https://ui.bibz-lab.fr/r/base-ui/{name}.json"`     |
| UI SDK  | `"@bibz": "https://ui.bibz-lab.fr/r/ui-sdk/{name}.json"`      |

On UI SDK, the app's main stylesheet starts with `@import "@ui-sdk/core/layer.css";` (above `tailwindcss`): it declares UI SDK's cascade layer first and hides closed popups before hydration. The site imports it too; it is inert for the other libraries.

Everything else is unchanged: `@bibz/<name>` follows `@bibzshop/ui`, `@bibz/<name>-src` copies the code, `registryDependencies` resolve inside the same library because they go through the same `@bibz` URL.

`pnpm registry:build` runs `shadcn build` once (the source, Radix), then `scripts/registry-primitives.mjs` writes `r/radix/`, `r/base-ui/` and `r/ui-sdk/` from it (and copies the default's into `r/` when it is not Radix): each file whose twin exists gets the twin's content; each item's `dependencies` drop the primitive packages no file imports any more and gain the ones the twins import, at the root `package.json` versions. Then `registry-split.mjs` splits each of the three folders.

## The package

`@bibzshop/ui/<family>` is the default library (Radix). `@bibzshop/ui/base-ui/<family>` and `@bibzshop/ui/ui-sdk/<family>` are the same families built from the twins (`core` is shared: `@bibzshop/ui/core`, so one `ThemeProvider` serves all three). A follow-the-package item of the Base UI registry re-exports `@bibzshop/ui/base-ui/…`.

## The site, the tests, the MCP server, the skill

- **Site**: a Primitives switch (Radix / Base UI / UI SDK) next to the theme controls, remembered like them. Demos render on the chosen library, the code tab shows the twin, install commands and the `components.json` snippet show its URL. Resolution is a Vite plugin (`scripts/primitives/vite-plugin.mjs`): a module imported with `?primitives=<id>` resolves every registry import to its twin and passes the query on.
- **Tests**: the demo test renders every demo and variant once per library, through the same plugin.
- **MCP server and `llms.txt`**: `packages/mcp/src/catalog.mjs` knows the libraries; tools take an optional `primitives` argument (install command, registry URL, the twin's source).
- **Skill**: `skills/bibz-ui/SKILL.md` says how to pick (the URL) and that the code is the same.

## Components the other libraries brought

Added to `base`, in all three libraries: `toolbar` (Radix Toolbar, Base UI Toolbar, UI SDK Toolbar), `meter` (Base UI Meter, UI SDK Meter; a native `role="meter"` on Radix, which has none), `number-field` (Base UI NumberField, UI SDK NumberInput; own on Radix), `autocomplete` (Base UI Autocomplete, UI SDK Autocomplete; `popover` + `command` on Radix). `combobox` already existed on `popover` + `command` and works on all three through them.

## Known limits

- `cmdk` (behind `command`, `combobox`, `multi-select`) and `vaul` (the Radix `drawer`) depend on Radix packages themselves. The Base UI and UI SDK `drawer` twins use their library's drawer; `cmdk` stays, so `command` brings a few `@radix-ui/*` packages transitively on every library.
- UI SDK is in beta (pinned exactly, `0.1.0-beta.25`); its twins follow its docs at that version and may need changes when it moves.
