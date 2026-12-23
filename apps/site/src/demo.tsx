/** Showing a registry demo: the error boundary and the framed preview (the miniature: `tile.tsx`). */
import { Component, type ComponentType, type ErrorInfo, type ReactNode, useEffect, useState } from "react";
import { cn } from "@/registry/core/lib/utils";
import type { DemoModule } from "./catalog";

export class DemoBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }
  override render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="text-sm text-destructive">This demo failed to render: {this.state.error.message}</div>
        )
      );
    }
    return this.props.children;
  }
}

export function useAsync<T>(load: (() => Promise<T> | undefined) | undefined, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    setValue(undefined);
    let live = true;
    load?.()?.then(
      (v) => live && setValue(v),
      (error: unknown) => console.error(error),
    );
    return () => {
      live = false;
    };
  }, deps);
  return value;
}

/** A faint dot grid under a staged demo: the component reads as an object set on a table. */
const STAGE_DOTS = {
  backgroundImage:
    "radial-gradient(circle at center, color-mix(in oklab, var(--foreground) 16%, transparent) 0 1px, transparent 1.5px)",
  backgroundSize: "16px 16px",
  maskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, black 30%, transparent 100%)",
} as const;

export function Preview({
  Demo,
  layout,
  stage = false,
  className,
}: {
  Demo: ComponentType;
  layout?: DemoModule["layout"];
  /** The hero of a component page: a taller frame, more air, a dot grid behind the demo. */
  stage?: boolean;
  className?: string;
}) {
  const full = layout === "fullscreen";
  const padded = layout === "padded";
  return (
    <div
      data-slot="preview"
      className={cn(
        "relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-page surface-page",
        full && (stage ? "h-[clamp(26rem,68svh,44rem)]" : "h-[34rem]"),
        className,
      )}
    >
      {stage && !full && (
        <div aria-hidden data-stage-dots className="pointer-events-none absolute inset-0 -z-10" style={STAGE_DOTS} />
      )}
      <div
        data-slot="preview-scroll"
        data-enter={stage ? "" : undefined}
        className={cn(
          "relative w-full overflow-auto",
          full ? "h-full" : stage ? "min-h-[clamp(20rem,46svh,30rem)] p-4 sm:p-10" : "min-h-56 p-4 sm:p-8",
          !full && !padded && "flex",
        )}
      >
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
    </div>
  );
}
