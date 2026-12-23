/**
 * The stage: a real screen that wears the theme, in one mode or both side by
 * side. Its bar holds what acts on the whole: the screen, the history, the
 * "before" you hold, the mode, and the way out.
 */
import { lazy, type ReactNode, Suspense, useEffect } from "react";
import { Button } from "@/registry/base/ui/button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Kbd } from "@/registry/base/ui/kbd";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Columns2, Eye, Keyboard, Moon, Redo2, Sun, Undo2, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { ExportMenu } from "./export";
import { ThemeFrame } from "./live";
import { ChatScene } from "./scenes/chat";
import { DashboardScene } from "./scenes/dashboard";
import { FormsScene } from "./scenes/forms";
import { KitScene } from "./scenes/kit";
import { LandingScene } from "./scenes/landing";
import { SettingsScene } from "./scenes/settings";
import { useStudioContext } from "./state";

// It brings the charts: fetched when it is asked for.
const Specimen = lazy(async () => ({ default: (await import("../pages/specimen")).Specimen }));

export const SCENES = [
  { value: "dashboard", label: "Dashboard" },
  { value: "chat", label: "Chat" },
  { value: "settings", label: "Settings" },
  { value: "landing", label: "Landing" },
  { value: "forms", label: "Form" },
  { value: "specimen", label: "Specimen" },
  { value: "kit", label: "Parts" },
] as const;
export type SceneId = (typeof SCENES)[number]["value"];

/** Made once: a new theme never renders a screen again. */
const screen = (scene: ReactNode) => (
  <div className="@container absolute inset-0 overflow-auto overscroll-contain">{scene}</div>
);
const SCREENS: Record<SceneId, ReactNode> = {
  dashboard: screen(<DashboardScene />),
  chat: screen(<ChatScene />),
  settings: screen(<SettingsScene />),
  landing: screen(<LandingScene />),
  forms: screen(<FormsScene />),
  specimen: screen(
    <Suspense fallback={null}>
      <Specimen />
    </Suspense>,
  ),
  kit: screen(<KitScene />),
};

export const SHORTCUTS = [
  ["R", "Shuffle"],
  ["B", "Hold: before"],
  ["D", "Light or dark"],
  ["X", "Both side by side"],
  ["E", "Export"],
  ["⌘ Z", "Undo"],
  ["⇧ ⌘ Z", "Redo"],
] as const;

function Shortcuts() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton label="Keyboard shortcuts" size="sm" className="max-lg:hidden">
          <Keyboard />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56">
        <PopoverTitle className="mb-3 text-sm">Keyboard</PopoverTitle>
        <dl className="space-y-2 text-[13px]">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={keys} className="flex items-center justify-between">
              <dt className="text-muted-foreground">{what}</dt>
              <dd>
                <Kbd>{keys}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
}

function NoticePill() {
  const { notice, setNotice } = useStudioContext();
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), notice.action ? 9000 : 3500);
    return () => window.clearTimeout(id);
  }, [notice, setNotice]);
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-3 bottom-4 z-20 flex justify-center">
      {notice && (
        <div
          key={notice.id}
          className="animate-enter pointer-events-auto flex min-h-10 items-center gap-2 rounded-(--overlay-radius) border border-line bg-popover py-1 pr-1.5 pl-4 text-sm text-popover-foreground shadow-(--overlay-shadow)"
        >
          {notice.text}
          {notice.action ? (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => {
                notice.action?.run();
                setNotice(null);
              }}
            >
              {notice.action.label}
            </Button>
          ) : null}
          <IconButton label="Dismiss" size="xs" onClick={() => setNotice(null)}>
            <X />
          </IconButton>
        </div>
      )}
    </div>
  );
}

export function Stage({
  scene,
  onScene,
  both,
  onBoth,
  dark,
  onDark,
  exporting,
  onExporting,
  className,
}: {
  scene: SceneId;
  onScene: (scene: SceneId) => void;
  both: boolean;
  onBoth: (both: boolean) => void;
  dark: boolean;
  onDark: (dark: boolean) => void;
  exporting: boolean;
  onExporting: (open: boolean) => void;
  className?: string;
}) {
  const s = useStudioContext();
  return (
    <section aria-label="Preview" className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <div className="@container border-b border-line bg-background">
        <div
          role="toolbar"
          aria-label="Preview"
          data-tool-bar
          className="flex h-12 items-center gap-0.5 px-2 sm:gap-1 @3xl:px-3"
        >
          <div className="hidden shrink-0 @4xl:block">
            <SegmentedControl<SceneId>
              label="Screen"
              size="sm"
              value={scene}
              onValueChange={onScene}
              options={SCENES}
            />
          </div>
          <div className="w-36 min-w-0 shrink @4xl:hidden">
            <NativeSelect
              size="sm"
              aria-label="Screen"
              className="w-full"
              value={scene}
              onChange={(e) => onScene(e.target.value as SceneId)}
            >
              {SCENES.map((x) => (
                <NativeSelectOption key={x.value} value={x.value}>
                  {x.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          <IconButton label="Undo" size="sm" disabled={!s.canUndo} onClick={s.undo} className="ml-auto">
            <Undo2 />
          </IconButton>
          <IconButton label="Redo" size="sm" disabled={!s.canRedo} onClick={s.redo}>
            <Redo2 />
          </IconButton>
          <IconButton
            label="Hold to see before"
            size="sm"
            disabled={!s.canPeek}
            data-active={s.peeking || undefined}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              s.peek(true);
            }}
            onPointerUp={() => s.peek(false)}
            onPointerCancel={() => s.peek(false)}
            onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && s.peek(true)}
            onKeyUp={() => s.peek(false)}
            onBlur={() => s.peeking && s.peek(false)}
            onContextMenu={(e) => e.preventDefault()}
            className="touch-none select-none data-active:bg-accent"
          >
            <Eye />
          </IconButton>
          <span aria-hidden className="mx-1 h-5 w-px bg-line max-sm:hidden" />
          <div className="hidden sm:block">
            <SegmentedControl<"light" | "both" | "dark">
              label="Mode shown"
              size="sm"
              iconOnly
              value={both ? "both" : dark ? "dark" : "light"}
              onValueChange={(v) => {
                onBoth(v === "both");
                if (v !== "both") onDark(v === "dark");
              }}
              options={[
                { value: "light", label: "Light", icon: <Sun /> },
                { value: "both", label: "Both, side by side", icon: <Columns2 /> },
                { value: "dark", label: "Dark", icon: <Moon /> },
              ]}
            />
          </div>
          <IconButton
            label={dark ? "Show in light" : "Show in dark"}
            size="sm"
            className="sm:hidden"
            onClick={() => onDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </IconButton>
          <Shortcuts />
          <span aria-hidden className="w-1" />
          <ExportMenu open={exporting} onOpenChange={onExporting} />
        </div>
      </div>

      <div className={cn("relative grid min-h-0 flex-1", both && "sm:grid-cols-2 sm:divide-x sm:divide-line")}>
        {both ? (
          <>
            <ThemeFrame key={`${scene}-light`} live theme={s.theme} mode="light" data-stage="light">
              {SCREENS[scene]}
            </ThemeFrame>
            <ThemeFrame
              key={`${scene}-dark`}
              live
              theme={s.theme}
              mode="dark"
              data-stage="dark"
              className="max-sm:hidden"
            >
              {SCREENS[scene]}
            </ThemeFrame>
          </>
        ) : (
          <ThemeFrame key={scene} live theme={s.theme} data-stage="one">
            {SCREENS[scene]}
          </ThemeFrame>
        )}
        {s.peeking && (
          <span className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background">
            Before
          </span>
        )}
        <NoticePill />
      </div>
    </section>
  );
}
