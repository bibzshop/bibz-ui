/**
 * The theme before the first paint: `themeScript()` returns a small script to
 * put inline in <head>, so a reload never flashes the default look.
 *
 *   <html lang="en" suppressHydrationWarning>
 *     <head><script dangerouslySetInnerHTML={{ __html: themeScript({ defaultTheme }) }} /></head>
 *
 * Give it the `defaultTheme` and `storageKey` of the <ThemeProvider>. It replays
 * what the provider last wrote for the visitor's theme (kept next to it, under
 * `<storageKey>:paint`), or the default theme's own attributes and variables.
 * It runs on a server, in a build script or in the browser, and it is plain text:
 * no `eval`, so a CSP nonce or hash is enough.
 */
import { parseTheme, type Theme, type ThemeMode, type ThemePaint, themePaint } from "./theme";

export const THEME_STORAGE_KEY = "bibz-theme";

/** A theme ready to be written without the engine: its mode, and its paint in light and in dark. */
export interface StoredPaint {
  readonly mode: ThemeMode;
  readonly light: ThemePaint;
  readonly dark: ThemePaint;
}

export const storedPaint = (theme: Theme): StoredPaint => ({
  mode: theme.mode,
  light: themePaint(theme, false),
  dark: themePaint(theme, true),
});

export interface ThemeScriptOptions {
  /** The provider's `defaultTheme`: what a first visit shows. */
  readonly defaultTheme?: Partial<Theme>;
  /** The provider's `storageKey`; `null` when it keeps the theme in memory only. */
  readonly storageKey?: string | null;
}

// `p`: the default's paint, `k`: the storage key. A theme stored without its paint
// (by a version before 3.0) still gives its mode, style and palette.
const SCRIPT = `(function(p,k){var e=document.documentElement,t;
try{if(k){var s=localStorage.getItem(k+":paint");if(s)p=JSON.parse(s);else t=JSON.parse(localStorage.getItem(k))}}catch(_){}
var m=(t||p).mode||p.mode,d=m=="dark"||(m=="system"&&matchMedia("(prefers-color-scheme: dark)").matches),c=d?p.dark:p.light,n;
for(n in c.attrs)c.attrs[n]===null?e.removeAttribute(n):e.setAttribute(n,c.attrs[n]);
if(t){if(t.skin)e.setAttribute("data-skin",t.skin);if(t.palette&&t.palette!="default")e.setAttribute("data-palette",t.palette)}
for(n in c.vars)e.style.setProperty(n,c.vars[n]);
window.__bibzPaint=Object.keys(c.vars);e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"})`;

export function themeScript({ defaultTheme, storageKey = THEME_STORAGE_KEY }: ThemeScriptOptions = {}): string {
  // `<` escaped: the text sits inside a <script>.
  const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
  return `${SCRIPT}(${json(storedPaint(parseTheme(defaultTheme)))},${json(storageKey)})`;
}
