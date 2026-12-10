/**
 * The Theme Studio's live preview canvas: a scoped or live-synced stage with
 * Desktop / Tablet / Mobile viewport frames and four interactive Bibz UI scenes
 * (Dashboard, AI & Agents, Components, Surfaces & Type).
 */
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import type { FontId } from "@/registry/core/lib/fonts";
import {
  Bot,
  LayoutDashboard,
  LayoutGrid,
  Monitor,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
} from "@/registry/core/lib/icons";
import { applyTheme, resolveThemeEffect, type Theme, useTheme } from "@/registry/core/lib/theme";
import { SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { loadFont } from "./fonts";
import { AiAgentsScene, ComponentsScene, DashboardScene, SurfacesScene } from "./theme-builder/preview-scenes";
import type { PreviewScene, PreviewViewport } from "./theme-builder/theme-utils";

const VIEWPORT_WIDTH: Record<PreviewViewport, string> = {
  desktop: "max-w-full",
  tablet: "max-w-[768px]",
  mobile: "max-w-[390px]",
};

const VIEWPORT_META: Record<PreviewViewport, string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "390px",
};

export interface ThemePreviewProps {
  /** Optional draft theme to scope onto the preview canvas independently of the site. */
  readonly theme?: Theme;
  /** Whether the preview is scoped (draft mode) rather than synced directly to <html>. */
  readonly scoped?: boolean;
  readonly className?: string;
}

export function ThemePreview({ theme: themeProp, scoped = false, className }: ThemePreviewProps = {}) {
  const { theme: siteTheme } = useTheme();
  const activeTheme = themeProp ?? siteTheme;
  const [scene, setScene] = useState<PreviewScene>("dashboard");
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const scopeRef = useRef<HTMLDivElement>(null);

  // When running in scoped draft mode, apply the draft theme directly to the preview subtree and load its fonts.
  useEffect(() => {
    const el = scopeRef.current;
    if (!el) return;
    if (!scoped) {
      el.removeAttribute("data-skin");
      el.removeAttribute("data-palette");
      el.removeAttribute("data-effect");
      el.removeAttribute("data-motion");
      el.classList.remove("dark");
      el.style.cssText = "";
      return;
    }
    applyTheme(el, activeTheme);
    for (const fontChoice of [activeTheme.fonts.body, activeTheme.fonts.display, activeTheme.fonts.code]) {
      if (fontChoice !== "style") void loadFont(fontChoice as FontId);
    }
  }, [scoped, activeTheme]);

  const resolvedEffect = resolveThemeEffect(activeTheme);
  const skinName = SKINS.find((s) => s.id === activeTheme.skin)?.name ?? activeTheme.skin;

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      {/* Preview Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-background px-3 py-2.5 sm:px-4">
        <SegmentedControl<PreviewScene>
          label="Preview scene"
          size="sm"
          value={scene}
          onValueChange={setScene}
          options={[
            { value: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-3.5" /> },
            { value: "ai", label: "AI & Agents", icon: <Bot className="size-3.5" /> },
            { value: "components", label: "Components", icon: <SlidersHorizontal className="size-3.5" /> },
            { value: "surfaces", label: "Surfaces", icon: <LayoutGrid className="size-3.5" /> },
          ]}
        />

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 font-mono text-[11px] text-muted-foreground xl:flex">
            <span>{skinName}</span>
            {resolvedEffect !== "none" && (
              <Badge variant="soft" size="sm" className="font-mono">
                <Sparkles className="size-2.5" /> {resolvedEffect}
              </Badge>
            )}
            <span className="text-muted-foreground/70">{VIEWPORT_META[viewport]}</span>
          </div>

          <SegmentedControl<PreviewViewport>
            label="Viewport size"
            size="sm"
            iconOnly
            value={viewport}
            onValueChange={setViewport}
            options={[
              { value: "desktop", label: "Desktop viewport (100%)", icon: <Monitor className="size-3.5" /> },
              { value: "tablet", label: "Tablet viewport (768px)", icon: <Tablet className="size-3.5" /> },
              { value: "mobile", label: "Mobile viewport (390px)", icon: <Smartphone className="size-3.5" /> },
            ]}
          />
        </div>
      </div>

      {/* Preview Stage */}
      <div className="relative flex-1 overflow-x-auto bg-surface-sunken p-3 sm:p-5">
        <div
          ref={scopeRef}
          className={cn(
            "@container mx-auto w-full rounded-(--card-radius) border border-line bg-background p-4 text-foreground shadow-(--card-shadow) transition-[max-width] duration-base ease-standard sm:p-6",
            VIEWPORT_WIDTH[viewport],
          )}
        >
          {/* Scoped banner when previewing a draft theme */}
          {scoped && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary/8 px-3 py-1.5 text-xs text-foreground">
              <span>
                <strong className="font-medium">Draft preview</strong> — changes are isolated to this canvas until you
                apply them to the site.
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {activeTheme.skin} · {activeTheme.palette} · {resolvedEffect}
              </span>
            </div>
          )}

          {scene === "dashboard" && <DashboardScene />}
          {scene === "ai" && <AiAgentsScene />}
          {scene === "components" && <ComponentsScene />}
          {scene === "surfaces" && <SurfacesScene theme={activeTheme} />}
        </div>
      </div>
    </div>
  );
}
