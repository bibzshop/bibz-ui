/**
 * The Studio: a stage and a bubble. The stage fills the page and shows the
 * theme on something built to make each choice visible; the bubble is a cog
 * parked in a corner that opens on the controls, one tab per mode (look,
 * style, colour, material, motion, atmosphere, type, export). Every change
 * applies to the whole site at once, replays what it drives on the stage, and
 * can be undone.
 */
import { type ComponentType, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { cn } from "@/registry/core/lib/utils";
import { Page } from "../page";
import { StudioBubble } from "../studio/bubble";
import { ColorPanel, ExportPanel, LookPanel, StylePanel, TypePanel } from "../studio/panels-base";
import { AtmospherePanel, MaterialPanel, MotionPanel } from "../studio/panels-engine";
import { Stage, type StageView, VIEWS } from "../studio/stage";
import { focus, MODES, StudioContext, type StudioMode, type StudioValue, useDock, useStudio } from "../studio/state";
import type { PanelProps } from "../studio/ui";
import type { PreviewViewport } from "../theme-builder/theme-utils";

const PANELS: Record<StudioMode, ComponentType<PanelProps>> = {
  look: LookPanel,
  style: StylePanel,
  color: ColorPanel,
  material: MaterialPanel,
  motion: MotionPanel,
  atmosphere: AtmospherePanel,
  type: TypePanel,
  export: ExportPanel,
};

/** Links to the former studio named its layers; `start` is now `look`. */
const modeOf = (value: string | null): StudioMode =>
  MODES.find((m) => m === (value === "start" ? "look" : value)) ?? "look";

export function ThemeBuilderPage() {
  const studio = useStudio();
  const { undo, redo } = studio;
  const [params, setParams] = useSearchParams();
  const mode = modeOf(params.get("mode") ?? params.get("layer"));
  const view = VIEWS.find((v) => v === params.get("view")) ?? "focus";
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const d = useDock();

  const patch = useCallback(
    (next: Record<string, string>) =>
      setParams(
        (p) => {
          p.delete("layer");
          p.delete("side");
          for (const [k, v] of Object.entries(next)) p.set(k, v);
          return p;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );
  const value = useMemo<StudioValue>(
    () => ({
      ...studio,
      mode,
      // A new mode brings its own stage back: the two go together.
      setMode: (m) => {
        focus.set({ key: null });
        patch({ mode: m, view: "focus" });
      },
    }),
    [studio, mode, patch],
  );
  const setView = (v: StageView) => patch({ view: v });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  useEffect(() => () => focus.set({ key: null }), []);

  const Panel = PANELS[mode];
  return (
    <StudioContext.Provider value={value}>
      <Page
        width="full"
        className={cn(
          "gap-3 transition-[padding] duration-base ease-standard",
          // The open bubble never covers the stage: the page makes room on its side.
          d.open && (d.side === "r" ? "lg:pr-[24.5rem]" : "lg:pl-[24.5rem]"),
        )}
      >
        <h1 className="sr-only">Studio</h1>
        <Stage view={view} onView={setView} viewport={viewport} onViewport={setViewport} />
      </Page>
      <StudioBubble mode={mode} onMode={value.setMode}>
        <Panel theme={studio.theme} onChange={studio.update} />
      </StudioBubble>
    </StudioContext.Provider>
  );
}
