/**
 * Responsive viewport frame for component and lab previews:
 * - `"full"` renders inline (zero overhead).
 * - `"tablet"` (768 px) and `"phone"` (375 px) mount a real same-origin `<iframe>`
 *   pointed at `/preview/:name` so viewport media queries, `useIsMobile()`, portals,
 *   and scrolling match an actual mobile or tablet browser.
 */
import { type ReactNode, useCallback, useEffect, useRef } from "react";
import { ArrowUpRight, Smartphone, Tablet } from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import type { EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";
import type { PreviewSyncPayload } from "./pages/preview";

export const VIEWPORT_WIDTHS = { full: undefined, tablet: 768, phone: 375 } as const;
export type ViewportWidth = keyof typeof VIEWPORT_WIDTHS;

export function ViewportFrame({
  name,
  width,
  theme,
  run = 0,
  glassBackdrop = false,
  backdrop = "none",
  backdropIntensity = 0.75,
  trame = "dot",
  children,
  className,
}: {
  name: string;
  width: ViewportWidth;
  theme: Theme;
  run?: number;
  glassBackdrop?: boolean;
  backdrop?: EffectSurfaceKind;
  backdropIntensity?: number;
  trame?: "dot" | "block" | "led" | "ascii";
  children: ReactNode;
  className?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const payloadRef = useRef<PreviewSyncPayload>({
    theme,
    glassBackdrop,
    backdrop,
    backdropIntensity,
    trame,
  });
  payloadRef.current = { theme, glassBackdrop, backdrop, backdropIntensity, trame };

  const pushState = useCallback(() => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage({ type: "bibz-preview-state", payload: payloadRef.current }, window.location.origin);
  }, []);

  useEffect(() => {
    if (width === "full") return;
    pushState();
  }, [width, theme, glassBackdrop, backdrop, backdropIntensity, trame, pushState]);

  useEffect(() => {
    if (width === "full") return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string } | null;
      if (data?.type === "bibz-preview-ready" && event.source === iframeRef.current?.contentWindow) {
        pushState();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [width, pushState]);

  if (width === "full") {
    return <>{children}</>;
  }

  const px = VIEWPORT_WIDTHS[width];
  const src = `/preview/${encodeURIComponent(name)}?run=${run}`;

  return (
    <div
      data-slot="viewport-frame"
      data-viewport={width}
      className={cn(
        "w-full overflow-x-auto rounded-(--card-radius) border border-line bg-surface-sunken/70 p-2 sm:p-4",
        className,
      )}
    >
      <div
        className="mx-auto flex flex-col overflow-hidden rounded-(--card-radius) border border-line-strong bg-background shadow-(--card-shadow)"
        style={{ width: px }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-raised px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            {width === "phone" ? <Smartphone className="size-3.5" /> : <Tablet className="size-3.5" />}
            <span>{width === "phone" ? "Phone" : "Tablet"}</span>
            <span className="text-foreground">{px}px</span>
          </span>
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            title="Open standalone preview in a new tab"
          >
            <span>Open</span>
            <ArrowUpRight className="size-3" />
          </a>
        </div>
        <iframe
          ref={iframeRef}
          key={`${name}-${run}`}
          src={src}
          onLoad={pushState}
          title={`${name} preview (${px}px)`}
          className={cn(
            "block w-full border-0 bg-surface-page",
            width === "phone" ? "h-[min(42rem,76svh)]" : "h-[min(46rem,78svh)]",
          )}
        />
      </div>
    </div>
  );
}
