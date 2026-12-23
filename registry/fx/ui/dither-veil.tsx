"use client";

/**
 * DitherVeil — a screen of dots over something private (an API key, a balance).
 * It opens from where it is touched, cell by cell, and closes by itself.
 *
 *   <DitherVeil value={secret}>{secret}</DitherVeil>
 *
 *   <DitherVeil value={secret} mode="hold" autoLockMs={8000}>
 *     <DitherVeilContent className="font-mono">{secret}</DitherVeilContent>
 *     <DitherVeilTrigger />
 *     <DitherVeilCopy />
 *   </DitherVeil>
 *
 * Click to open or hold to look (`mode`), copy without looking, a line that says how
 * long is left. The veil is opaque from the first paint, with or without WebGL.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Check, Copy, Eye, EyeOff } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { mixInk, type Rgba, readFxInks, resolveColor } from "@/registry/fx/lib/dither-kit/colors";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { createShaderLoop, screenRatio } from "@/registry/fx/lib/fx-core/shader";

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
  /** Where the veil opens from. */
  readonly from: React.RefObject<{ x: number; y: number } | null>;
}

const DitherVeilContext = React.createContext<DitherVeilContextValue | null>(null);

function useDitherVeil(): DitherVeilContextValue {
  const ctx = React.useContext(DitherVeilContext);
  if (!ctx) {
    throw new Error("DitherVeil sub-components must be used within <DitherVeil>.");
  }
  return ctx;
}

const FRAGMENT = `
uniform float uCell;
uniform float uOpen;
uniform vec2 uFrom;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;

void main() {
  vec2 px = pixel();
  vec2 id = floor(px / uCell);
  vec2 at = (id + 0.5) * uCell;
  float v = 0.5 + 0.62 * flow(at / 46.0, uTime * 0.9);
  // The veil opens from the finger, cell by cell, in the order of the matrix.
  float reach = length(max(uFrom, uSize - uFrom)) + 90.0;
  float gone = clamp((uOpen * reach - distance(at, uFrom) + (bayer(ivec2(id)) - 0.5) * 40.0) / 44.0, 0.0, 1.0);
  float r = uCell * 0.47 * sqrt(clamp(v, 0.1, 1.0)) * (1.0 - gone);
  float a = clamp((r - distance(px, at)) * uDpr + 0.5, 0.0, 1.0) * step(gone, 0.99);
  vec3 mark = mix(uInk, uAccent, smoothstep(0.55, 0.85, v));
  // Until its dots have half gone a cell hides everything: nothing of the secret shows early.
  outColor = mix(ink(uPaper, step(gone, 0.5)), ink(mark, 1.0), a);
}
`;

/** The surface the veil lies on, made opaque: a glass style must not show the secret through it. */
function readVeil(el: Element) {
  const { paper, ink, text } = readFxInks(el);
  const raised = resolveColor(el, "var(--surface-raised)") ?? paper;
  const plate = mixInk(paper, raised, raised[3]);
  const rgb = (c: Rgba) => c.slice(0, 3);
  return { uPaper: rgb(plate), uInk: rgb(mixInk(plate, text, 0.42)), uAccent: rgb(ink) };
}

/** Frames a second of the shimmer, and of the opening. */
const IDLE_FPS = 16;
const OPENING_FPS = 60;

interface VeilCanvasProps {
  readonly open: boolean;
  /** Where the hand is, in px of the veil; `null`: opens from the middle. */
  readonly from: React.RefObject<{ x: number; y: number } | null>;
  readonly animated: boolean;
  readonly cellSize: number;
}

function VeilCanvas({ open, from, animated, cellSize }: VeilCanvasProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const loopRef = React.useRef<FrameLoop | null>(null);
  const state = React.useRef({ open: open ? 1 : 0, wanted: open ? 1 : 0 });
  const [painted, setPainted] = React.useState(false);
  const cell = Math.max(3, Math.round(cellSize));

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let inks: ReturnType<typeof readVeil> | null = null;
    const loop = createShaderLoop({
      host,
      canvas,
      fragment: FRAGMENT,
      fps: IDLE_FPS,
      animated: animated && state.current.wanted === 0,
      ratio: (w, h) => Math.max(1, Math.round(cell * screenRatio(w, h))) / cell,
      retint() {
        inks = readVeil(host);
      },
      uniforms(_, dt, { width, height }) {
        const now = state.current;
        now.open += (now.wanted - now.open) * (1 - Math.exp(-dt * (now.wanted ? 5.5 : 8)));
        if (dt > 0 && Math.abs(now.wanted - now.open) < 0.006) {
          now.open = now.wanted;
          queueMicrotask(() => {
            loopRef.current?.setFps(IDLE_FPS);
            loopRef.current?.setAnimated(animated && now.wanted === 0);
          });
        }
        const at = from.current ?? { x: width / 2, y: height / 2 };
        return { ...inks, uCell: cell, uOpen: now.open, uFrom: [at.x, at.y] };
      },
      onPaint: setPainted,
    });
    loopRef.current = loop;
    return () => {
      loopRef.current = null;
      loop?.dispose();
    };
  }, [animated, cell, from]);

  React.useEffect(() => {
    const now = state.current;
    const loop = loopRef.current;
    if (now.wanted === (open ? 1 : 0)) return;
    now.wanted = open ? 1 : 0;
    if (!loop || loop.reduced) {
      now.open = now.wanted;
      loop?.repaint();
      return;
    }
    loop.setFps(OPENING_FPS);
    loop.setAnimated(true);
  }, [open]);

  return (
    <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {painted || open ? null : (
        <div
          data-fx-fallback="dither-veil"
          className="absolute inset-0 bg-background"
          style={{
            backgroundImage: "radial-gradient(circle at center, var(--muted-foreground) 0 34%, transparent 38%)",
            backgroundSize: `${cell}px ${cell}px`,
          }}
        />
      )}
      <canvas ref={canvasRef} className="absolute top-0 left-0 block max-w-none" />
    </div>
  );
}

/** The time left before the veil comes back, on the compositor: eight seconds of React state would be eight seconds of frames. */
function Countdown({ ms }: { readonly ms: number }) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  React.useEffect(() => {
    const run = ref.current?.animate?.([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
      duration: ms,
      fill: "forwards",
    });
    return () => run?.cancel();
  }, [ms]);
  return (
    <span
      ref={ref}
      aria-hidden
      data-slot="dither-veil-countdown"
      className="pointer-events-none absolute inset-x-3 bottom-0 h-0.5 origin-left rounded-full bg-primary"
    />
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
  const { revealed, mode, autoLockMs, lockEpoch, animated, cellSize, setRevealed, toggle, from } = useDitherVeil();

  /** The veil opens from under the finger. */
  const aim = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    from.current = { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    onClick?.(e);
    aim(e);
    if (!interactive || mode !== "toggle") return;
    if (!revealed) toggle();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (!interactive || mode !== "hold") return;
    aim(e);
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
        "relative flex min-w-0 flex-1 items-center overflow-hidden rounded-[calc(var(--field-radius)-0.25rem)] px-3 py-2",
        !revealed && interactive && "cursor-pointer",
        className,
      )}
      {...props}
    >
      <div
        aria-hidden={!revealed}
        className={cn("min-w-0 flex-1 truncate", revealed ? "select-all" : "pointer-events-none select-none")}
      >
        {children}
      </div>
      <VeilCanvas open={revealed} from={from} animated={animated} cellSize={cellSize} />
      {revealed && mode === "toggle" && autoLockMs > 0 ? <Countdown key={lockEpoch} ms={autoLockMs} /> : null}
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
  const { revealed, mode, setRevealed, toggle, from } = useDitherVeil();

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    onClick?.(e as React.MouseEvent<HTMLButtonElement>);
    from.current = null;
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
    <Button
      asChild={asChild}
      variant="ghost"
      size={children ? "sm" : "icon-sm"}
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
      className={cn("shrink-0 text-muted-foreground", className)}
      {...props}
    >
      {children ?? (revealed ? <EyeOff /> : <Eye />)}
    </Button>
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

  return (
    <Button
      asChild={asChild}
      variant="ghost"
      size={children ? "sm" : "icon-sm"}
      data-slot="dither-veil-copy"
      data-copied={copied ? "true" : "false"}
      disabled={props.disabled ?? !targetValue}
      aria-label={props["aria-label"] ?? (copied ? "Copied" : "Copy secret")}
      title={props.title ?? (copied ? "Copied" : "Copy while veiled")}
      onClick={handleClick}
      className={cn("shrink-0", copied ? "text-success" : "text-muted-foreground", className)}
      {...props}
    >
      {children ?? (copied ? <Check /> : <Copy />)}
    </Button>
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
  /** The dots breathe while the veil is down. Default `true`. */
  readonly animated?: boolean | undefined;
  /** Pitch of the dots in CSS pixels. Default `4`. */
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
  const from = React.useRef<{ x: number; y: number } | null>(null);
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
      from,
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
          "relative flex items-center gap-1 rounded-(--field-radius) border border-line bg-surface-raised p-1",
          className,
        )}
        {...props}
      >
        {composable ? (
          children
        ) : (
          <>
            <DitherVeilContent className="font-mono text-sm text-foreground">{children ?? value}</DitherVeilContent>
            <div className="flex shrink-0 items-center gap-0.5">
              <DitherVeilTrigger />
              {value ? <DitherVeilCopy /> : null}
            </div>
          </>
        )}
      </div>
    </DitherVeilContext.Provider>
  );
}
