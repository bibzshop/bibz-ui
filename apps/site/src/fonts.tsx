/**
 * Fonts on demand: a face's CSS is fetched the first time the theme, the
 * active style or a preview needs it, never all fifty up front.
 */
import { useEffect } from "react";
import { FONTS, type FontId } from "@/registry/core/lib/fonts";
import { useTheme } from "@/registry/core/lib/theme";
import { FONT_LOADERS } from "./font-loaders";

const loaded = new Map<FontId, Promise<unknown>>();

export function loadFont(id: FontId): Promise<unknown> {
  let promise = loaded.get(id);
  if (!promise) {
    promise = FONT_LOADERS[id]().catch((error: unknown) => {
      loaded.delete(id);
      console.warn(`[fonts] could not load ${id}`, error);
    });
    loaded.set(id, promise);
  }
  return promise;
}

const byFamily = new Map<string, FontId>(
  FONTS.flatMap((f) => [
    [f.name.toLowerCase(), f.id],
    [`${f.name} variable`.toLowerCase(), f.id],
  ]),
);

/** The faces a style names in its `--type-*` roles, when they are in the list. */
function styleFaces(): FontId[] {
  const css = getComputedStyle(document.documentElement);
  const families = ["--type-body", "--type-display", "--type-code"].flatMap((v) => css.getPropertyValue(v).split(","));
  const ids = families.map((f) =>
    byFamily.get(
      f
        .replace(/var\([^,]*,|[)"']/g, "")
        .trim()
        .toLowerCase(),
    ),
  );
  return [...new Set(ids.filter((id): id is FontId => id !== undefined))];
}

/** Loads the theme's faces, and the active style's own ones, whenever they change. */
export function FontLoader() {
  const { theme } = useTheme();
  const { body, display, code } = theme.fonts;
  useEffect(() => {
    for (const id of [body, display, code]) if (id !== "style") void loadFont(id);
    // The style's stylesheet is applied by now: read the faces it names.
    const frame = requestAnimationFrame(() => {
      for (const id of styleFaces()) void loadFont(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [body, display, code, theme.skin]);
  return null;
}
