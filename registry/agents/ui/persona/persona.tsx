"use client";

/**
 * Persona — an agent's character, drawn in one of six art directions that share nothing but the
 * description of the character: `lowpoly` (a faceted 3D figurine, turning in the light), `morph`
 * (a living drop of liquid), `clay` (an inflated soft toy), `paper` (a cut-paper puppet in stop
 * motion), `line` (an ink drawing that draws itself, with a spot colour) and `bitmap` (the
 * dot-matrix `AgentMascot`). Each design is its own renderer: its own geometry, light and motion.
 *
 *   <Persona look={{ design: "lowpoly", kind: "robot", eyes: "round", hat: "antenna", color: "accent" }}
 *     mood="working" size={160} />
 *   <Persona design="morph" kind="spirit" mood="celebrating" />
 *
 * Props: `look` (a serialisable `PersonaLook`: design, kind — robot, creature, spirit, orb,
 * humanoid —, eyes, hat, color), or the same fields one by one (`design`, `kind`, `eyes`,
 * `hat`, `color`) over it; `mood` (the mascot's eight: idle, sleeping, working, attention,
 * celebrating, listening, eating, error), `work` (thinking | typing), `size` (px, square),
 * `framing` (`full` | `head`), `frozen` (one still frame), `seed` (desynchronises neighbours),
 * `accent` (a CSS colour over the look's), `label` (accessible name; without it, decorative).
 *
 * Colours come from theme roles: the accent (`--primary`, or a categorical `--cat-*` for a preset
 * colour) and its shades, `--warning` on attention, `--destructive` on error, `--info` while
 * listening. It animates only on screen, never under reduced motion, and the procedural designs
 * share one animation loop.
 */
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

import { personaAnatomy, personaViewBox } from "./anatomy";
import { usePersonaVisible } from "./clock";
import { BitmapDesign } from "./design-bitmap";
import { ClayDesign } from "./design-clay";
import { LineDesign } from "./design-line";
import { LowpolyDesign } from "./design-lowpoly";
import { MorphDesign } from "./design-morph";
import { PaperDesign } from "./design-paper";
import { personaExpression } from "./expression";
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
  type PersonaWork,
} from "./types";

export { personaAnatomy, personaViewBox } from "./anatomy";
export { personaBotLook, personaFromBotLook } from "./design-bitmap";
export { personaExpression } from "./expression";
export { PERSONA_CSS, PersonaStyles } from "./stylesheet";
export * from "./types";

// `pixel` (Myne's renderer) lands with its own design file; until then it draws as lowpoly.
const DRAWN: Record<Exclude<PersonaDesign, "bitmap">, React.ComponentType<PersonaDesignProps>> = {
  pixel: LowpolyDesign,
  lowpoly: LowpolyDesign,
  morph: MorphDesign,
  clay: ClayDesign,
  paper: PaperDesign,
  line: LineDesign,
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
  const anatomy = React.useMemo(() => personaAnatomy(look.kind, look.eyes, look.hat), [look.kind, look.eyes, look.hat]);
  const expr = personaExpression(mood, work);
  const Drawn = look.design === "bitmap" ? null : DRAWN[look.design];
  const vb = personaViewBox(anatomy, framing);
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
          "--pz-delay": `${(-(seed * 0.73) % 5).toFixed(2)}s`,
          ...style,
        } as React.CSSProperties
      }
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    >
      <PersonaStyles />
      {Drawn ? (
        <svg
          key={look.design === "line" ? `line-${mood}` : look.design}
          viewBox={vb.map((n) => n.toFixed(1)).join(" ")}
          width="100%"
          height="100%"
          overflow={framing === "head" ? "hidden" : "visible"}
          aria-hidden="true"
          className="block"
        >
          <Drawn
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
        <BitmapDesign look={look} mood={mood} work={work} size={size} framing={framing} still={!animate} seed={seed} />
      )}
    </span>
  );
}

export { Persona };
