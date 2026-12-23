"use client";
/**
 * RefineFrame — the frame of a picture being made. While it waits, the frame is an
 * empty bed of dots; while it is generated, the picture stirs in it as coarse marks;
 * as `progress` goes up they grow into the picture. Nothing around it moves.
 *
 *   <RefineFrame status="generating" progress={40}>
 *     <img src={url} alt="A lake at dawn" />
 *   </RefineFrame>
 *
 * The marks are the page's own (dots, cells, lines…). Media that is not an `<img>`
 * (a video, an SVG), or that may not be read, waits behind frosted glass instead.
 *
 * Props: `status` ("queued" | "generating" | "refining" | "complete" | "failed"),
 * `progress` (0–100), `label`, `hideAfter` (ms before the last word leaves, 0 keeps
 * it), `sweep` (a light passes while it refines), `onRetry`, `aspectRatio`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { type RenderId, renderCell } from "@/registry/core/lib/engine/render";
import { AlertCircle, Check, RotateCcw } from "@/registry/core/lib/icons";
import { useRender } from "@/registry/core/lib/live-theme";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { createDevelop, type Develop, type DevelopKind } from "@/registry/motion/lib/develop";
import { useReducedMotion } from "@/registry/motion/lib/view";

export type RefineFrameStatus = "queued" | "generating" | "refining" | "complete" | "failed";

export interface RefineFrameProps extends React.ComponentProps<"div"> {
  status: RefineFrameStatus;
  progress?: number;
  label?: string;
  hideAfter?: number;
  sweep?: boolean;
  onRetry?: () => void;
  aspectRatio?: string;
}

const DEFAULT_LABELS: Record<RefineFrameStatus, string> = {
  queued: "Queued",
  generating: "Generating",
  refining: "Refining details",
  complete: "Ready",
  failed: "Generation failed",
};

const MARKS: Record<RenderId, DevelopKind> = {
  plain: "dots",
  dot: "dots",
  halftone: "dots",
  pixel: "cells",
  dither: "cells",
  lines: "lines",
  noise: "film",
};

/** The empty bed, on the same grid as the marks that will grow on it. */
const BED: React.CSSProperties = {
  backgroundImage: "radial-gradient(circle, var(--line-strong) 1px, transparent 1.5px)",
  backgroundSize: "12px 12px",
};

const settle = (t: number) => 1 - (1 - t) ** 2;

function clampProgress(progress: number | undefined): number | undefined {
  if (progress === undefined || !Number.isFinite(progress)) return undefined;
  return Math.max(0, Math.min(100, Math.round(progress)));
}

/** How much of the picture is there. It stays a sketch until it is said to be refined. */
function drawnShare(status: RefineFrameStatus, progress: number | undefined): number {
  if (status === "complete") return 1;
  if (status === "refining") return 0.25 + 0.5 * ((progress ?? 60) / 100);
  if (status === "generating") return 0.36 * ((progress ?? 30) / 100);
  return 0;
}

export function RefineFrame({
  status,
  progress,
  label,
  hideAfter = 2200,
  sweep = true,
  onRetry,
  aspectRatio = "16 / 9",
  className,
  style,
  children,
  ref: outerRef,
  ...props
}: RefineFrameProps) {
  const m = useMotionPreset();
  const ref = React.useRef<HTMLDivElement>(null);
  const mediaRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const develop = React.useRef<Develop | null>(null);
  React.useImperativeHandle(outerRef, () => ref.current as HTMLDivElement);
  const reduced = useReducedMotion(ref);
  const render = useRender();
  const pct = clampProgress(progress);
  const displayLabel = label ?? DEFAULT_LABELS[status];
  const working = status === "generating" || status === "refining";
  const share = drawnShare(status, pct);

  const [labelled, setLabelled] = React.useState(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another label shows again too.
  React.useEffect(() => {
    setLabelled(true);
    if (status !== "complete" || hideAfter <= 0) return;
    const timer = setTimeout(() => setLabelled(false), hideAfter);
    return () => clearTimeout(timer);
  }, [status, hideAfter, displayLabel]);

  /** `marks`: the canvas holds the picture. `there`: the media itself. `veiled`: no canvas for this one. */
  const [stage, setStage] = React.useState<"marks" | "there" | "veiled">(status === "complete" ? "there" : "veiled");
  const [src, setSrc] = React.useState<string>();
  // The media may come late, or change: a generation often starts without its picture.
  React.useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    const read = () => {
      const img = media.querySelector("img");
      setSrc(img?.currentSrc || img?.getAttribute("src") || undefined);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(media, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset"] });
    return () => observer.disconnect();
  }, []);

  // A picture that is simply there needs no canvas.
  const [needed, setNeeded] = React.useState(status !== "complete");
  if (!needed && status !== "complete") setNeeded(true);
  const target = React.useRef({ share, status });
  target.current = { share, status };

  React.useEffect(() => {
    const host = ref.current;
    const canvas = canvasRef.current;
    if (!needed || reduced || !src || !host || !canvas) return;
    const kind = MARKS[render];
    const made = createDevelop({
      host,
      canvas,
      src,
      kind,
      cell: render === "plain" || render === "noise" ? 12 : renderCell(render) * 2,
      turn: render === "halftone" ? Math.PI / 4 : 0,
      veil: true,
      from: target.current.status === "complete" ? 0 : target.current.share,
      onReady: () => {
        develop.current = made;
        setStage("marks");
      },
      onRefused: () => setStage(target.current.status === "complete" ? "there" : "veiled"),
    });
    return () => {
      develop.current = null;
      made.dispose();
      setStage(target.current.status === "complete" ? "there" : "veiled");
    };
  }, [needed, reduced, src, render]);

  React.useEffect(() => {
    const made = develop.current;
    if (stage === "veiled" || !made) {
      if (stage !== "marks") setStage(status === "complete" ? "there" : "veiled");
      return;
    }
    if (status !== "complete") setStage("marks");
    made.breathe(working ? 1 : 0);
    made.to(share, status === "complete" ? 900 : 700, settle, () => {
      if (status === "complete") setStage("there");
    });
  }, [stage, status, share, working]);

  const veiled = stage === "veiled";
  return (
    <div
      ref={ref}
      data-slot="refine-frame"
      data-status={status}
      aria-busy={status === "queued" || working}
      style={{ aspectRatio, ...style }}
      className={cn("relative isolate w-full overflow-hidden rounded-(--card-radius) bg-surface-sunken", className)}
      {...props}
    >
      <div aria-hidden className="absolute inset-0" style={BED} />

      {/* Always in the page, so that nothing moves between two stages. */}
      <div
        ref={mediaRef}
        data-slot="refine-frame-media"
        className={cn(
          "absolute inset-0 size-full motion-safe:transition-opacity motion-safe:duration-slow [&>img]:size-full [&>img]:object-cover [&>svg]:size-full [&>video]:size-full [&>video]:object-cover",
          stage === "there" ? "opacity-100" : veiled && working ? "opacity-70" : "opacity-0",
          // The canvas already shows this very picture: a fade would show the bed through.
          stage === "there" && !reduced && develop.current && "transition-none!",
        )}
      >
        {children}
      </div>
      {veiled ? (
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 bg-surface-sunken/40 backdrop-blur-xl motion-safe:transition-opacity motion-safe:duration-slow",
            !working && "opacity-0",
          )}
        />
      ) : null}
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 block max-w-none motion-safe:transition-opacity motion-safe:duration-slow",
          stage === "there" && "transition-none!",
          stage !== "marks" || status === "queued" ? "opacity-0" : status === "failed" ? "opacity-15" : "opacity-100",
        )}
      />
      {status === "refining" && sweep && !reduced ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-overlay">
          <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent from-35% via-surface-raised/70 to-transparent to-65%" />
        </div>
      ) : null}

      {/* A hairline drawn on the picture: a light one keeps its edge on a light page. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-foreground/10 ring-inset"
      />

      <AnimatePresence initial={false} mode="popLayout">
        {status === "failed" ? (
          <motion.div
            key="failed"
            data-slot="refine-frame-failed"
            role="alert"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: m.transition.exit }}
            transition={m.transition.base}
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center"
          >
            <p className="flex max-w-xs items-center gap-2 text-sm text-foreground">
              <AlertCircle className="size-4 shrink-0 text-destructive" aria-hidden />
              {displayLabel}
            </p>
            {onRetry ? (
              <Button size="sm" variant="outline" onClick={onRetry}>
                <RotateCcw aria-hidden />
                Retry
              </Button>
            ) : null}
          </motion.div>
        ) : labelled ? (
          <motion.div
            key="status"
            data-slot="refine-frame-status"
            initial={{ opacity: 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 4, transition: m.transition.exit }}
            transition={m.transition.base}
            className="pointer-events-none absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2 overflow-hidden rounded-pill bg-surface-overlay px-3 py-1.5 text-xs text-foreground shadow-(--overlay-shadow) ring-1 ring-line"
          >
            {status === "complete" ? <Check className="-ml-0.5 size-3.5 shrink-0 text-success" aria-hidden /> : null}
            <span className="truncate">{displayLabel}</span>
            {working && pct !== undefined ? (
              <span
                role="progressbar"
                aria-label={displayLabel}
                aria-valuenow={pct}
                className="w-[4ch] text-right text-muted-foreground tabular-nums"
              >
                {pct}%
              </span>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
