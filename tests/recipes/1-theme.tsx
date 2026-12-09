/**
 * Theme: provider and style switcher
 * Add: theme styles-all select
 * The root of every app. `withStyle` takes the style's own palette, icons and fonts; with `styles-all` the CSS import is `./styles/bibz/skins/index.css`.
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { DEFAULT_THEME, ThemeProvider, useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";

function StylePicker() {
  const { theme, setTheme } = useTheme();
  return (
    <Select value={theme.skin} onValueChange={(id) => setTheme((t) => withStyle(t, id as SkinId, ["palette"]))}>
      <SelectTrigger className="w-40" aria-label="Style">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SKINS.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function App() {
  return (
    <ThemeProvider defaultTheme={{ ...withStyle(DEFAULT_THEME, "notion"), mode: "system" }}>
      <header className="flex items-center justify-between border-b border-line p-4">
        <span className="font-semibold type-display">Acme</span>
        <StylePicker />
      </header>
    </ThemeProvider>
  );
}
