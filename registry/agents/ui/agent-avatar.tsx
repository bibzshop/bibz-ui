/**
 * AgentAvatar — an agent's face: its mascot's head on a disc tinted by the look's colour, frozen
 * until hovered (it wakes up), or a picture or initials when it has no look. An animated ring
 * around it says the state: working, an arc that turns; waiting, a slow pulse; error, one shake;
 * done, a short burst. Adapted from Maestro (`features/agents-design/bot-badge.tsx`), Leo's own
 * code, on the library's `avatar` and `status-indicator`.
 *
 *   <AgentAvatar name="Reviewer" look={look} status="working" />
 *   <AgentAvatar name="Ada Lovelace" src="/ada.png" size="lg" />
 *
 * Props: `name` (accessible name, and the initials), `look` (a mascot look; without it `src`, then
 * the initials), `persona` (a `PersonaLook`: drawn in its own design, over `look`), `src`, `size` (`sm` 24 | `default` 32 | `lg` 40 | `xl` 56 | `2xl` 96 px),
 * `status`, `indicator` (`ring` | `dot` | `none`), `mood` (the mascot's; follows `status` by
 * default), `animate` (`hover` | `always` | `never`), `awake` (a parent's hover: wakes it up),
 * `render` (the mascot's paint style), `seed`, `colors` (the mascot's colours), `color` (the
 * tint, a CSS colour; the look's by default). OS reduced motion: a still ring, no shake.
 */
import { motion } from "motion/react";
import * as React from "react";

import {
  AgentMascot,
  type BotColor,
  type BotColors,
  type BotLook,
  type BotMood,
  type BotRender,
} from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Persona, type PersonaLook, personaColorOf } from "@/registry/agents/ui/persona/persona";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { type Status, StatusIndicator } from "@/registry/base/ui/status-indicator";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export type AgentAvatarSize = "sm" | "default" | "lg" | "xl" | "2xl";
export type AgentAvatarIndicator = "ring" | "dot" | "none";

const PX: Record<AgentAvatarSize, number> = { sm: 24, default: 32, lg: 40, xl: 56, "2xl": 96 };
/** Ring thickness and its gap to the face, px. */
const RING: Record<AgentAvatarSize, readonly [number, number]> = {
  sm: [1.5, 1.5],
  default: [2, 1.5],
  lg: [2, 2],
  xl: [2.5, 2.5],
  "2xl": [3, 3.5],
};

/** What the mascot does for each status when no `mood` is given. */
export const MOOD_OF_STATUS: Record<Status, BotMood> = {
  working: "working",
  waiting: "attention",
  error: "error",
  done: "celebrating",
  idle: "idle",
};

/** A look's colour as a theme role: `accent` is the primary, each preset a categorical hue. */
export const AGENT_COLOR_OF_LOOK: Record<BotColor, string> = {
  accent: "var(--primary)",
  ember: "var(--cat-2)",
  ruby: "var(--cat-8)",
  jade: "var(--cat-6)",
  cobalt: "var(--cat-1)",
  amethyst: "var(--cat-7)",
  flamingo: "var(--cat-5)",
  lagoon: "var(--cat-3)",
  gold: "var(--cat-4)",
  ice: "var(--info)",
};

/** The identity colour of an agent: its own, else its look's, else the primary. */
export function agentColorOf(look?: BotLook, color?: string): string {
  return color ?? (look ? AGENT_COLOR_OF_LOOK[look.color] : "var(--primary)");
}

/** "Ada Lovelace" → "AL"; "reviewer" → "RE". */
export function initialsOf(name: string): string {
  const words = name
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return (words[0] ?? "").slice(0, 2).toUpperCase();
  return `${words[0]?.[0] ?? ""}${words.at(-1)?.[0] ?? ""}`.toUpperCase();
}

const RING_COLOR: Record<Exclude<Status, "idle">, string> = {
  working: "var(--primary)",
  waiting: "var(--warning)",
  error: "var(--destructive)",
  done: "var(--success)",
};

/** Keeps only a ring `t` px thick at the edge of the box. */
const ringMask = (t: number) =>
  `radial-gradient(farthest-side, transparent calc(100% - ${t}px), black calc(100% - ${t - 0.75}px))`;

const LOOP = Number.POSITIVE_INFINITY;

function AgentAvatarRing({ status, size }: { status: Status; size: AgentAvatarSize }) {
  const preset = useMotionPreset();
  if (status === "idle") return null;
  const [thickness, gap] = RING[size];
  const color = RING_COLOR[status];
  const mask = ringMask(thickness);
  const layer = "pointer-events-none absolute rounded-full";
  const box = { inset: -(thickness + gap), mask, WebkitMask: mask };
  const still = preset.reduced;
  return (
    <span aria-hidden="true" data-slot="agent-avatar-ring" data-status={status} className="contents">
      <span
        className={layer}
        style={{
          ...box,
          background: `color-mix(in oklab, ${color} ${status === "working" ? 16 : 60}%, transparent)`,
        }}
      />
      {status === "working" ? (
        <motion.span
          className={layer}
          style={{
            ...box,
            background: `conic-gradient(from 0deg, transparent 0turn, color-mix(in oklab, ${color} 25%, transparent) 0.4turn, ${color} 0.97turn, transparent 1turn)`,
          }}
          initial={{ rotate: 0 }}
          animate={still ? { rotate: 0 } : { rotate: 360 }}
          transition={still ? { duration: 0 } : { duration: 1.4, ease: "linear", repeat: LOOP }}
        />
      ) : null}
      {status === "waiting" && !still ? (
        <motion.span
          className={layer}
          style={{ ...box, background: color }}
          initial={{ opacity: 0.2 }}
          animate={{ opacity: [0.2, 0.95, 0.2] }}
          transition={{ duration: preset.duration.slower * 4, ease: "easeInOut", repeat: LOOP }}
        />
      ) : null}
      {status === "done" && !still ? (
        <motion.span
          className={layer}
          style={{ inset: -(thickness + gap), boxShadow: `0 0 0 ${thickness}px ${color}` }}
          initial={{ opacity: 0.9, scale: 1 }}
          animate={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: preset.duration.slower * 1.6, ease: preset.ease.enter }}
        />
      ) : null}
    </span>
  );
}

export interface AgentAvatarProps extends Omit<React.ComponentProps<"span">, "children" | "color"> {
  name: string;
  look?: BotLook;
  /** A persona: the face is drawn in its design (pixel, morph, paper…) instead of the mascot. */
  persona?: PersonaLook;
  src?: string;
  size?: AgentAvatarSize;
  status?: Status;
  /** How the status shows: an animated ring (default), a dot, or not at all. */
  indicator?: AgentAvatarIndicator;
  mood?: BotMood;
  animate?: "hover" | "always" | "never";
  /** Wakes the mascot as a hover would: give it the parent card's hover. */
  awake?: boolean;
  /** How the mascot is painted (`dots`, `dither`, `pixel`, `morph`, `lowpoly`, `crt`). */
  render?: BotRender;
  seed?: number;
  colors?: Partial<BotColors>;
  /** The tint behind the face, a CSS colour; the look's colour by default. */
  color?: string;
  /** Material effect modifier (also guides mascot paint style when `render` is unset). Default `"inherit"`. */
  effect?: EffectProp;
  /** The status words for screen readers. */
  statusLabels?: Partial<Record<Status, string>>;
}

const STATUS_WORDS: Record<Status, string> = {
  working: "working",
  waiting: "waiting",
  error: "error",
  done: "done",
  idle: "idle",
};

function AgentAvatar({
  name,
  look,
  persona,
  src,
  size = "default",
  status,
  indicator = "ring",
  mood,
  animate = "hover",
  awake,
  render,
  seed,
  colors,
  color,
  effect = "inherit",
  statusLabels,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  ...props
}: AgentAvatarProps) {
  const preset = useMotionPreset();
  const activeEffect = useActiveEffect(effect);
  const resolvedRender: BotRender | undefined =
    render ?? (activeEffect === "dither" ? "dither" : activeEffect === "dot" ? "dots" : undefined);
  const [hover, setHover] = React.useState(false);
  const px = PX[size];
  const woken = hover || awake === true;
  const moving = animate === "always" || (animate === "hover" && woken);
  const shake = status === "error" && indicator === "ring" && !preset.reduced;
  const words = status ? (statusLabels?.[status] ?? STATUS_WORDS[status]) : undefined;
  return (
    <motion.span
      data-slot="agent-avatar"
      data-size={size}
      data-status={status}
      data-awake={woken || undefined}
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={
        {
          "--agent-color": color ?? (persona ? personaColorOf(persona) : agentColorOf(look)),
          ...style,
        } as React.CSSProperties
      }
      initial={false}
      animate={shake ? { x: [0, -2.5, 2.5, -1.5, 1.5, 0] } : { x: 0 }}
      transition={{ duration: preset.duration.slower, ease: preset.ease.standard }}
      onPointerEnter={(event) => {
        setHover(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setHover(false);
        onPointerLeave?.(event);
      }}
      {...(props as React.ComponentProps<typeof motion.span>)}
    >
      {status && indicator === "ring" ? <AgentAvatarRing status={status} size={size} /> : null}
      <Avatar
        size={size === "sm" ? "sm" : size === "default" ? "default" : "lg"}
        role="img"
        aria-label={words ? `${name}, ${words}` : name}
        {...effectProps(effect)}
        className={cn(
          "ring-1 ring-[color-mix(in_oklab,var(--agent-color)_24%,transparent)] ring-inset",
          effectClass(effect),
        )}
        style={{
          width: px,
          height: px,
          background:
            "radial-gradient(circle at 50% 26%, color-mix(in oklab, var(--agent-color) 28%, var(--card)), color-mix(in oklab, var(--agent-color) 9%, var(--muted)) 74%)",
        }}
      >
        {persona ? (
          <span
            data-slot="agent-avatar-persona"
            className={cn(
              "grid size-full place-items-center transition-transform duration-slow ease-enter",
              woken && "scale-[1.08]",
            )}
          >
            <Persona
              look={persona}
              mood={mood ?? (status ? MOOD_OF_STATUS[status] : "idle")}
              framing="head"
              size={px}
              frozen={!moving}
              seed={seed ?? name.length}
            />
          </span>
        ) : look ? (
          <span
            data-slot="agent-avatar-mascot"
            className={cn(
              "grid size-full place-items-center transition-transform duration-slow ease-enter",
              woken && "scale-[1.08]",
            )}
          >
            <AgentMascot
              look={look}
              mood={mood ?? (status ? MOOD_OF_STATUS[status] : "idle")}
              framing="head"
              size={Math.round(px / 1.45)}
              frozen={moving ? undefined : true}
              seed={seed ?? name.length}
              {...(resolvedRender ? { render: resolvedRender } : {})}
              {...(colors ? { colors } : {})}
            />
          </span>
        ) : (
          <>
            {src ? <AvatarImage src={src} alt="" /> : null}
            <AvatarFallback
              className={cn(
                "bg-transparent font-medium text-[color-mix(in_oklab,var(--agent-color)_65%,var(--foreground))]",
                size === "sm" && "text-[0.625rem]",
                size === "xl" && "text-base",
                size === "2xl" && "text-2xl",
              )}
            >
              {initialsOf(name)}
            </AvatarFallback>
          </>
        )}
      </Avatar>
      {status && indicator === "dot" ? (
        <span
          data-slot="agent-avatar-status"
          className="absolute -end-0.5 -bottom-0.5 inline-flex rounded-full bg-background p-px"
        >
          <StatusIndicator
            status={status}
            shape="dot"
            label="never"
            {...(statusLabels ? { labels: statusLabels } : {})}
          />
        </span>
      ) : null}
    </motion.span>
  );
}

export { AgentAvatar };
