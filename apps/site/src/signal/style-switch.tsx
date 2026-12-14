/**
 * Switching the Bibz style from the site: the hook, the mode toggle of the top
 * bar, and the two pickers the home page shows. Picking a style takes its own
 * proposals for palette, icons, fonts and texture.
 */
import { Button } from "@/registry/base/ui/button";
import { Moon, Sun } from "@/registry/core/lib/icons";
import { useTheme, withStyle } from "@/registry/core/lib/theme";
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
