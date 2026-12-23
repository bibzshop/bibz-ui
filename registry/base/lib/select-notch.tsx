"use client";

/**
 * Select notch — the carved corner of a selectable card: a round indicator sits
 * in the top-left or top-right corner and dents it, the card's outline wrapping
 * around the ball. Shared by ImageSelect and ChoiceCards (`indicator="notch"`).
 *
 * A notched card is three layers inside a `relative` shell (the button):
 *   - the surface, carrying background, border colour, effects and content, carved
 *     by `selectNotchMask(position)` (a CSS mask: the corner is an SVG, the rest
 *     two plain rectangles), with `<SelectNotchEdge>` inside to draw the border;
 *   - `<SelectNotchShadow>`, the card's own outer shadow, which a mask would clip;
 *   - `<SelectNotchIndicator>`, the ball, outside the mask in the cavity.
 *
 * The border is real CSS border, never a guessed colour: `SelectNotchEdge` takes
 * its colour from the surface (`border-color: inherit`), so hover, focus, effects
 * and every style follow; the arcs are rings that inherit it in turn. Pass a class
 * (`border-primary [--notch-w:2px]`) to draw a selected outline instead.
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";

import { Check } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export type SelectNotchPosition = "top-left" | "top-right";

/* Geometry, px, from the top-left corner. The ball (diameter BALL) sits INSET
   from both edges; the cavity is the ball grown by GAP; FILLET rounds the two
   points where the cavity meets an edge. */
const BALL = 22;
const INSET = 2;
const GAP = 4;
const FILLET = 5;

const c = INSET + BALL / 2;
const R = BALL / 2 + GAP;
/** Where the fillet meets the edge, and the fillet's centre on that edge. */
const xF = c + Math.sqrt((R + FILLET) ** 2 - (c - FILLET) ** 2);
/** Where the fillet meets the cavity. */
const t = { x: c + (R * (xF - c)) / (R + FILLET), y: c + (R * (FILLET - c)) / (R + FILLET) };
/** The square the SVG part of the mask covers. */
const BOX = Math.ceil(xF) + 2;

/** Distance from each edge a notched card's content keeps clear of, px. */
export const SELECT_NOTCH_CLEARANCE = BOX;

const n = (v: number) => Number(v.toFixed(3));

/** The material of the corner square: edge → fillet → cavity → fillet → edge. */
const CORNER_PATH = [
  `M${BOX} 0H${n(xF)}`,
  `A${FILLET} ${FILLET} 0 0 0 ${n(t.x)} ${n(t.y)}`,
  `A${R} ${R} 0 0 1 ${n(t.y)} ${n(t.x)}`,
  `A${FILLET} ${FILLET} 0 0 0 0 ${n(xF)}`,
  `V${BOX}H${BOX}Z`,
].join("");

const cornerSvg = (mirror: boolean) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BOX}" height="${BOX}" viewBox="0 0 ${BOX} ${BOX}"><path d="${CORNER_PATH}"${mirror ? ` transform="matrix(-1 0 0 1 ${BOX} 0)"` : ""}/></svg>`,
  )}")`;

const SOLID = "linear-gradient(black, black)";

function buildMask(position: SelectNotchPosition): React.CSSProperties {
  const right = position === "top-right";
  // The two rectangles overlap the corner square by 1px so no seam shows.
  return {
    maskImage: `${cornerSvg(right)}, ${SOLID}, ${SOLID}`,
    maskPosition: `${right ? "right" : "left"} top, ${right ? "left" : "right"} top, left bottom`,
    maskSize: `${BOX}px ${BOX}px, calc(100% - ${BOX - 1}px) 100%, 100% calc(100% - ${BOX - 1}px)`,
    maskRepeat: "no-repeat",
  };
}

const MASKS: Record<SelectNotchPosition, React.CSSProperties> = {
  "top-left": buildMask("top-left"),
  "top-right": buildMask("top-right"),
};

/** The style that carves the notch out of a surface (background, border, content). */
export function selectNotchMask(position: SelectNotchPosition): React.CSSProperties {
  return MASKS[position];
}

/* The arcs of the outline, as rings in the corner square (top-left coordinates;
   the top-right corner is the same square mirrored). A fillet ring is clipped
   to the wedge between its two tangent points, or its far side would show. */
const deg = (a: number) => (a * Math.PI) / 180;
const wedge = (from: number, to: number) => {
  const reach = FILLET * 3;
  const steps = [from, (from + to) / 2, to];
  const points = steps.map(
    (a) => `${n(FILLET + reach * Math.cos(deg(a)))}px ${n(FILLET + reach * Math.sin(deg(a)))}px`,
  );
  return `polygon(${FILLET}px ${FILLET}px, ${points.join(", ")})`;
};
/** Angle, from the top fillet's centre, of its tangent point with the cavity. */
const tangentAngle = (Math.atan2(t.y - FILLET, t.x - xF) * 180) / Math.PI;

const RING = "absolute rounded-full border-solid [border-color:inherit] [border-width:var(--notch-w)]";

export interface SelectNotchEdgeProps extends React.ComponentProps<"span"> {
  position: SelectNotchPosition;
}

/**
 * The outline of a notched surface. Render it inside the masked surface: it
 * fills it (`absolute inset-0`) and inherits the surface's border colour unless
 * a class sets another. `--notch-w` (default 1px) is the stroke width.
 */
export function SelectNotchEdge({ position, className, style, ...props }: SelectNotchEdgeProps) {
  return (
    <span
      aria-hidden
      data-slot="select-notch-edge"
      className={cn(
        "pointer-events-none absolute inset-0 z-30 rounded-[inherit] border-solid [--notch-w:1px] [border-color:inherit] [border-width:var(--notch-w)]",
        className,
      )}
      style={style}
      {...props}
    >
      <span
        className={cn(
          "absolute top-[calc(var(--notch-w)*-1)] [border-color:inherit]",
          position === "top-right" ? "right-[calc(var(--notch-w)*-1)] -scale-x-100" : "left-[calc(var(--notch-w)*-1)]",
        )}
        style={{ width: BOX, height: BOX }}
      >
        <span
          className={RING}
          style={{
            left: `calc(${c - R}px - var(--notch-w))`,
            top: `calc(${c - R}px - var(--notch-w))`,
            width: `calc(${2 * R}px + 2 * var(--notch-w))`,
            height: `calc(${2 * R}px + 2 * var(--notch-w))`,
          }}
        />
        <span
          className={RING}
          style={{
            left: xF - FILLET,
            top: 0,
            width: 2 * FILLET,
            height: 2 * FILLET,
            clipPath: wedge(tangentAngle, 270),
          }}
        />
        <span
          className={RING}
          style={{
            left: 0,
            top: xF - FILLET,
            width: 2 * FILLET,
            height: 2 * FILLET,
            clipPath: wedge(-180, 90 - tangentAngle),
          }}
        />
      </span>
    </span>
  );
}

/* The shadow layer reaches SPREAD px past the card on every side; the shadow is
   kept outside the card only, and cut around the notch where the corner it
   would be cast by is gone. */
const SPREAD = 32;
const shadowMask = (position: SelectNotchPosition): React.CSSProperties => {
  const at = SPREAD + c;
  const x = position === "top-right" ? `calc(100% - ${at}px)` : `${at}px`;
  // The card itself is taken out as two bands and four rounded corners: a plain rectangle would
  // leave the shadow with square corners behind round ones.
  const near = `calc(${SPREAD}px + var(--card-radius))`;
  const far = `calc(100% - ${SPREAD}px - var(--card-radius))`;
  const inset = `calc(100% - ${2 * SPREAD}px)`;
  const between = `calc(100% - ${2 * SPREAD}px - 2 * var(--card-radius))`;
  const corners = [
    [near, near],
    [far, near],
    [near, far],
    [far, far],
  ].map(
    ([left, top]) =>
      `radial-gradient(circle at ${left} ${top}, black calc(var(--card-radius) - 0.5px), transparent calc(var(--card-radius) + 0.5px))`,
  );
  const notch = `radial-gradient(circle at ${x} ${at}px, black ${R + FILLET + 2}px, transparent ${R + FILLET + 4}px)`;
  return {
    maskImage: [SOLID, SOLID, SOLID, ...corners, notch].join(", "),
    maskPosition: `0 0, ${SPREAD}px ${near}, ${near} ${SPREAD}px, 0 0, 0 0, 0 0, 0 0, 0 0`,
    maskSize: `100% 100%, ${inset} ${between}, ${between} ${inset}, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%`,
    maskRepeat: "no-repeat",
    maskComposite: "subtract, add, add, add, add, add, add, add",
  };
};
const SHADOW_MASKS: Record<SelectNotchPosition, React.CSSProperties> = {
  "top-left": shadowMask("top-left"),
  "top-right": shadowMask("top-right"),
};

export interface SelectNotchShadowProps extends React.ComponentProps<"span"> {
  position: SelectNotchPosition;
}

/**
 * The outer shadow of a notched card, which the surface's mask clips away. Put it
 * in the shell, before the surface; give it the card's radius and shadow
 * (`rounded-(--card-radius) shadow-(--card-shadow)`).
 */
export function SelectNotchShadow({ position, className, ...props }: SelectNotchShadowProps) {
  return (
    <span
      aria-hidden
      data-slot="select-notch-shadow"
      className="pointer-events-none absolute"
      style={{ inset: -SPREAD, ...SHADOW_MASKS[position] }}
    >
      <span className={cn("absolute", className)} style={{ inset: SPREAD }} {...props} />
    </span>
  );
}

export interface SelectNotchIndicatorProps extends React.ComponentProps<"span"> {
  position: SelectNotchPosition;
  selected: boolean;
}

const BALL_BOX: React.CSSProperties = { top: INSET, width: BALL, height: BALL };

/**
 * The ball in the cavity: an empty ring at rest, filled with a drawn check when
 * selected. Put it in the shell, outside the masked surface; pass the hover
 * class (`group-hover:border-primary/60`) for the shell's group.
 */
export function SelectNotchIndicator({ position, selected, className, ...props }: SelectNotchIndicatorProps) {
  const m = useMotionPreset();
  return (
    <span
      aria-hidden
      data-slot="select-notch-indicator"
      data-state={selected ? "checked" : "unchecked"}
      className={cn(
        "pointer-events-none absolute z-20 rounded-full border-[1.5px] border-line-strong bg-surface-raised transition-colors duration-fast ease-standard",
        selected && "border-primary",
        className,
      )}
      style={position === "top-right" ? { ...BALL_BOX, right: INSET } : { ...BALL_BOX, left: INSET }}
      {...props}
    >
      <AnimatePresence initial={false}>
        {selected ? (
          <motion.span
            key="fill"
            className="absolute -inset-[1.5px] grid place-items-center rounded-full bg-primary text-primary-foreground"
            initial={{ scale: m.reduced ? 1 : 0.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: m.reduced ? 1 : 0.2, opacity: 0 }}
            transition={m.spring.snappy}
          >
            <motion.span
              className="grid place-items-center"
              initial={{ clipPath: m.reduced ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)" }}
              animate={{ clipPath: "inset(0 0% 0 0)" }}
              transition={{ ...m.transition.base, delay: m.reduced ? 0 : m.duration.fast / 2 }}
            >
              <Check className="size-3.5" strokeWidth={3} />
            </motion.span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
