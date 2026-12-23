/**
 * The Studio: a real screen on one side, a few controls on the other. Pick a
 * look, type a word or shuffle, lock what you like, then tune. Every change
 * applies to the whole site and can be undone; a link carries the theme
 * (`/theme#t=…`), the address keeps the tab and the screen.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useMedia } from "../hooks";
import { type Issue, issuesOf, type Readings, readContrast } from "../studio/contrast";
import { StudioPanel, TABS, type TabId } from "../studio/panel";
import { SCENES, type SceneId, Stage } from "../studio/stage";
import { StudioContext, useStudio } from "../studio/state";
import "../studio/studio.css";
import { randomWord, themeFromWord } from "../studio/theme-ops";

/** Where the tabs of the former studio went. */
const OLD_TABS: Record<string, TabId> = {
  start: "look",
  style: "shape",
  color: "colour",
  material: "surface",
  atmosphere: "surface",
};

const NO_ISSUES: readonly Issue[] = [];

export function ThemeBuilderPage() {
  const studio = useStudio();
  const { theme, edit, wear, undo, redo, peek } = studio;
  const [params, setParams] = useSearchParams();
  const asked = params.get("mode") ?? "look";
  const tab = TABS.find((t) => t.id === (OLD_TABS[asked] ?? asked))?.id ?? "look";
  const scene = SCENES.find((s) => s.value === params.get("view"))?.value ?? "dashboard";
  const [both, setBoth] = useState(false);
  const [exporting, setExporting] = useState(false);
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const dark = theme.mode === "dark" || (theme.mode === "system" && systemDark);
  const setDark = useCallback((on: boolean) => edit((t) => ({ ...t, mode: on ? "dark" : "light" })), [edit]);

  const patch = useCallback(
    (key: string, value: string) =>
      setParams(
        (p) => {
          p.set(key, value);
          return p;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );

  // Read once the theme rests: the numbers are the ones on screen.
  const [readings, setReadings] = useState<Readings | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setReadings(readContrast(theme)), 80);
    return () => window.clearTimeout(id);
  }, [theme]);
  const issues = useMemo(() => (readings ? issuesOf(readings) : NO_ISSUES), [readings]);

  useEffect(() => {
    const typing = (e: KeyboardEvent) =>
      (e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable], [role=menu]");
    const down = (e: KeyboardEvent) => {
      if (typing(e)) return;
      const key = e.key.toLowerCase();
      if (e.metaKey || e.ctrlKey) {
        if (key !== "z" && key !== "y") return;
        e.preventDefault();
        if (key === "y" || e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.altKey || e.repeat) return;
      if (key === "r") wear(themeFromWord(randomWord()));
      else if (key === "b") peek(true);
      else if (key === "d") setDark(!dark);
      else if (key === "x") setBoth((on) => !on);
      else if (key === "e") {
        e.preventDefault();
        setExporting(true);
      }
    };
    const up = (e: KeyboardEvent) => e.key.toLowerCase() === "b" && !typing(e) && peek(false);
    const leave = () => peek(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", leave);
    };
  }, [undo, redo, wear, peek, dark, setDark]);

  return (
    <StudioContext.Provider value={studio}>
      <main data-studio className="fixed inset-x-0 top-12 bottom-0 flex overflow-hidden bg-background max-lg:flex-col">
        <h1 className="sr-only">Studio</h1>
        <p aria-live="polite" className="sr-only">
          {studio.said}
        </p>
        <Stage
          scene={scene as SceneId}
          onScene={(v) => patch("view", v)}
          both={both}
          onBoth={setBoth}
          dark={dark}
          onDark={setDark}
          exporting={exporting}
          onExporting={setExporting}
        />
        <StudioPanel tab={tab} onTab={(v) => patch("mode", v)} readings={readings} issues={issues} />
      </main>
    </StudioContext.Provider>
  );
}
