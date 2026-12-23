"use client";

/**
 * Afterglow — a light that follows the pointer inside a card, late, and lingers
 * once it has left; it also sweeps the box when something is done.
 *
 *   <Afterglow>
 *     <Card>…</Card>
 *   </Afterglow>
 *
 *   <Afterglow trigger="manual" pulseKey={savedCount} tone="success" asChild>
 *     <Button>Save changes</Button>
 *   </Afterglow>
 *
 * Two pools of light on their own springs, moved by `transform`: nothing is painted
 * again while the pointer moves. Reduced motion keeps the light and drops the travel.
 */
import { AnimatePresence, type MotionValue, motion, useMotionValue, useSpring } from "motion/react";
import * as React from "react";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot, Slottable } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";

export type AfterglowTrigger = "hover" | "click" | "manual";
export type AfterglowTone = "primary" | "success" | "info" | "warning" | "destructive";

const TONE_TOKEN: Record<AfterglowTone, string> = {
  primary: "var(--primary)",
  success: "var(--success)",
  info: "var(--info)",
  warning: "var(--warning)",
  destructive: "var(--destructive)",
};

export interface AfterglowProps extends React.ComponentProps<"div"> {
  /** Interaction mode: pointer trail on hover, sweep on click, or manual via `active`/`pulseKey`. Default `"hover"`. */
  readonly trigger?: AfterglowTrigger | undefined;
  /** Keeps the light on. */
  readonly active?: boolean | undefined;
  /** Changing this value sends the light once across the box. */
  readonly pulseKey?: string | number | undefined;
  /** Semantic token tinting the glow. Default `"primary"`. */
  readonly tone?: AfterglowTone | undefined;
  /** Brightness multiplier, 0–2. Default `1`. */
  readonly intensity?: number | undefined;
  /** Lights the single child itself instead of wrapping it. */
  readonly asChild?: boolean | undefined;
}

/** The head of the light keeps up with the hand; its tail does not. */
const HEAD = { stiffness: 320, damping: 32, mass: 0.6 };
const TAIL = { stiffness: 70, damping: 18, mass: 0.9 };

/** A pool of light centred on (x, y). `size` in px. */
function Pool({ x, y, size, color, strength }: PoolProps) {
  return (
    <motion.span
      className="absolute top-0 left-0 rounded-full"
      style={{
        x,
        y,
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        backgroundImage: `radial-gradient(closest-side, color-mix(in oklab, ${color} ${strength}%, transparent), color-mix(in oklab, ${color} ${strength * 0.32}%, transparent) 46%, transparent)`,
      }}
    />
  );
}

interface PoolProps {
  readonly x: MotionValue<number>;
  readonly y: MotionValue<number>;
  readonly size: number;
  readonly color: string;
  readonly strength: number;
}

export function Afterglow({
  trigger = "hover",
  active = false,
  pulseKey,
  tone = "primary",
  intensity = 1,
  asChild = false,
  className,
  style,
  children,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  onClick,
  ...props
}: AfterglowProps) {
  const preset = useMotionPreset();
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = React.useState(false);
  const [pulse, setPulse] = React.useState(0);
  const before = React.useRef({ pulseKey, active });

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const headX = useSpring(x, HEAD);
  const headY = useSpring(y, HEAD);
  const tailX = useSpring(x, TAIL);
  const tailY = useSpring(y, TAIL);

  const strength = Math.max(0, Math.min(2, intensity));
  const color = TONE_TOKEN[tone];

  React.useEffect(() => {
    const was = before.current;
    if ((pulseKey !== undefined && pulseKey !== was.pulseKey) || (active && !was.active)) setPulse((n) => n + 1);
    before.current = { pulseKey, active };
  }, [pulseKey, active]);

  /** `jump`: the light appears there; otherwise it travels. */
  const aim = React.useCallback(
    (toX: number, toY: number, jump: boolean) => {
      x.set(toX);
      y.set(toY);
      if (!jump) return;
      headX.jump(toX);
      headY.jump(toY);
      tailX.jump(toX);
      tailY.jump(toY);
    },
    [x, y, headX, headY, tailX, tailY],
  );

  // Without a pointer the light rests on the top edge.
  React.useEffect(() => {
    const el = hostRef.current;
    if (el) aim(el.offsetWidth * 0.3, 0, true);
  }, [aim]);

  const follow = (event: React.PointerEvent | React.MouseEvent, jump: boolean) => {
    const box = hostRef.current?.getBoundingClientRect();
    if (box) aim(event.clientX - box.left, event.clientY - box.top, jump || preset.reduced);
  };

  const lit = active || (trigger === "hover" && hovered);
  const fade = {
    duration: lit ? preset.duration.fast : Math.max(0.6, preset.duration.slower * 2),
    ease: lit ? preset.ease.enter : preset.ease.standard,
  };

  const overlays = (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      <motion.span
        data-slot="afterglow-aura"
        initial={false}
        animate={{ opacity: lit ? Math.min(1, strength) : 0 }}
        transition={fade}
        className="absolute inset-0"
      >
        <Pool x={tailX} y={tailY} size={420} color={color} strength={16} />
        <Pool x={headX} y={headY} size={200} color={color} strength={18} />
      </motion.span>

      {/* The same light, seen only through the hairline: the edge brightens where the light is close. */}
      <motion.span
        data-slot="afterglow-halo"
        initial={false}
        animate={{ opacity: lit ? Math.min(1, strength) : 0 }}
        transition={fade}
        className="absolute inset-0 rounded-[inherit] border border-transparent [mask:linear-gradient(#000_0_0)_padding-box_exclude,linear-gradient(#000_0_0)]"
      >
        <span
          className="absolute -inset-px"
          style={{ backgroundColor: `color-mix(in oklab, ${color} 26%, transparent)` }}
        />
        <Pool x={tailX} y={tailY} size={380} color={color} strength={100} />
      </motion.span>

      <AnimatePresence>
        {pulse > 0 ? (
          <React.Fragment key={pulse}>
            {preset.reduced ? null : (
              <motion.span
                data-slot="afterglow-ribbon"
                initial={{ x: "-100%" }}
                animate={{ x: "200%" }}
                transition={{ duration: Math.max(0.7, preset.duration.slower * 1.8), ease: preset.ease.emphasized }}
                className="absolute inset-y-0 left-0 w-3/5 -skew-x-12"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent, color-mix(in oklab, ${color} ${Math.min(60, 26 * strength)}%, transparent) 78%, color-mix(in oklab, ${color} ${Math.min(90, 60 * strength)}%, transparent) 96%, transparent)`,
                }}
              />
            )}
            <motion.span
              data-slot="afterglow-pulse"
              initial={{ opacity: Math.min(1, strength) }}
              animate={{ opacity: 0 }}
              transition={{ duration: Math.max(0.9, preset.duration.slower * 2.6), ease: preset.ease.standard }}
              className="absolute inset-0 rounded-[inherit] border"
              style={{
                borderColor: color,
                backgroundColor: `color-mix(in oklab, ${color} 7%, transparent)`,
              }}
            />
          </React.Fragment>
        ) : null}
      </AnimatePresence>
    </span>
  );

  const Comp = asChild ? Slot : "div";

  return (
    <Comp
      ref={hostRef}
      data-slot="afterglow"
      data-tone={tone}
      data-trigger={trigger}
      data-state={lit ? "active" : "idle"}
      onPointerEnter={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerEnter?.(event);
        if (trigger !== "hover") return;
        follow(event, !lit);
        setHovered(true);
      }}
      onPointerMove={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerMove?.(event);
        if (trigger === "hover") follow(event, false);
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(event);
        setHovered(false);
      }}
      onClick={(event: React.MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (trigger !== "click") return;
        follow(event, true);
        setPulse((n) => n + 1);
      }}
      className={cn("relative isolate overflow-hidden", !asChild && "rounded-(--card-radius)", className)}
      style={style}
      {...props}
    >
      <Slottable>{children}</Slottable>
      {overlays}
    </Comp>
  );
}
