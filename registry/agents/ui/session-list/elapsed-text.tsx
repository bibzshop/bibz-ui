/**
 * ElapsedText — a live "time since" leaf: it owns its one-second clock, so
 * the parent does not re-render on every tick. `useTicker` is that clock: it
 * pauses while the page is hidden and catches up on return. Copied from
 * Maestro (`apps/web/src/lib/elapsed-text.tsx`, `use-ticker.ts`), Leo's own code.
 *
 *   <ElapsedText active={running} format={(now) => formatElapsed(now - startedAt)} />
 */
import * as React from "react";

/** `Date.now()`, refreshed every `intervalMs` while `enabled` and the page is visible. */
export function useTicker(intervalMs: number, enabled = true): number {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!enabled) return;
    setNow(Date.now());
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (timer !== undefined) return;
      setNow(Date.now());
      timer = setInterval(() => setNow(Date.now()), intervalMs);
    };
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
    };
  }, [intervalMs, enabled]);
  return now;
}

/** 42s, 3m 05s, 1h 12m, 2d 4h. */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${String(m % 60).padStart(2, "0")}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

export function ElapsedText({
  active,
  format,
  intervalMs = 1_000,
}: {
  /** False: rendered once, no clock. */
  active: boolean;
  format: (now: number) => string;
  intervalMs?: number;
}) {
  const now = useTicker(intervalMs, active);
  return <>{format(now)}</>;
}
