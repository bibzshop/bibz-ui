# UI: Bibz UI

This project builds its interface with Bibz UI (the `@bibz` shadcn registry). Before creating or changing any UI, read the skill `.claude/skills/bibz-ui/SKILL.md` (install it with `npx shadcn@latest add @bibz/skill -y -o` if it is missing).

- **Use what exists.** Find the component in `.claude/skills/bibz-ui/components.md`, install it with `npx shadcn@latest add @bibz/<name> -y -o`, read the header of the types it re-exports (`node_modules/@bibzshop/ui/dist/…/<name>.d.ts`), compose its parts. Do not write a component the library has.
- **Icons only from `@/lib/icons`**, under Lucide names. Never `lucide-react` or another icon package.
- **Tokens and roles only**, never a raw colour: `bg-background`, `text-muted-foreground`, `border-line`, `bg-surface-raised`, `rounded-(--card-radius)`. No `bg-white`, `text-gray-500`, `#hex`.
- **The style owns the look.** Change the theme (`withStyle`, a palette, a preset) instead of restyling components; `className` is for layout.
