/**
 * Standalone demo route rendered inside `<ViewportFrame>` for authentic tablet (768 px)
 * and phone (375 px) previews. Because it lives in its own browsing context, Tailwind
 * viewport breakpoints (`sm:`, `md:`, `lg:`), `useIsMobile()`, `matchMedia`, portals and
 * native document scrolling behave identically to a real device.
 */
import { useEffect, useLayoutEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import type { FontId } from "@/registry/core/lib/fonts";
import { setIconAppearance } from "@/registry/core/lib/icons";
import { applyTheme, type Theme, useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { EffectSurface, type EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";
import { entry, loadDemo, type PrimitivesId } from "../catalog";
import { DemoBoundary, useAsync } from "../demo";
import { loadFont } from "../fonts";
import { primitives } from "../stores";

const STAGE_DOTS = {
  backgroundImage:
    "radial-gradient(circle at center, color-mix(in oklab, var(--foreground) 16%, transparent) 0 1px, transparent 1.5px)",
  backgroundSize: "16px 16px",
  maskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, black 30%, transparent 100%)",
} as const;

const GLASS_STAGE_SURFACE = {
  backgroundImage:
    "radial-gradient(72% 54% at 50% 0%, color-mix(in oklab, var(--foreground) 6%, transparent), transparent 72%)",
} as const;

export interface PreviewSyncPayload {
  readonly theme: Theme;
  readonly glassBackdrop?: boolean;
  readonly backdrop?: EffectSurfaceKind;
  readonly backdropIntensity?: number;
  /** The library the demo runs on; the one chosen on the site by default. */
  readonly primitives?: PrimitivesId;
  readonly trame?: "dot" | "block" | "led" | "ascii";
}

export function PreviewPage() {
  const { name = "" } = useParams();
  const [params] = useSearchParams();
  const item = entry(name);
  const { theme: fallbackTheme } = useTheme();
  const [synced, setSynced] = useState<PreviewSyncPayload | null>(null);
  const chosen = primitives.use();
  const lib = synced?.primitives ?? chosen;
  const demo = useAsync(() => (item ? loadDemo(item, lib) : undefined), [name, lib]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; payload?: PreviewSyncPayload } | null;
      if (data?.type === "bibz-preview-state" && data.payload) {
        setSynced(data.payload);
      }
    };
    window.addEventListener("message", onMessage);
    if (window.parent !== window) {
      window.parent.postMessage({ type: "bibz-preview-ready", name }, window.location.origin);
    }
    return () => window.removeEventListener("message", onMessage);
  }, [name]);

  const activeTheme = synced?.theme ?? fallbackTheme;

  // Apply the synced preview theme directly to <html> without touching localStorage.
  useLayoutEffect(() => {
    applyTheme(document.documentElement, activeTheme);
    void setIconAppearance(activeTheme.icons.set, activeTheme.icons.stroke, activeTheme.icons.duotone);
  }, [activeTheme]);

  useEffect(() => {
    const { body, display, code } = activeTheme.fonts;
    for (const id of [body, display, code]) {
      if (id !== "style") void loadFont(id as FontId);
    }
  }, [activeTheme.fonts]);

  // Opened full screen from the site, Escape goes back to it, unless the demo used the key.
  useEffect(() => {
    if (window.parent === window) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented)
        window.parent.postMessage({ type: "bibz-preview-escape" }, window.location.origin);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useLayoutEffect(() => {
    document.title = `${item?.title ?? name} · Bibz UI`;
  }, [item, name]);

  if (!item) return <p className="p-6 text-sm text-muted-foreground">No component by the name of “{name}”.</p>;

  const runKey = params.get("run") ?? "0";
  const glassBackdrop = synced?.glassBackdrop ?? false;
  const backdrop = synced?.backdrop ?? "none";
  const backdropIntensity = synced?.backdropIntensity ?? 0.75;
  const trame = synced?.trame ?? "dot";
  const showTrame = backdrop === "dither" || backdrop === "ascii";
  const isCanvasBackdrop =
    backdrop === "dither" || backdrop === "grainient" || backdrop === "mesh-gradient" || backdrop === "ascii";

  const Demo = demo?.default;
  const full = demo?.layout === "fullscreen";
  const padded = demo?.layout === "padded";

  const stageContent = Demo ? (
    <div
      key={runKey}
      data-enter
      // A full-screen demo gets a real height, so that its own `h-full` resolves; longer, it scrolls.
      className={cn("relative isolate w-full", full ? "h-dvh" : "min-h-dvh p-4", !full && !padded && "flex")}
    >
      {!full && backdrop === "none" && !glassBackdrop && (
        <div aria-hidden data-stage-dots className="pointer-events-none fixed inset-0 -z-10" style={STAGE_DOTS} />
      )}
      {full || padded ? (
        <DemoBoundary>
          <Demo />
        </DemoBoundary>
      ) : (
        <div className="m-auto flex min-w-full justify-center">
          <DemoBoundary>
            <Demo />
          </DemoBoundary>
        </div>
      )}
    </div>
  ) : item.hasDemo ? (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="h-48 w-full animate-pulse rounded-(--card-radius) bg-muted" />
    </div>
  ) : (
    <p className="p-6 text-sm text-muted-foreground">No demo yet for this item.</p>
  );

  if (backdrop !== "none") {
    if (isCanvasBackdrop) {
      return (
        <div className="relative isolate min-h-dvh w-full bg-surface-page text-foreground surface-page">
          <EffectSurface
            aria-hidden="true"
            effect={backdrop}
            gain={activeTheme.texture}
            opacity={backdropIntensity}
            active
            interactive={false}
            data-pattern={showTrame ? trame : undefined}
            className="pointer-events-none fixed inset-0"
          />
          <div className="relative z-10">{stageContent}</div>
        </div>
      );
    }
    return (
      <EffectSurface
        effect={backdrop}
        gain={activeTheme.texture}
        opacity={backdropIntensity}
        active
        className="min-h-dvh w-full bg-surface-page text-foreground surface-page"
      >
        {stageContent}
      </EffectSurface>
    );
  }

  if (glassBackdrop) {
    return (
      <div className="relative isolate min-h-dvh w-full bg-surface-sunken/70 text-foreground">
        <div aria-hidden className="pointer-events-none fixed inset-0" style={GLASS_STAGE_SURFACE} />
        <div className="relative z-10">{stageContent}</div>
      </div>
    );
  }

  return (
    <div data-preview-ground className="min-h-dvh w-full bg-surface-page text-foreground surface-page">
      {stageContent}
    </div>
  );
}
