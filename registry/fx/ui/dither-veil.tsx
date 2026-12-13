"use client";

/**
 * DitherVeil — an 8×8 Bayer-matrix optical privacy shield over sensitive
 * content (API keys, signing secrets, balances).
 *
 *   // Simple single-tag usage
 *   <DitherVeil value={secret}>{secret}</DitherVeil>
 *
 *   // Composable usage
 *   <DitherVeil value={secret} mode="hold" autoLockMs={8000}>
 *     <DitherVeilContent className="font-mono">{secret}</DitherVeilContent>
 *     <DitherVeilTrigger />
 *     <DitherVeilCopy />
 *   </DitherVeil>
 *
 * Features: animated or static 8×8 Bayer dot-dither shield in theme tokens,
 * click-to-toggle or hold-to-reveal, copy-while-veiled action, and an
 * auto-lock countdown with an edge-condensing progress indicator.
 */
import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Slot } from "@/registry/core/lib/slot";

import { Check, Copy, Eye, EyeOff } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { parseCssColor } from "@/registry/fx/lib/dither-kit/colors";
import { watchTheme } from "@/registry/fx/lib/dither-kit/theme-watch";
import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";

const BAYER_8 = new Uint8Array([
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
]);

export type DitherVeilMode = "toggle" | "hold";

interface DitherVeilContextValue {
  readonly revealed: boolean;
  readonly mode: DitherVeilMode;
  readonly value: string | undefined;
  readonly autoLockMs: number;
  readonly lockEpoch: number;
  readonly animated: boolean;
  readonly cellSize: number;
  readonly setRevealed: (next: boolean) => void;
  readonly toggle: () => void;
}

const DitherVeilContext = React.createContext<DitherVeilContextValue | null>(null);

function useDitherVeil(): DitherVeilContextValue {
  const ctx = React.useContext(DitherVeilContext);
  if (!ctx) {
    throw new Error("DitherVeil sub-components must be used within <DitherVeil>.");
  }
  return ctx;
}

function BayerVeilCanvas({ animated, cellSize }: { readonly animated: boolean; readonly cellSize: number }) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [painted, setPainted] = React.useState(false);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d", { alpha: true });
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const context = ctx;

    const pitch = Math.max(3, Math.round(cellSize));
    let reduced = prefersReducedMotion(canvas);
    let visible = true;
    let raf = 0;
    let lastTs = -Infinity;
    let width = 1;
    let height = 1;
    let dpr = 1;

    let inkRgb: readonly [number, number, number] = [140, 140, 150];
    let accentRgb: readonly [number, number, number] = [180, 140, 90];

    const readTokens = () => {
      const win = canvas.ownerDocument.defaultView;
      if (!win) return;
      const styles = win.getComputedStyle(canvas);
      const fg = parseCssColor(styles.getPropertyValue("--foreground"));
      const pr = parseCssColor(styles.getPropertyValue("--primary"));
      if (fg) inkRgb = [Math.round(fg[0] * 255), Math.round(fg[1] * 255), Math.round(fg[2] * 255)];
      if (pr) accentRgb = [Math.round(pr[0] * 255), Math.round(pr[1] * 255), Math.round(pr[2] * 255)];
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    };

    const render = (t: number) => {
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / pitch);
      const rows = Math.ceil(height / pitch);
      const phase = animated && !reduced ? t * 0.0014 : 0;

      for (let y = 0; y < rows; y += 1) {
        const bayerRow = (y & 7) << 3;
        const ny = y / Math.max(1, rows);
        for (let x = 0; x < cols; x += 1) {
          const nx = x / Math.max(1, cols);
          const threshold = (BAYER_8[bayerRow + (x & 7)] ?? 0) / 64;
          const wave =
            0.52 +
            Math.sin(nx * 5.2 + phase) * 0.16 +
            Math.cos(ny * 4.4 - phase * 0.8) * 0.14 +
            Math.sin((nx + ny) * 7.0 + phase * 1.2) * 0.1;

          const active = wave > threshold * 0.88;
          const accentHit = wave > threshold + 0.18;
          const [r, g, b] = accentHit ? accentRgb : inkRgb;
          const alpha = active ? (accentHit ? 0.82 : 0.42) : 0.14;
          const radius = active ? pitch * 0.34 : pitch * 0.2;

          context.fillStyle = `rgb(${r} ${g} ${b} / ${alpha})`;
          context.beginPath();
          context.arc(x * pitch + pitch * 0.5, y * pitch + pitch * 0.5, radius, 0, Math.PI * 2);
          context.fill();
        }
      }
    };

    const fps = 12;
    const frame = (ts: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (ts - lastTs >= 1000 / fps) {
        lastTs = ts;
        render(ts);
      }
      if (animated && !reduced && typeof window.requestAnimationFrame === "function") {
        raf = window.requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (raf || !animated || reduced || !visible || document.hidden) return;
      if (typeof window.requestAnimationFrame !== "function") return;
      raf = window.requestAnimationFrame(frame);
    };

    const stop = () => {
      if (!raf) return;
      if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(raf);
      raf = 0;
    };

    readTokens();
    resize();
    render(0);
    setPainted(true);
    start();

    const unwatchTheme = watchTheme(() => {
      readTokens();
      render(lastTs === -Infinity ? 0 : lastTs);
    });

    const unwatchMotion = watchReducedMotion(() => {
      reduced = prefersReducedMotion(canvas);
      if (reduced) {
        stop();
        render(0);
      } else {
        start();
      }
    });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        resize();
        render(lastTs === -Infinity ? 0 : lastTs);
      });
      ro.observe(canvas);
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) start();
        else stop();
      });
      io.observe(canvas);
    }

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      unwatchTheme();
      unwatchMotion();
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [animated, cellSize]);

  const pitch = Math.max(3, Math.round(cellSize));

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden bg-surface-raised/85 surface-raised backdrop-blur-sm"
    >
      {painted ? null : (
        <div
          data-fx-fallback="dither-veil"
          className="absolute inset-0 opacity-65"
          style={{
            backgroundImage: [
              "radial-gradient(circle at center, var(--foreground) 0 34%, transparent 38%)",
              "radial-gradient(circle at center, var(--primary) 0 28%, transparent 34%)",
            ].join(", "),
            backgroundSize: `${pitch}px ${pitch}px, ${pitch * 2}px ${pitch * 2}px`,
            backgroundPosition: `0 0, ${pitch / 2}px ${pitch / 2}px`,
          }}
        />
      )}
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export interface DitherVeilContentProps extends React.ComponentProps<"div"> {
  /** Allow clicking/holding directly on the veiled area to reveal. Default `true`. */
  readonly interactive?: boolean | undefined;
}

export function DitherVeilContent({
  interactive = true,
  className,
  children,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...props
}: DitherVeilContentProps) {
  const { revealed, mode, autoLockMs, lockEpoch, animated, cellSize, setRevealed, toggle } = useDitherVeil();
  const preset = useMotionPreset();

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    onClick?.(e);
    if (!interactive || mode !== "toggle") return;
    if (!revealed) toggle();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (!interactive || mode !== "hold") return;
    setRevealed(true);
  };

  const handlePointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerup") onPointerUp?.(e);
    else if (e.type === "pointerleave") onPointerLeave?.(e);
    else if (e.type === "pointercancel") onPointerCancel?.(e);
    if (!interactive || mode !== "hold") return;
    setRevealed(false);
  };

  return (
    <div
      data-slot="dither-veil-content"
      data-state={revealed ? "revealed" : "veiled"}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerRelease}
      onPointerLeave={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      className={cn(
        "relative flex min-w-0 flex-1 items-center overflow-hidden rounded-[calc(var(--card-radius)-2px)] px-3 py-2",
        !revealed && interactive && "cursor-pointer",
        className,
      )}
      {...props}
    >
      <div
        aria-hidden={!revealed}
        className={cn(
          "min-w-0 flex-1 truncate transition-opacity duration-base",
          revealed ? "select-all opacity-100" : "pointer-events-none select-none opacity-25 blur-[4px]",
        )}
      >
        {children}
      </div>

      <AnimatePresence initial={false}>
        {!revealed ? (
          <motion.div
            key="veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={preset.transition.fast}
            className="absolute inset-0"
          >
            <BayerVeilCanvas animated={animated} cellSize={cellSize} />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {revealed && mode === "toggle" && autoLockMs > 0 ? (
        <div
          aria-hidden
          data-slot="dither-veil-countdown"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-border/40"
        >
          <motion.div
            key={lockEpoch}
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: autoLockMs / 1000, ease: "linear" }}
            className="h-full w-full origin-center bg-primary/70"
          />
        </div>
      ) : null}
    </div>
  );
}

export interface DitherVeilTriggerProps extends React.ComponentProps<"button"> {
  readonly asChild?: boolean | undefined;
}

export function DitherVeilTrigger({
  asChild = false,
  className,
  children,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: DitherVeilTriggerProps) {
  const { revealed, mode, setRevealed, toggle } = useDitherVeil();
  const Comp = asChild ? Slot : "button";

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    onClick?.(e as React.MouseEvent<HTMLButtonElement>);
    if (mode === "toggle") toggle();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    onPointerDown?.(e as React.PointerEvent<HTMLButtonElement>);
    if (mode === "hold") setRevealed(true);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    const ev = e as React.PointerEvent<HTMLButtonElement>;
    if (e.type === "pointerup") onPointerUp?.(ev);
    else if (e.type === "pointerleave") onPointerLeave?.(ev);
    else if (e.type === "pointercancel") onPointerCancel?.(ev);
    if (mode === "hold") setRevealed(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e as React.KeyboardEvent<HTMLButtonElement>);
    if (mode === "hold" && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      setRevealed(true);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyUp?.(e as React.KeyboardEvent<HTMLButtonElement>);
    if (mode === "hold" && (e.key === " " || e.key === "Enter")) {
      setRevealed(false);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    onBlur?.(e as React.FocusEvent<HTMLButtonElement>);
    if (mode === "hold") setRevealed(false);
  };

  const defaultLabel =
    mode === "hold" ? (revealed ? "Release to veil" : "Hold to reveal") : revealed ? "Hide secret" : "Reveal secret";

  return (
    <Comp
      type={asChild ? undefined : "button"}
      data-slot="dither-veil-trigger"
      data-state={revealed ? "revealed" : "veiled"}
      aria-pressed={revealed}
      aria-label={props["aria-label"] ?? defaultLabel}
      title={props.title ?? defaultLabel}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={handleBlur}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-(--button-radius) text-muted-foreground transition-colors press outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    >
      {children ?? (revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />)}
    </Comp>
  );
}

export interface DitherVeilCopyProps extends React.ComponentProps<"button"> {
  /** Override the secret value copied to the clipboard. Defaults to the root `value`. */
  readonly value?: string | undefined;
  /** How long the confirmation check icon stays visible, ms. Default `1800`. */
  readonly copiedDurationMs?: number | undefined;
  /** Called after the value has been written to the clipboard. */
  readonly onCopied?: ((value: string) => void) | undefined;
  readonly asChild?: boolean | undefined;
}

export function DitherVeilCopy({
  value: valueProp,
  copiedDurationMs = 1800,
  onCopied,
  asChild = false,
  className,
  children,
  onClick,
  ...props
}: DitherVeilCopyProps) {
  const ctx = useDitherVeil();
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetValue = valueProp ?? ctx.value;

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    onClick?.(e as React.MouseEvent<HTMLButtonElement>);
    if (!targetValue) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(targetValue).catch(() => {});
    }
    setCopied(true);
    onCopied?.(targetValue);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), copiedDurationMs);
  };

  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type={asChild ? undefined : "button"}
      data-slot="dither-veil-copy"
      data-copied={copied ? "true" : "false"}
      disabled={props.disabled ?? !targetValue}
      aria-label={props["aria-label"] ?? (copied ? "Copied" : "Copy secret")}
      title={props.title ?? (copied ? "Copied" : "Copy while veiled")}
      onClick={handleClick}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-(--button-radius) text-muted-foreground transition-colors press outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40",
        copied && "text-success",
        className,
      )}
      {...props}
    >
      {children ?? (copied ? <Check className="size-4" /> : <Copy className="size-4" />)}
    </Comp>
  );
}

const COMPOSABLE_PARTS = new Set<unknown>([DitherVeilContent, DitherVeilTrigger, DitherVeilCopy]);

function hasComposableChild(children: React.ReactNode, depth = 0): boolean {
  if (depth > 3) return false;
  let found = false;
  React.Children.forEach(children, (child) => {
    if (found || !React.isValidElement(child)) return;
    if (COMPOSABLE_PARTS.has(child.type)) {
      found = true;
      return;
    }
    const nested = (child.props as { children?: React.ReactNode } | null)?.children;
    if (nested && hasComposableChild(nested, depth + 1)) {
      found = true;
    }
  });
  return found;
}

export interface DitherVeilProps extends React.ComponentProps<"div"> {
  /** Sensitive string value for copy-while-veiled and simple single-tag usage. */
  readonly value?: string | undefined;
  /** Controlled reveal state. */
  readonly revealed?: boolean | undefined;
  /** Initial reveal state when uncontrolled. Default `false`. */
  readonly defaultRevealed?: boolean | undefined;
  /** Called whenever the reveal state changes. */
  readonly onRevealedChange?: ((revealed: boolean) => void) | undefined;
  /** `"toggle"` clicks to reveal/hide; `"hold"` reveals only while held. Default `"toggle"`. */
  readonly mode?: DitherVeilMode | undefined;
  /** Auto-lock timeout in milliseconds when revealed in toggle mode (`0` disables). Default `8000`. */
  readonly autoLockMs?: number | undefined;
  /** Animate the 8×8 Bayer dither field. Default `true`. */
  readonly animated?: boolean | undefined;
  /** Cell pitch in CSS pixels for the Bayer dot grid. Default `4`. */
  readonly cellSize?: number | undefined;
}

export function DitherVeil({
  value,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  mode = "toggle",
  autoLockMs = 8000,
  animated = true,
  cellSize = 4,
  className,
  children,
  ...props
}: DitherVeilProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultRevealed);
  const [lockEpoch, setLockEpoch] = React.useState(0);
  const isControlled = revealedProp !== undefined;
  const revealed = isControlled ? revealedProp : uncontrolled;

  const setRevealed = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolled(next);
      if (next) setLockEpoch((n) => n + 1);
      onRevealedChange?.(next);
    },
    [isControlled, onRevealedChange],
  );

  const toggle = React.useCallback(() => {
    setRevealed(!revealed);
  }, [revealed, setRevealed]);

  React.useEffect(() => {
    if (!revealed || mode !== "toggle" || autoLockMs <= 0 || lockEpoch < 0) return;
    const id = setTimeout(() => {
      setRevealed(false);
    }, autoLockMs);
    return () => clearTimeout(id);
  }, [revealed, mode, autoLockMs, lockEpoch, setRevealed]);

  const composable = hasComposableChild(children);

  const ctx = React.useMemo<DitherVeilContextValue>(
    () => ({
      revealed,
      mode,
      value,
      autoLockMs,
      lockEpoch,
      animated,
      cellSize,
      setRevealed,
      toggle,
    }),
    [revealed, mode, value, autoLockMs, lockEpoch, animated, cellSize, setRevealed, toggle],
  );

  return (
    <DitherVeilContext.Provider value={ctx}>
      <div
        data-slot="dither-veil"
        data-state={revealed ? "revealed" : "veiled"}
        data-mode={mode}
        className={cn(
          "relative flex items-center gap-1.5 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-1.5 shadow-(--card-shadow)",
          className,
        )}
        {...props}
      >
        {composable ? (
          children
        ) : (
          <>
            <DitherVeilContent className="font-mono text-sm text-foreground">{children ?? value}</DitherVeilContent>
            <div className="flex shrink-0 items-center gap-0.5 pr-0.5">
              <DitherVeilTrigger />
              {value ? <DitherVeilCopy /> : null}
            </div>
          </>
        )}
      </div>
    </DitherVeilContext.Provider>
  );
}
