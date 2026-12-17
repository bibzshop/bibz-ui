/**
 * The studio's stage: what you look at while the bubble changes the theme.
 * Its first view follows the bubble's mode (a lab built to show what that mode
 * decides); the others put the theme on whole screens, or show what it writes
 * under the hood. The bar holds the history: the last change in words, hold to
 * see the theme as it was before it, undo, redo, revert.
 */
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Eye, Monitor, Moon, Redo2, RotateCcw, Smartphone, Sun, Tablet, Undo2 } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { PANEL } from "../page";
import { AiAgentsScene, ComponentsScene, DashboardScene } from "../theme-builder/preview-scenes";
import type { PreviewViewport } from "../theme-builder/theme-utils";
import { Inspector } from "./inspector";
import { AtmosphereScene } from "./scenes/atmosphere";
import { ExportScene } from "./scenes/export";
import { MaterialScene } from "./scenes/material";
import { MotionScene } from "./scenes/motion";
import { ColorScene, StyleScene, TypeScene } from "./scenes/showcase";
import { type StudioMode, useStudioContext } from "./state";

export const VIEWS = ["focus", "dashboard", "ai", "components", "inspect"] as const;
export type StageView = (typeof VIEWS)[number];

const FOCUS_NAME: Record<StudioMode, string> = {
  look: "Showcase",
  style: "Style sheet",
  color: "Colour board",
  material: "Material lab",
  motion: "Motion lab",
  atmosphere: "Atmosphere lab",
  type: "Type specimen",
  export: "Export",
};

const VIEWPORT_WIDTH: Record<PreviewViewport, string> = {
  desktop: "max-w-full",
  tablet: "max-w-[768px]",
  mobile: "max-w-[390px]",
};

export function Stage({
  view,
  onView,
  viewport,
  onViewport,
}: {
  view: StageView;
  onView: (view: StageView) => void;
  viewport: PreviewViewport;
  onViewport: (viewport: PreviewViewport) => void;
}) {
  const s = useStudioContext();
  const { theme, mode, update } = s;
  const dark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  const last = s.log[0];
  const screen = view === "dashboard" || view === "ai" || view === "components";

  return (
    <>
      <header className={cn(PANEL, "sticky top-12 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2")}>
        <div className="max-w-full overflow-x-auto">
          <SegmentedControl<StageView>
            label="What the stage shows"
            size="sm"
            value={view}
            onValueChange={onView}
            options={[
              { value: "focus", label: FOCUS_NAME[mode], title: "Built to show what the bubble's mode decides" },
              { value: "dashboard", label: "Dashboard" },
              { value: "ai", label: "AI & agents" },
              { value: "components", label: "Components" },
              { value: "inspect", label: "Under the hood" },
            ]}
          />
        </div>
        {screen && (
          <SegmentedControl<PreviewViewport>
            label="Viewport size"
            size="sm"
            iconOnly
            value={viewport}
            onValueChange={onViewport}
            options={[
              { value: "desktop", label: "Desktop (100%)", icon: <Monitor className="size-3.5" /> },
              { value: "tablet", label: "Tablet (768px)", icon: <Tablet className="size-3.5" /> },
              { value: "mobile", label: "Phone (390px)", icon: <Smartphone className="size-3.5" /> },
            ]}
          />
        )}

        <p
          aria-live="polite"
          className="ml-auto min-w-0 flex-1 truncate text-right font-mono text-[11px] text-muted-foreground max-md:hidden"
        >
          {s.peeking ? (
            <span className="text-primary">Showing the theme before the last change</span>
          ) : last && last.changes.length > 3 ? (
            <>
              <span className="text-foreground">Look</span> · now {theme.name}: {last.changes.length} values changed
            </>
          ) : last ? (
            <>
              <span className="text-foreground">{last.changes[0]?.layer}</span> ·{" "}
              {last.changes.map((c) => c.text).join(" · ")}
            </>
          ) : (
            <>
              Editing <span className="text-foreground">{theme.name}</span>: every change applies to the whole site
            </>
          )}
        </p>

        <div className="flex items-center gap-1 max-md:ml-auto">
          <Button
            type="button"
            size="sm"
            variant={s.peeking ? "soft" : "outline"}
            disabled={!s.canPeek}
            title="Hold to see the theme as it was before the last change"
            onPointerDown={() => s.peek(true)}
            onPointerUp={() => s.peek(false)}
            onPointerLeave={() => s.peek(false)}
            onPointerCancel={() => s.peek(false)}
            onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && s.peek(true)}
            onKeyUp={() => s.peek(false)}
            onBlur={() => s.peek(false)}
            className="touch-none select-none"
          >
            <Eye /> <span className="max-sm:hidden">Hold: before</span>
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            disabled={!s.canUndo}
            onClick={s.undo}
            aria-label="Undo"
            title="Undo (⌘Z)"
          >
            <Undo2 />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            disabled={!s.canRedo}
            onClick={s.redo}
            aria-label="Redo"
            title="Redo (⇧⌘Z)"
          >
            <Redo2 />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={!s.canUndo}
            onClick={s.revert}
            aria-label="Revert"
            title="Back to the theme the site had when you opened the studio"
          >
            <RotateCcw />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => update((t) => ({ ...t, mode: dark ? "light" : "dark" }))}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      <div className="min-w-0">
        {view === "focus" && (
          <>
            {(mode === "look" || mode === "style") && <StyleScene theme={theme} anatomy={mode === "style"} />}
            {mode === "color" && <ColorScene theme={theme} dark={dark} />}
            {mode === "material" && <MaterialScene theme={theme} />}
            {mode === "motion" && <MotionScene theme={theme} />}
            {mode === "atmosphere" && <AtmosphereScene theme={theme} />}
            {mode === "type" && <TypeScene theme={theme} />}
            {mode === "export" && <ExportScene theme={theme} onChange={update} />}
          </>
        )}
        {screen && (
          <div
            className={cn(
              "@container mx-auto w-full rounded-(--card-radius) border border-line bg-background p-4 text-foreground shadow-(--card-shadow) transition-[max-width] duration-base ease-standard sm:p-6",
              VIEWPORT_WIDTH[viewport],
            )}
          >
            {view === "dashboard" && <DashboardScene />}
            {view === "ai" && <AiAgentsScene />}
            {view === "components" && <ComponentsScene />}
          </div>
        )}
        {view === "inspect" && (
          <div className={PANEL}>
            <Inspector theme={theme} log={s.log} />
          </div>
        )}
      </div>
    </>
  );
}
