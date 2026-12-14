/** Showing a registry demo: the error boundary, the framed preview and the live miniature. */
import { Component, type ComponentType, type ErrorInfo, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/registry/core/lib/utils";
import { type DemoModule, type Entry, loadDemo } from "./catalog";
import { enqueueMount, useInView } from "./hooks";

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
    void load?.()?.then((v) => live && setValue(v));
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
        full && (stage ? "h-[clamp(26rem,72svh,46rem)]" : "h-[34rem]"),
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
          full ? "h-full" : stage ? "min-h-[clamp(20rem,52svh,36rem)] p-4 sm:p-10" : "min-h-56 p-4 sm:p-8",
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

const modules = new Map<string, DemoModule>();

function MiniatureFallback({ name }: { name: string }) {
  return (
    <div
      className="absolute inset-0 grid place-items-center"
      style={{
        backgroundImage:
          "radial-gradient(circle at center, color-mix(in oklab, var(--foreground) 14%, transparent) 0 1px, transparent 1.4px)",
        backgroundSize: "10px 10px",
      }}
    >
      <span className="bg-surface-page px-2 py-0.5 font-mono text-xs text-muted-foreground">{name}</span>
    </div>
  );
}

/**
 * The default demo of an item, live, at a reduced scale and out of reach of
 * the pointer and the keyboard. It mounts when it comes near the viewport (one
 * per idle slot) and unmounts when it leaves, so a page of 170 tiles only ever
 * runs the few on screen.
 */
export function Miniature({ item, className }: { item: Entry; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, "240px");
  const [mod, setMod] = useState<DemoModule | undefined>(() => modules.get(item.name));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!near || !item.hasDemo) {
      setMounted(false);
      return;
    }
    let live = true;
    const cancel = enqueueMount(() => {
      const cached = modules.get(item.name);
      if (cached) {
        setMod(cached);
        setMounted(true);
        return;
      }
      void loadDemo(item)?.then((m) => {
        modules.set(item.name, m);
        if (!live) return;
        setMod(m);
        setMounted(true);
      });
    });
    return () => {
      live = false;
      cancel();
    };
  }, [near, item]);

  const Demo = mod?.default;
  const full = mod?.layout === "fullscreen";
  return (
    <div ref={ref} aria-hidden className={cn("relative overflow-hidden bg-surface-page surface-page", className)}>
      {mounted && Demo ? (
        <div
          inert
          className={cn(
            "pointer-events-none absolute top-0 left-0 origin-top-left select-none",
            full ? "size-[250%] scale-[0.4]" : "flex size-[133.34%] scale-75 items-center justify-center p-6",
            mod?.layout === "padded" && "items-start",
          )}
        >
          <DemoBoundary fallback={<MiniatureFallback name={item.name} />}>
            <Demo />
          </DemoBoundary>
        </div>
      ) : (
        <MiniatureFallback name={item.name} />
      )}
    </div>
  );
}
