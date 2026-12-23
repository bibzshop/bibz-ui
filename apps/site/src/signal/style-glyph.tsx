/**
 * A style at the size of a stamp, told by its shapes and not by three colours: a filled button, a mark
 * in its tray, a slider and its handle, each built from the style's own roles. A picture: plain
 * elements with the slots the styles know, no primitive and no state.
 */
import { memo } from "react";
import { sliderCut, sliderRange, sliderRoot, sliderThumb, sliderTrack } from "@/registry/base/lib/control-styles";
import { Button } from "@/registry/base/ui/button";
import { DEFAULT_THEME, type Theme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { ThemeFrame } from "../studio/live";

const AT = 60;
const CUT = sliderCut([AT], 0, 100, true);

/** What each style looks like when it is picked: its own palette, faces and icons. */
const LOOKS = new Map<SkinId, Theme>(SKINS.map((s) => [s.id, withStyle(DEFAULT_THEME, s.id)]));

/** `skin` under the mode asked for; the same object for the same question, so a memo holds. */
const worn = new Map<string, Theme>();
export function lookOf(skin: SkinId, mode: Theme["mode"] = "light"): Theme {
  const key = `${skin}|${mode}`;
  let look = worn.get(key);
  if (!look) {
    look = { ...(LOOKS.get(skin) ?? DEFAULT_THEME), mode };
    worn.set(key, look);
  }
  return look;
}

export const StyleGlyph = memo(function StyleGlyph({ theme, className }: { theme: Theme; className?: string }) {
  return (
    <ThemeFrame theme={theme} faces={false} className={cn("h-14", className)}>
      <div className="absolute top-0 left-0 flex size-[166.7%] origin-top-left scale-60 flex-col justify-center gap-3.5 px-4">
        <div className="flex items-center gap-2.5">
          {/* A span: the glyph often lies in a button of its own. */}
          <Button size="sm" className="min-w-0 shrink-0 px-3.5" asChild>
            <span>
              <span className="h-1 w-6 rounded-full bg-current" />
            </span>
          </Button>
          <span className="relative flex h-7 min-w-0 flex-1 rounded-(--tray-radius) border border-(--tray-line) bg-(--tray-fill) p-(--tray-pad) shadow-(--tray-shadow) [--tray-pad:2px]">
            <span
              data-slot="segmented-control-indicator"
              className="w-1/2 rounded-(--mark-radius) border border-(--mark-line) bg-(--mark-fill) bg-[image:var(--mark-sheen)] shadow-(--mark-shadow)"
            />
          </span>
        </div>
        <span data-slot="slider" data-orientation="horizontal" className={cn(sliderRoot, "h-5")} style={CUT}>
          <span data-slot="slider-track" data-orientation="horizontal" className={sliderTrack}>
            <span
              data-slot="slider-range"
              data-orientation="horizontal"
              className={cn(sliderRange, "left-0")}
              style={{ right: `${100 - AT}%` }}
            />
          </span>
          <span
            className="absolute -translate-x-1/2"
            style={{ left: `calc(${AT}% + var(--slider-thumb-w) * ${0.5 - AT / 100})` }}
          >
            <span data-slot="slider-thumb" data-orientation="horizontal" className={sliderThumb} />
          </span>
        </span>
      </div>
    </ThemeFrame>
  );
});
