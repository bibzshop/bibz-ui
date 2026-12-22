/**
 * Switching the Bibz style from the site. Picking a style takes its own proposals for palette,
 * icons, fonts and texture.
 */
import { useEffect, useRef } from "react";
import { useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId, type StyleKind } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";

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

/** Every style by name, on one line that scrolls sideways when it does not fit. */
export function StyleStrip({ className }: { className?: string }) {
  const { skin, pick } = useStyleSwitch();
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
        "flex h-11 items-stretch overflow-x-auto overscroll-x-contain font-mono text-[13px] [scrollbar-width:none]",
        className,
      )}
    >
      {STYLE_GROUPS.map((group, g) => (
        <div key={group.kind} role="group" aria-label={group.label} className="flex shrink-0 items-stretch">
          {g > 0 && <span aria-hidden className="mx-3 my-3 w-px bg-line-strong" />}
          {group.skins.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={skin === s.id}
              onClick={() => pick(s.id)}
              className={cn(
                "relative cursor-pointer px-2.5 whitespace-nowrap text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                g === 0 && i === 0 && "-ml-2.5",
                skin === s.id &&
                  "text-foreground after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:bg-primary",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
