"use client";

/**
 * Persona — an agent's character, drawn in one of five art directions that share nothing but the
 * description of the character: `pixel` (a dithered sprite), `bitmap` (the dot-matrix
 * `AgentMascot`), `morph` (a living mass of dark, glossy goo), `paper` (a cut-paper puppet in stop
 * motion) and `line` (an ink drawing that draws itself, with a spot colour). Each design is its
 * own renderer — its own geometry, light and motion — and each draws the whole wardrobe.
 *
 *   <Persona look={{ ...DEFAULT_PERSONA_LOOK, design: "morph", kind: "entity", hands: "tentacles" }}
 *     mood="working" size={160} />
 *   <Persona design="paper" kind="spirit" mood="celebrating" />
 *
 * Props: `look` (a serialisable `PersonaLook`: design, kind — robot, spirit, orb, humanoid,
 * entity —, thirteen parts — shape, face, eyes, mouth, hat, hands, item, feet, pattern, faceAcc,
 * neck, back, aura — and three colours), or `design`, `kind`, `eyes`, `hat`, `color` one by one
 * over it; `mood` (the mascot's eight: idle, sleeping, working, attention, celebrating, listening,
 * eating, error), `work` (thinking | typing), `size` (px, square), `framing` (`full` | `head`),
 * `frozen` (one still frame), `seed` (desynchronises neighbours), `accent` (a CSS colour over the
 * look's), `label` (accessible name; without it, decorative).
 *
 * Colours come from theme roles: the accent (`--primary`, or a categorical `--cat-*` for a preset
 * colour) and its shades, `--warning` on attention, `--destructive` on error, `--info` while
 * listening. It animates only on screen, never under reduced motion, and the procedural designs
 * share one animation loop.
 */
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

import { ANATOMY_SUPPORT, personaAnatomy, personaViewBox } from "./anatomy";
import { usePersonaVisible } from "./clock";
import { BITMAP_SUPPORT, BitmapDesign } from "./design-bitmap";
import { LineDesign } from "./design-line";
import { MORPH_SUPPORT, MorphDesign } from "./design-morph";
import { PaperDesign } from "./design-paper";
import { PIXEL_SUPPORT, PixelDesign } from "./design-pixel";
import { personaExpression } from "./expression";
import { personaPaletteVars } from "./palette";
import type { PersonaDesignProps } from "./scene";
import { PersonaStyles } from "./stylesheet";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_COLOR_VAR,
  type PersonaColor,
  type PersonaDesign,
  type PersonaEyes,
  type PersonaHat,
  type PersonaKind,
  type PersonaLook,
  type PersonaMood,
  type PersonaSupport,
  type PersonaWork,
} from "./types";

export { personaAnatomy, personaViewBox } from "./anatomy";
export { personaBotLook, personaFromBotLook } from "./design-bitmap";
export { personaExpression } from "./expression";
export * from "./palette";
export { PERSONA_CSS, PersonaStyles } from "./stylesheet";
export * from "./types";

/** Props of a design that draws its own root (a canvas): it gets the look and sizes itself. */
export interface PersonaOwnDesignProps {
  look: PersonaLook;
  mood: PersonaMood;
  work: PersonaWork;
  size: number;
  framing: PersonaFraming;
  still: boolean;
  seed: number;
}

/**
 * The designs. An `svg` design draws inside the persona's `<svg>` (its `viewBox` defaults to the
 * shared silhouette's); an `own` design renders its own root.
 */
type DesignEntry =
  | {
      type: "svg";
      Component: React.ComponentType<PersonaDesignProps>;
      viewBox?: (look: PersonaLook, framing: PersonaFraming) => readonly [number, number, number, number];
    }
  | { type: "own"; Component: React.ComponentType<PersonaOwnDesignProps> };

const DESIGNS: Record<PersonaDesign, DesignEntry> = {
  pixel: { type: "own", Component: PixelDesign },
  bitmap: { type: "own", Component: BitmapDesign },
  morph: { type: "svg", Component: MorphDesign },
  paper: { type: "svg", Component: PaperDesign },
  line: { type: "svg", Component: LineDesign },
};

/** The parts each design draws; the creator offers only these. */
export const PERSONA_SUPPORT: Record<PersonaDesign, PersonaSupport> = {
  pixel: PIXEL_SUPPORT,
  bitmap: BITMAP_SUPPORT,
  morph: MORPH_SUPPORT,
  paper: ANATOMY_SUPPORT,
  line: ANATOMY_SUPPORT,
};

export type PersonaFraming = "full" | "head";

export interface PersonaProps extends Omit<React.ComponentProps<"span">, "children" | "color"> {
  look?: PersonaLook;
  design?: PersonaDesign;
  kind?: PersonaKind;
  eyes?: PersonaEyes;
  hat?: PersonaHat;
  color?: PersonaColor;
  mood?: PersonaMood;
  /** Sub-mode of `working`: a thought (`thinking`) or keys (`typing`). */
  work?: PersonaWork;
  /** Width and height, px. */
  size?: number;
  /** `full`: the whole character and its floor; `head`: a square on the head, for avatars. */
  framing?: PersonaFraming;
  /** One still frame, no animation. */
  frozen?: boolean;
  seed?: number;
  /** A CSS colour (`var(--chart-2)`, `#0af`…) over the look's colour. */
  accent?: string;
  /** Read by screen readers. Without it the persona is decorative. */
  label?: string;
}

function Persona({
  look: lookProp = DEFAULT_PERSONA_LOOK,
  design,
  kind,
  eyes,
  hat,
  color,
  mood = "idle",
  work = "typing",
  size = 96,
  framing = "full",
  frozen = false,
  seed = 0,
  accent,
  label,
  className,
  style,
  ...props
}: PersonaProps) {
  const look: PersonaLook = {
    ...lookProp,
    ...(design ? { design } : {}),
    ...(kind ? { kind } : {}),
    ...(eyes ? { eyes } : {}),
    ...(hat ? { hat } : {}),
    ...(color ? { color } : {}),
  };
  const ref = React.useRef<HTMLSpanElement>(null);
  const motion = useMotionPreset();
  const animate = !frozen && !motion.reduced;
  const visible = usePersonaVisible(ref, animate);
  const rawId = React.useId();
  const uid = `pz${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const lookKey = JSON.stringify(look);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `lookKey` stands for the look's content.
  const anatomy = React.useMemo(() => personaAnatomy(look), [lookKey]);
  const expr = personaExpression(mood, work);
  const entry = DESIGNS[look.design];
  const vb = entry.type === "svg" && entry.viewBox ? entry.viewBox(look, framing) : personaViewBox(anatomy, framing);
  return (
    <span
      ref={ref}
      data-slot="persona"
      data-design={look.design}
      data-kind={look.kind}
      data-mood={mood}
      data-move={expr.motion}
      data-tint={expr.tint === "none" ? undefined : expr.tint}
      data-paused={animate && !visible ? "" : undefined}
      className={cn("relative inline-grid shrink-0 place-items-center", animate && "pz-anim", className)}
      style={
        {
          width: size,
          height: size,
          "--pa": accent ?? PERSONA_COLOR_VAR[look.color],
          ...personaPaletteVars(look, accent),
          "--pz-delay": `${(-(seed * 0.73) % 5).toFixed(2)}s`,
          ...style,
        } as React.CSSProperties
      }
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    >
      <PersonaStyles />
      {entry.type === "svg" ? (
        <svg
          key={look.design === "line" ? `line-${mood}` : look.design}
          viewBox={vb.map((n) => n.toFixed(1)).join(" ")}
          width="100%"
          height="100%"
          overflow={framing === "head" ? "hidden" : "visible"}
          aria-hidden="true"
          className="block"
        >
          <entry.Component
            look={look}
            mood={mood}
            framing={framing}
            anatomy={anatomy}
            expr={expr}
            uid={uid}
            seed={seed}
            animate={animate}
            live={visible}
            stillAt={1.3 + seed * 1.7}
          />
        </svg>
      ) : (
        <entry.Component
          look={look}
          mood={mood}
          work={work}
          size={size}
          framing={framing}
          still={!animate}
          seed={seed}
        />
      )}
    </span>
  );
}

export { Persona };
