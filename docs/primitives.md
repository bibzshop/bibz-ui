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
- A twin keeps the Radix file's parts, `data-slot`s and class strings **verbatim**, `data-[state=…]` selectors included: it emits Radix's attributes and variables itself (below), because about fifty consumers and the styles target them too.
- A twin imports other library files by their **plain path** (`@/registry/base/ui/button`), never a twin path. Whoever resolves the library (the registry build, the site, the tests, the package) swaps every import for its twin when one exists.
- A file with no twin is shared by all three libraries. That is most of the library: patterns, blocks, data, AI, motion… compose the primitives and never import a primitive library themselves.
- An item is the same item in every library: one entry in `registry/<family>/registry.json`, one demo. Its `dependencies` list the Radix flavour's packages; the other flavours' are derived (below).

### `asChild` everywhere

`asChild` stays the public composition API in all three libraries, so demos, patterns and blocks never change.

- The files that only need Radix's `Slot` import it from `@/registry/core/lib/slot` (item `slot`), which exports `Slot` and `Slottable`. Its Radix file re-exports Radix's; its twins implement the same contract on Base UI's `useRender` + `mergeProps` and on UI SDK's `mergeProps`.
- A twin wrapping a Base UI or UI SDK part turns `asChild` into that library's `render` prop: `render={children}` when `asChild` is set. Both libraries merge props, handlers, class names and refs into the element, as Radix's `Slot` does.

### Radix's attributes on every library

Base UI and UI SDK describe state with their own attributes (`data-open`, `data-checked`, `data-pressed`…) and variables (`--anchor-width`, `--transform-origin`…). Patterns, blocks, AI components and the styles were written against Radix's, so the twins add Radix's on top:

- `renderPart(tag, { asChild, children }, (state) => attrs)` (`@/registry/core/lib/render-part`, item `render-part`) is the `render` function a twin gives a part: it renders the tag, or the `asChild` child through `Slot`, plus `data-state="open|closed|checked|unchecked|indeterminate|active|inactive|on|off|delayed-open|instant-open"` computed from the part's state.
- Popups alias Radix's variables on the element that has the library's: `--radix-popover-trigger-width: var(--anchor-width)`, `--radix-*-content-transform-origin: var(--transform-origin)`, `--radix-*-content-available-height`, `--radix-accordion-content-height: var(--accordion-panel-height)`, `--radix-collapsible-content-height`, `--radix-navigation-menu-viewport-*`.
- Radix's content handlers keep their meaning: `onEscapeKeyDown`, `onInteractOutside`, `onPointerDownOutside` (through the library's `onOpenChange(open, details)` and `details.cancel()`), `onOpenAutoFocus`, `onCloseAutoFocus` (Base UI's `initialFocus`/`finalFocus`; on UI SDK the twin runs Radix's focus contract itself), menu items' `onSelect(event)` with `preventDefault()` keeping the menu open.
- Exit animations: on UI SDK the twin holds the open state and passes it controlled, so `data-state="closed"` is written before UI SDK waits for the exit animation (it would otherwise unmount at once).
- Floating parts: Base UI's Portal → Positioner (`z-50`) → Popup; UI SDK's content sits in the top layer, rendered into `document.body` where Radix portals.

UI SDK sets each part's `data-slot` itself (`<component>-<part>`, e.g. `menu-content`). Where that differs from ours (`dropdown-menu-content`, `sheet-content`…), the twin renders the part through a render function that puts our `data-slot` back, so styles and tests find the same names.

## The default is one flag

Two things not to confuse. The **source** library is Radix: its files are the plain ones, the others are twins. The **default** library is the one served at `/r/{name}.json` and imported as `@bibzshop/ui/<family>`: `"default": true` in `scripts/primitives/primitives.json`, Radix today. Everything reads that flag (registry build, package build, site, MCP, `llms.txt`): changing it is the whole switch. The plan is to move it to UI SDK once UI SDK reaches 1.0.

Every library is also served under its own name, the default included (`/r/radix/{name}.json`), so a project can pin one and keep it whatever the default becomes. Existing installs keep working: what they copied does not change, and they pin `/r/radix/` before re-adding items after a default switch.

## Where a project chooses: the registry URL

Like shadcn's styles (`/r/styles/<style>/…`), each library is a full registry with the same item names:

| Library | `components.json`                                                                             |
| ------- | --------------------------------------------------------------------------------------------- |
| Radix   | `"@bibz": "https://ui.bibz-lab.fr/r/{name}.json"` (unchanged; pinned: `/r/radix/{name}.json`) |
| Base UI | `"@bibz": "https://ui.bibz-lab.fr/r/base-ui/{name}.json"`                                     |
| UI SDK  | `"@bibz": "https://ui.bibz-lab.fr/r/ui-sdk/{name}.json"`                                      |

On UI SDK, the app's main stylesheet starts with `@import "@ui-sdk/core/layer.css";` (above `tailwindcss`): it declares UI SDK's cascade layer first and hides closed popups before hydration. The site imports it too; it is inert for the other libraries.

Everything else is unchanged: `@bibz/<name>` follows `@bibzshop/ui`, `@bibz/<name>-src` copies the code, `registryDependencies` resolve inside the same library because they go through the same `@bibz` URL.

`pnpm registry:build` runs `shadcn build` once (the source, Radix), then `scripts/registry-primitives.mjs` writes `r/radix/`, `r/base-ui/` and `r/ui-sdk/` from it (and copies the default's into `r/` when it is not Radix): each file whose twin exists gets the twin's content; each item's `dependencies` drop the primitive packages no file imports any more and gain the ones the twins import, at the root `package.json` versions. Then `registry-split.mjs` splits each of the three folders.

## The package

`@bibzshop/ui/<component>` and `@bibzshop/ui/<family>` are the default library (Radix). The same paths under `@bibzshop/ui/base-ui/` and `@bibzshop/ui/ui-sdk/` are the other two; `core` is shared, so one `ThemeProvider` serves all three. `@base-ui/react` and `@ui-sdk/*` are optional peers: an app adds the one it uses.

About half of the files do not change from one library to the next: those that neither have a twin nor import, directly or not, a file that has one. `treeOn(id)` (`scripts/primitives/index.mjs`) computes the others. The package compiles a shared file once, in the default tree, and the other trees re-export it, so an app that meets both paths still holds one copy (one context, one store). A follow-the-package item of the Base UI registry points at `@bibzshop/ui/base-ui/…` for the files that differ and at the default path for the shared ones.

## The site, the tests, the MCP server, the skill

- **Site**: a Primitives switch (Radix / Base UI / UI SDK) next to the theme controls, remembered like them. Demos render on the chosen library, the code tab shows the twin, install commands and the `components.json` snippet show its URL. Resolution is a Vite plugin (`scripts/primitives/vite-plugin.mjs`): a module imported with `?primitives=<id>` resolves every registry import to its twin and passes the query on.
- **Tests**: the demo test renders every demo and variant once per library, through the same plugin.
- **MCP server and `llms.txt`**: `packages/mcp/src/catalog.mjs` knows the libraries; tools take an optional `primitives` argument (install command, registry URL, the twin's source).
- **Skill**: `skills/bibz-ui/SKILL.md` says how to pick (the URL) and that the code is the same.

## Components the other libraries brought

Added to `base`, in all three libraries: `toolbar` (Radix Toolbar, Base UI Toolbar, UI SDK Toolbar), `meter` (Base UI Meter, UI SDK Meter; a native `role="meter"` on Radix, which has none), `number-field` (Base UI NumberField, UI SDK NumberInput; own on Radix), `autocomplete` (Base UI Autocomplete, UI SDK Autocomplete; `popover` + `command` on Radix). `combobox` already existed on `popover` + `command` and works on all three through them.

## Checks

- `pnpm registry:check`: every twin belongs to a file of an item, exports the same names, and imports only what the item's dependencies on that library allow.
- `pnpm test`: every demo and variant renders on the three libraries without a React error.
- `pnpm --filter @bibzshop/ui build`: each library's tree is type-checked with its twins in place, so a caller passing a prop a twin types differently fails here (Radix declares callbacks with method syntax, which lets callers narrow their parameter; twins do the same).

## Known differences

What a twin cannot reproduce, also noted in each file's header. Everything else (parts, `data-slot`, classes, `data-state`, keyboard, focus, open and close animations) was compared with Radix in the browser.

- **Twin-only classes.** A few classes are added on top of the verbatim Radix strings, each commented: `data-[state=closed]:fill-mode-forwards` on overlays (the scrim stays mounted until the slower panel leaves), the Base UI drawer's slide and drag classes (vaul injects its own), `has-[:focus-visible]` rings on the slider thumb (focus sits on a hidden range input), `data-disabled:` styles on tabs and accordion triggers (both libraries keep disabled triggers focusable, without native `disabled`).
- **Focus.** Disabled menu items and select items can take keyboard focus on Base UI and UI SDK (they cannot be chosen). After an outside click, a menu leaves focus where the click landed instead of returning it to the trigger. The Base UI dialog does not select the first input's text. UI SDK's Escape returns focus to the trigger of a hover-opened navigation menu or hover card. The drawers move focus inside and trap it, where vaul leaves it on the trigger. Dialog, sheet, drawer and alert dialog return focus to the element that opened them on the three libraries, even without a Trigger (`base/lib/overlay`).
- **Contained overlays.** `container` on dialog, sheet, drawer and alert dialog opens them inside a `relative` element, without locking the page. The Radix alert dialog is drawn on Radix's Dialog for this (Radix's AlertDialog is always modal); its role, the focus on Cancel and the refusal of an outside press are kept.
- **Unmounting.** Closed collapsible content and inactive tab panels are removed instead of kept hidden; hidden scroll-area scrollbars stay mounted, transparent.
- **Props accepted and ignored.** Slider `inverted` and `dir`; radio group `orientation`/`loop` on Base UI; toggle group `rovingFocus` and `dir`; menubar `value`/`onValueChange`; `hideWhenDetached`, `sticky` and per-side `collisionPadding` on UI SDK; tooltip `skipDelayDuration` and `disableHoverableContent` on UI SDK (it has no provider); drawer `snapPoints`, `handleOnly`, `shouldScaleBackground` (unused in the registry).
- **Small behaviour gaps.** Tabs with no `defaultValue` select the first tab (Radix selects none). The UI SDK switch toggles on Space only, not Enter. The slider maps a track click over the thumb's travel (25 % of the width gives 23). Base UI's number field does not snap a typed value to the step on blur. On UI SDK, the item-aligned select and the prompt editor's menu can sit a few pixels off on their first open, and two slider thumbs cannot cross.
- **Transitive Radix.** `cmdk` (behind `command`, `combobox`, `multi-select`, `autocomplete` on Radix) depends on Radix packages itself, so those items bring a few `@radix-ui/*` packages on every library. The Base UI and UI SDK `drawer` twins use their library's drawer, not vaul.
- **UI SDK is in beta** (pinned exactly in `package.json`); its twins follow its docs at that version and may need changes when it moves.
