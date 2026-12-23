/**
 * Switching the Bibz style from the site. Picking a style takes its own proposals for palette,
 * icons, faces, behaviour and render.
 */
import { useEffect, useRef } from "react";
import { useTheme } from "@/registry/core/lib/theme";
import { SKINS, type SkinId, type StyleKind } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { pickStyle } from "../studio/axis-ops";
import { lookOf, StyleGlyph } from "./style-glyph";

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
  const pick = (id: SkinId) => setTheme((t) => pickStyle(t, id));
  return { skin: theme.skin, pick };
}

/** Every style by its shapes and its name, on one line that scrolls sideways when it does not fit. */
export function StyleStrip({ className }: { className?: string }) {
  const { skin, pick } = useStyleSwitch();
  const { theme } = useTheme();
  const strip = useRef<HTMLDivElement>(null);
  // The style on screen may be out of sight on a phone: bring it in, without moving the page.
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!el || !on) return;
    const start = on.offsetLeft - el.offsetLeft;
    if (start < el.scrollLeft || start + on.offsetWidth > el.scrollLeft + el.clientWidth)
      el.scrollLeft = start - el.clientWidth / 2;
  }, [skin]);
  return (
    <div
      ref={strip}
      role="group"
      aria-label="Style"
      className={cn(
        "flex items-stretch gap-2 overflow-x-auto overscroll-x-contain py-2.5 [scrollbar-width:none]",
        className,
      )}
    >
      {STYLE_GROUPS.map((group, g) => (
        <div key={group.kind} role="group" aria-label={group.label} className="flex shrink-0 gap-2">
          {g > 0 && <span aria-hidden className="mx-2 my-1 w-px bg-line-strong" />}
          {group.skins.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={skin === s.id}
              onClick={() => pick(s.id)}
              title={s.description}
              className="group/style w-20 cursor-pointer text-left outline-none sm:w-24"
            >
              <span
                className={cn(
                  "block overflow-hidden rounded-lg border border-line transition-colors duration-fast group-hover/style:border-line-strong group-focus-visible/style:outline-2 group-focus-visible/style:outline-offset-2 group-focus-visible/style:outline-ring",
                  skin === s.id && "border-primary! ring-1 ring-primary",
                )}
              >
                <StyleGlyph theme={lookOf(s.id, theme.mode)} className="h-12" />
              </span>
              <span
                className={cn(
                  "mt-1 block truncate text-xs text-muted-foreground transition-colors duration-fast group-hover/style:text-foreground",
                  skin === s.id && "font-medium text-foreground",
                )}
              >
                {s.name}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
