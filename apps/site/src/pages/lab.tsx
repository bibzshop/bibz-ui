/**
 * The lab: a test bench. Any item of the registry in a page of its own, at any
 * width, in any style, beside itself in another one; its states at a glance; and
 * the audit, every primitive on one page. The address holds the whole scene:
 *
 *   /lab?item=button&skin=notion&mode=dark&w=390     one component, dressed
 *   /lab?item=chat&split=mode                        light and dark together
 *   /lab?item=input&show=states                      every state at once
 *   /lab?skin=notion&palette=ocean&shelf=forms       one shelf (`pnpm style:audit`)
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useTheme } from "@/registry/core/lib/theme";
import { entry } from "../catalog";
import { useMedia } from "../hooks";
import { Audit, ShelfMarks } from "../lab/audit";
import { Bench } from "../lab/bench";
import { LAB_ITEMS, looksOf, readLib, readScene, readTheme, type Scene, writeScene } from "../lab/scene";
import { States } from "../lab/states";
import { Toolbar } from "../lab/toolbar";
import { primitives } from "../stores";
import "../studio/studio.css";

const WIDTH_KEYS: Record<string, number> = { "1": 0, "2": 1280, "3": 768, "4": 390 };

export function LabPage() {
  const [params, setParams] = useSearchParams();
  const { theme, setTheme } = useTheme();
  const lib = primitives.use();
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const dark = theme.mode === "dark" || (theme.mode === "system" && systemDark);
  const [scene, setScene] = useState<Scene>(() => readScene(params));
  const patch = useCallback((p: Partial<Scene>) => setScene((s) => ({ ...s, ...p })), []);

  // The address is read when it was not written here: on arrival, or through a link of the site.
  const address = params.toString();
  const written = useRef<string | null>(null);
  const touched = useRef(false);
  useLayoutEffect(() => {
    if (address === written.current) return;
    written.current = address;
    touched.current = false;
    const p = new URLSearchParams(address);
    setScene(readScene(p));
    if (address) setTheme((t) => readTheme(p, t));
    const asked = readLib(p);
    if (asked) primitives.set(asked);
  }, [address, setTheme]);
  // Then it follows the scene, from the first thing that changes in it.
  const next = useMemo(
    () => writeScene(scene, { ...theme, mode: dark ? "dark" : "light" }, lib).toString(),
    [scene, theme, dark, lib],
  );
  const last = useRef(next);
  useEffect(() => {
    if (last.current === next) return;
    last.current = next;
    if (!touched.current || next === written.current) return;
    written.current = next;
    setParams(new URLSearchParams(next), { replace: true, preventScrollReset: true });
  }, [next, setParams]);

  const onScene = useCallback(
    (p: Partial<Scene>) => {
      touched.current = true;
      patch(p);
    },
    [patch],
  );
  const onTheme = useCallback(
    (update: Parameters<typeof setTheme>[0]) => {
      touched.current = true;
      setTheme(update);
    },
    [setTheme],
  );

  const looks = useMemo(() => looksOf(theme, scene.split, dark), [theme, scene.split, dark]);
  const widthInput = useRef<HTMLInputElement>(null);
  const zoomLabel = useRef<HTMLOptionElement>(null);
  const onLive = useCallback((w: number, zoom: number) => {
    const el = widthInput.current;
    if (el) {
      el.dataset.live = String(w);
      if (document.activeElement !== el) el.value = String(w);
    }
    if (zoomLabel.current) zoomLabel.current.textContent = `Fit ${Math.round(zoom * 100)}%`;
  }, []);

  const [picking, setPicking] = useState(false);
  const step = useCallback((by: 1 | -1) => {
    touched.current = true;
    setScene((s) => {
      const i = LAB_ITEMS.findIndex((e) => e.name === s.item);
      return { ...s, item: LAB_ITEMS[(i + by + LAB_ITEMS.length) % LAB_ITEMS.length]?.name ?? s.item };
    });
  }, []);

  const root = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === document.documentElement);
    document.addEventListener("fullscreenchange", on);
    const out = (e: MessageEvent) => {
      if (e.origin === location.origin && (e.data as { type?: string } | null)?.type === "bibz-preview-escape")
        setFull(false);
    };
    window.addEventListener("message", out);
    return () => {
      document.removeEventListener("fullscreenchange", on);
      window.removeEventListener("message", out);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);
  // The whole document goes full screen, so that menus still show; where a browser will not, the bench covers the page.
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement || full) {
      if (document.fullscreenElement) void document.exitFullscreen();
      setFull(false);
      return;
    }
    setFull(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }, [full]);

  const link = useCallback(() => `${window.location.origin}/lab?${next}`, [next]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable], [role=dialog]"))
        return;
      const key = e.key.toLowerCase();
      if (key === "p") {
        if (scene.view === "audit") return;
        e.preventDefault();
        setPicking(true);
      } else if (key === "[") step(-1);
      else if (key === "]") step(1);
      else if (key === "s") onScene({ view: scene.view === "states" ? "bench" : "states" });
      else if (key === "d") onTheme((t) => ({ ...t, mode: dark ? "light" : "dark" }));
      else if (key === "c") onScene({ split: scene.split ? "" : "mode" });
      else if (key === "f") toggleFull();
      else if (key === "l") void navigator.clipboard?.writeText(link());
      else if (key in WIDTH_KEYS) onScene({ w: WIDTH_KEYS[key] ?? 0 });
      else if (key === "escape" && full) toggleFull();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [scene, dark, full, step, onScene, onTheme, toggleFull, link]);

  const bar = (
    <Toolbar
      scene={scene}
      onScene={onScene}
      theme={theme}
      onTheme={onTheme}
      dark={dark}
      lib={lib}
      onLib={(id) => {
        touched.current = true;
        primitives.set(id);
      }}
      onStep={step}
      picking={picking}
      onPicking={setPicking}
      full={full}
      onFull={toggleFull}
      link={link}
      widthInput={widthInput}
      zoomLabel={zoomLabel}
    />
  );

  if (scene.view === "audit")
    return (
      <main data-lab tabIndex={-1} className="flex-1 bg-background outline-none">
        <h1 className="sr-only">Lab, audit</h1>
        {bar}
        <Audit only={scene.shelf} lib={lib} />
      </main>
    );
  return (
    <main
      ref={root}
      data-lab
      tabIndex={-1}
      className={`fixed inset-x-0 bottom-0 flex flex-col bg-background outline-none ${full ? "top-0 z-40" : "top-12"}`}
    >
      <h1 className="sr-only">Lab</h1>
      <h2 className="sr-only">{entry(scene.item)?.title ?? scene.item}</h2>
      <ShelfMarks />
      {bar}
      {scene.view === "states" ? (
        <States item={scene.item} looks={looks} lib={lib} />
      ) : (
        <Bench scene={scene} looks={looks} lib={lib} onWidth={(w) => onScene({ w })} onLive={onLive} />
      )}
    </main>
  );
}
