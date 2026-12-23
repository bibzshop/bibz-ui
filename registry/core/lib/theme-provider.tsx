"use client";
/**
 * `ThemeProvider` holds the theme (lib/theme), writes it on <html>, keeps it in
 * localStorage once the visitor changes it, and follows the system's mode and the
 * other tabs. `useTheme()` reads and changes it.
 *
 * Under server rendering the first render is the default theme on both sides, then
 * the stored one: no hydration mismatch. The page itself is already right if
 * `themeScript()` runs in <head> (lib/theme-script).
 */
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { type EngineRuntime, mountEngine, resolveMaterial, resolveReveal } from "./engine";
import { type IconSet, type IconSetLoader, registerIconSets } from "./icons/store";
import { applyTheme, parseTheme, type Theme, withStyle } from "./theme";
import { ThemeRootContext } from "./theme-root";
import { storedPaint, THEME_STORAGE_KEY } from "./theme-script";
import { cn } from "./utils";

interface ThemeContextValue {
  readonly theme: Theme;
  readonly setTheme: (next: Theme | ((current: Theme) => Theme)) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function createThemeStore(defaultTheme: Partial<Theme> | undefined, storageKey: string | null) {
  const base = parseTheme(defaultTheme);
  const listeners = new Set<() => void>();
  let current: Theme | undefined;
  const read = (): Theme => {
    try {
      const stored = storageKey && localStorage.getItem(storageKey);
      return stored ? parseTheme({ ...base, ...JSON.parse(stored) }) : base;
    } catch {
      return base;
    }
  };
  const get = () => (current ??= read());
  const notify = () => {
    for (const listener of listeners) listener();
  };
  /** What `themeScript` replays on the next load. */
  const savePaint = () => {
    try {
      if (storageKey && localStorage.getItem(storageKey) !== null)
        localStorage.setItem(`${storageKey}:paint`, JSON.stringify(storedPaint(get())));
    } catch {}
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey) return;
    current = undefined;
    notify();
  };
  return {
    get,
    base: () => base,
    savePaint,
    set(next: Theme | ((current: Theme) => Theme)) {
      current = parseTheme(typeof next === "function" ? next(get()) : next);
      try {
        if (storageKey) localStorage.setItem(storageKey, JSON.stringify(current));
      } catch {}
      savePaint();
      notify();
    },
    subscribe(listener: () => void) {
      if (storageKey && listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
  };
}

export interface ThemeProviderProps {
  readonly children: ReactNode;
  /** Starting theme when nothing is stored. */
  readonly defaultTheme?: Partial<Theme>;
  /** Non-Lucide icon sets, e.g. `allIconSets` from lib/icons/icon-sets. */
  readonly iconSets?: Partial<Record<Exclude<IconSet, "lucide">, IconSetLoader>>;
  /** localStorage key; `null` to keep the theme in memory only. */
  readonly storageKey?: string | null;
}

export function ThemeProvider({
  children,
  defaultTheme,
  iconSets,
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  if (iconSets) registerIconSets(iconSets);
  const [store] = useState(() => createThemeStore(defaultTheme, storageKey));
  const theme = useSyncExternalStore(store.subscribe, store.get, store.base);

  const [runtime, setRuntime] = useState<EngineRuntime | null>(null);
  useEffect(() => {
    const engine = mountEngine(document);
    setRuntime(engine);
    return () => engine.destroy();
  }, []);

  // `store.get()`, not `theme`: while hydrating, `theme` is still the server's default.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `theme` is what triggers it
  useLayoutEffect(() => {
    const apply = () => applyTheme(document.documentElement, store.get());
    apply();
    if (store.get().mode !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, store]);

  // A new version of the library may paint the stored theme differently.
  useEffect(() => store.savePaint(), [store]);

  // After `applyTheme`: the runtime reads what it wrote on <html>.
  useEffect(() => {
    runtime?.update(
      { id: resolveMaterial(theme.material), params: theme.material.params },
      resolveReveal(theme.material),
    );
  }, [runtime, theme]);

  // `setTheme` is stable across renders, so an effect may depend on it without looping.
  const value = useMemo<ThemeContextValue>(() => ({ theme, setTheme: store.set }), [theme, store]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const value = use(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside <ThemeProvider>");
  return value;
}

export interface ThemeScopeProps extends ComponentProps<"div"> {
  /**
   * What differs from the page. A `skin` brings its own palette, faces, behaviour and
   * render, as picking the style does; any other axis given here wins over it.
   */
  readonly theme: Partial<Theme>;
}

/**
 * A region that wears its own theme: a style sample, a promoted card, one dark band.
 * Charts and pictures below it follow too. Overlays open in the page's theme: they are
 * drawn at the end of <body>.
 */
export function ThemeScope({ theme: patch, className, children, ...props }: ThemeScopeProps) {
  const page = use(ThemeContext)?.theme;
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const key = JSON.stringify(patch);
  const theme = useMemo(() => {
    const own = JSON.parse(key) as Partial<Theme>;
    const base = page ?? parseTheme(undefined);
    return parseTheme({ ...(own.skin ? withStyle(base, own.skin) : base), ...own });
  }, [page, key]);
  useLayoutEffect(() => {
    if (root) applyTheme(root, theme);
  }, [root, theme]);
  return (
    <div
      ref={setRoot}
      data-slot="theme-scope"
      data-skin={theme.skin}
      className={cn("bg-background text-foreground", className)}
      {...props}
    >
      <ThemeRootContext value={root}>{children}</ThemeRootContext>
    </div>
  );
}
