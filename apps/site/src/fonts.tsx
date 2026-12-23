/**
 * Fonts on demand: a face's CSS is fetched the first time the theme, the
 * active style or a preview needs it, never all fifty up front.
 */
import { useEffect } from "react";
import { FONTS, type FontId } from "@/registry/core/lib/fonts";
import { useTheme } from "@/registry/core/lib/theme";
import { FONT_LOADERS } from "./font-loaders";

const loaded = new Map<FontId, Promise<unknown>>();

/**
 * A face without a variable version ships one file per weight, and its entry holds the 400 alone:
 * a title in 900 would be a 400 thickened by the browser. The weights the styles and the
 * components ask for, by face; the variable faces carry all of theirs.
 */
const WEIGHTS: Partial<Record<FontId, () => Promise<unknown>>> = {
  doto: () => Promise.all([import("@fontsource/doto/700.css"), import("@fontsource/doto/900.css")]),
  silkscreen: () => import("@fontsource/silkscreen/700.css"),
  "space-mono": () => import("@fontsource/space-mono/700.css"),
  "pixelify-sans": () =>
    Promise.all([import("@fontsource/pixelify-sans/500.css"), import("@fontsource/pixelify-sans/700.css")]),
  "ibm-plex-mono": () =>
    Promise.all([
      import("@fontsource/ibm-plex-mono/500.css"),
      import("@fontsource/ibm-plex-mono/600.css"),
      import("@fontsource/ibm-plex-mono/700.css"),
    ]),
  "ibm-plex-serif": () =>
    Promise.all([
      import("@fontsource/ibm-plex-serif/500.css"),
      import("@fontsource/ibm-plex-serif/600.css"),
      import("@fontsource/ibm-plex-serif/700.css"),
    ]),
  "dm-mono": () => import("@fontsource/dm-mono/500.css"),
  "commit-mono": () =>
    Promise.all([import("@fontsource/commit-mono/500.css"), import("@fontsource/commit-mono/700.css")]),
};

export function loadFont(id: FontId): Promise<unknown> {
  let promise = loaded.get(id);
  if (!promise) {
    promise = Promise.all([FONT_LOADERS[id](), WEIGHTS[id]?.()]).catch((error: unknown) => {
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

/**
 * The faces an element's style names in its `--type-*` roles: the first of each role that is in the
 * list. The ones after it are what to fall back on, not faces to fetch.
 */
export function styleFaces(el: Element): FontId[] {
  const css = getComputedStyle(el);
  const ids = ["--type-body", "--type-display", "--type-code"].map((role) =>
    css
      .getPropertyValue(role)
      .split(",")
      .map((f) =>
        byFamily.get(
          f
            .replace(/var\([^,]*,|[)"']/g, "")
            .trim()
            .toLowerCase(),
        ),
      )
      .find((id) => id !== undefined),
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
      for (const id of styleFaces(document.documentElement)) void loadFont(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [body, display, code, theme.skin]);
  return null;
}
