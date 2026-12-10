/**
 * Switching the Bibz style from the site: the hook, the menu that lives in the
 * top bar (always reachable), and the two pickers the home page shows. Picking
 * a style takes its own proposals for palette, icons, fonts and texture.
 */
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { ChevronDown, Moon, Sparkles, Sun } from "@/registry/core/lib/icons";
import { EFFECT_STYLES, resolveThemeEffect, type ThemeEffect, useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId, type StyleKind } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { lookOf } from "./looks";

export const STYLE_GROUPS: readonly {
  readonly kind: StyleKind;
  readonly label: string;
  readonly skins: readonly (typeof SKINS)[number][];
}[] = [
  { kind: "aesthetic", label: "Design styles", skins: SKINS.filter((s) => s.kind === "aesthetic") },
  { kind: "brand", label: "Brands", skins: SKINS.filter((s) => s.kind === "brand") },
];

export function useStyleSwitch() {
  const { theme, setTheme } = useTheme();
  const pick = (id: SkinId) => setTheme((t) => withStyle(t, id));
  return { skin: theme.skin, pick };
}

export function ModeToggle() {
  const { theme, setTheme } = useTheme();
  const dark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme((t) => ({ ...t, mode: dark ? "light" : "dark" }))}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}

/** The style switcher of the top bar. */
export function StyleMenu() {
  const { skin, pick } = useStyleSwitch();
  const current = SKINS.find((s) => s.id === skin);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 gap-1 px-2 font-mono text-xs sm:gap-1.5 sm:px-2.5 sm:text-[13px]"
          aria-label="Design style"
        >
          <span className="hidden text-muted-foreground sm:inline">style</span>
          <span className="max-w-16 truncate sm:max-w-none">{current?.name.toLowerCase() ?? skin}</span>
          <ChevronDown className="size-3.5 shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuRadioGroup value={skin} onValueChange={(v) => pick(v as SkinId)}>
          {STYLE_GROUPS.map((group, gi) => (
            <div key={group.kind}>
              {gi > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {group.label}
              </DropdownMenuLabel>
              {group.skins.map((s) => (
                <DropdownMenuRadioItem key={s.id} value={s.id}>
                  <span className="flex-1">{s.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{lookOf(s.id).marks}</span>
                </DropdownMenuRadioItem>
              ))}
            </div>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The effect-style switcher of the top bar (5th theme axis: transforms surfaces, media, reveals & charts). */
export function EffectMenu() {
  const { theme, setTheme } = useTheme();
  const resolved = resolveThemeEffect(theme);
  const label = theme.effect === "auto" ? (resolved === "none" ? "auto" : `auto·${resolved}`) : theme.effect;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 gap-1 px-2 font-mono text-[13px] sm:gap-1.5 sm:px-2.5"
          aria-label={`Effect style: ${label}`}
          title={`Effect: ${label}`}
        >
          <Sparkles className="size-3.5 shrink-0 text-primary" />
          <span className="hidden text-muted-foreground xl:inline">fx</span>
          <span className="hidden sm:inline">{label}</span>
          <ChevronDown className="hidden size-3.5 shrink-0 sm:inline" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Effect style (global)</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme.effect}
          onValueChange={(v) => setTheme((t) => ({ ...t, effect: v as ThemeEffect }))}
        >
          {EFFECT_STYLES.map((fx) => (
            <DropdownMenuRadioItem key={fx.id} value={fx.id} className="items-start">
              <div className="flex flex-col">
                <span className="font-medium">{fx.name}</span>
                <span className="text-xs text-muted-foreground">{fx.description}</span>
              </div>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Style names grouped into Design styles and Brands: the quick switch under the home page's headline. */
export function StyleStrip() {
  const { skin, pick } = useStyleSwitch();
  return (
    <div role="group" aria-label="Design style" className="flex flex-col gap-2">
      {STYLE_GROUPS.map((group) => (
        <div key={group.kind} className="flex flex-wrap items-center gap-1">
          <span className="mr-1 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            {group.label}
          </span>
          {group.skins.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={skin === s.id}
              onClick={() => pick(s.id)}
              className={cn(
                "px-2.5 py-1 font-mono text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                skin === s.id && "bg-primary text-primary-foreground hover:text-primary-foreground",
              )}
            >
              {s.name.toLowerCase()}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Every style with its description and the marks the field draws it with, separated by Design styles and Brands. */
export function StyleGrid() {
  const { skin, pick } = useStyleSwitch();
  return (
    <div className="space-y-6">
      {STYLE_GROUPS.map((group) => (
        <div key={group.kind} className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h3 className="font-mono text-xs tracking-wider text-muted-foreground uppercase">{group.label}</h3>
            <span className="font-mono text-xs text-muted-foreground">{group.skins.length}</span>
          </div>
          <ul aria-label={group.label} className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {group.skins.map((s) => {
              const on = skin === s.id;
              return (
                <li key={s.id} className="bg-background last:odd:sm:col-span-2">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(s.id)}
                    className={cn(
                      "grid h-full w-full content-start gap-1 p-4 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      on && "bg-primary text-primary-foreground hover:bg-primary",
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-xl font-semibold type-display">{s.name}</span>
                      <span className={cn("font-mono text-xs text-muted-foreground", on && "text-primary-foreground")}>
                        {lookOf(s.id).marks}
                      </span>
                    </span>
                    <span className={cn("text-sm text-muted-foreground", on && "text-primary-foreground")}>
                      {s.description}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
