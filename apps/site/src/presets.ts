import { parseTheme, type Theme } from "@/registry/core/lib/theme";

const files = import.meta.glob<unknown>("../../../registry/themes/presets/*.json", { eager: true, import: "default" });

/** The ready-made themes (registry/themes/presets/*.json), by file id. */
export const PRESETS: readonly { id: string; theme: Theme }[] = Object.entries(files)
  .map(([path, json]) => ({
    id:
      path
        .split("/")
        .at(-1)
        ?.replace(/\.json$/, "") ?? "",
    theme: parseTheme(json),
  }))
  .sort((a, b) => (a.id === "bibz" ? -1 : b.id === "bibz" ? 1 : a.id.localeCompare(b.id)));
