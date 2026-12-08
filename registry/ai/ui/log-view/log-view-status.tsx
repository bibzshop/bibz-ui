"use client";

/**
 * The status bar under a LogView: what runs (a label with a state dot), where (a path with its last
 * segment emphasised, a branch), and for how long (an elapsed clock that alone re-renders each
 * second). Copied from Maestro (`apps/web/src/features/terminals/status-bar.tsx`,
 * `lib/elapsed-text.tsx`), detached from its terminal contract, portals and i18n.
 *
 * Parts: LogViewStatusBar, LogViewStatusItem (`icon`), LogViewStatusState (`state`: running | done |
 * error | idle), LogViewStatusPath (`path`), LogViewElapsed (`since`, `running`, `until`).
 */
import type * as React from "react";
import { useEffect, useState } from "react";

import { cn } from "@/registry/core/lib/utils";

function LogViewStatusBar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="log-view-status-bar"
      className={cn(
        "flex min-w-0 items-center gap-3 border-line border-t bg-muted/40 px-3 py-1 font-mono text-muted-foreground text-xs [&>[data-end]]:ml-auto",
        className,
      )}
      {...props}
    />
  );
}

function LogViewStatusItem({
  icon,
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & { icon?: React.ReactNode }) {
  return (
    <span
      data-slot="log-view-status-item"
      className={cn("flex min-w-0 items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0", className)}
      {...props}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

export type LogViewState = "running" | "done" | "error" | "idle";

const DOT: Record<LogViewState, string> = {
  running: "bg-success animate-pulse motion-reduced:animate-none",
  done: "bg-muted-foreground",
  error: "bg-destructive",
  idle: "bg-line-strong",
};

/** A dot in the state's tone and a label. */
function LogViewStatusState({
  state,
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & { state: LogViewState }) {
  return (
    <span
      data-slot="log-view-status-state"
      data-state={state}
      className={cn("flex min-w-0 items-center gap-1.5", state === "error" && "text-destructive", className)}
      {...props}
    >
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", DOT[state])} />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** A path, its last segment in the foreground; the start is cut first when space runs out. */
function LogViewStatusPath({
  path,
  icon,
  className,
  ...props
}: React.ComponentProps<"span"> & { path: string; icon?: React.ReactNode }) {
  const cut = path.replace(/\/$/, "").lastIndexOf("/");
  const head = cut < 0 ? "" : path.slice(0, cut + 1);
  const tail = cut < 0 ? path : path.slice(cut + 1);
  return (
    <span
      data-slot="log-view-status-path"
      title={path}
      className={cn("flex min-w-0 items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0", className)}
      {...props}
    >
      {icon}
      <span className="flex min-w-0">
        {/* Right-to-left so the start is cut first; the marks keep the path itself left to right. */}
        <span className="truncate [direction:rtl]">{head ? `\u200e${head}\u200e` : ""}</span>
        <span className="shrink-0 text-foreground">{tail}</span>
      </span>
    </span>
  );
}

function useNow(active: boolean, intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [active, intervalMs]);
  return now;
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
}

/** Time since `since`; ticks each second while `running`, stops at `until`. */
function LogViewElapsed({
  since,
  until,
  running = true,
  className,
  ...props
}: React.ComponentProps<"time"> & { since: Date | number; until?: Date | number; running?: boolean }) {
  const now = useNow(running && until === undefined);
  const start = typeof since === "number" ? since : since.getTime();
  const end = until === undefined ? now : typeof until === "number" ? until : until.getTime();
  const seconds = (end - start) / 1000;
  return (
    <time
      data-slot="log-view-elapsed"
      dateTime={`PT${Math.max(0, Math.floor(seconds))}S`}
      className={cn("shrink-0 tabular-nums", className)}
      {...props}
    >
      {formatElapsed(seconds)}
    </time>
  );
}

export { LogViewElapsed, LogViewStatusBar, LogViewStatusItem, LogViewStatusPath, LogViewStatusState };
