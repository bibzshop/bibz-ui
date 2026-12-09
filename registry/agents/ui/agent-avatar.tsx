/**
 * AgentAvatar — an agent's face: its mascot's head, frozen (it moves on hover),
 * or a picture or initials when it has no look, with an optional status dot.
 * Adapted from Maestro (`features/agents-design/bot-badge.tsx`), Leo's own
 * code, on the library's `avatar` sizes and `status-indicator`.
 *
 *   <AgentAvatar name="Reviewer" look={look} status="working" />
 *   <AgentAvatar name="Ada Lovelace" src="/ada.png" size="lg" />
 *
 * Props: `name` (accessible name, and the initials), `look` (a mascot look;
 * without it `src`, then the initials), `src`, `size` (`sm` 24 | `default` 32
 * | `lg` 40 | `xl` 56 px), `status` (a dot in the status colour), `mood` (the
 * mascot's; follows `status` by default), `animate` (`hover` | `always` |
 * `never`), `seed`, `colors` (the mascot's colours).
 */
import * as React from "react";

import {
  AgentMascot,
  type BotColors,
  type BotLook,
  type BotMood,
} from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { type Status, StatusIndicator } from "@/registry/base/ui/status-indicator";
import { cn } from "@/registry/core/lib/utils";

export type AgentAvatarSize = "sm" | "default" | "lg" | "xl";

const PX: Record<AgentAvatarSize, number> = { sm: 24, default: 32, lg: 40, xl: 56 };

/** What the mascot does for each status when no `mood` is given. */
export const MOOD_OF_STATUS: Record<Status, BotMood> = {
  working: "working",
  waiting: "attention",
  error: "error",
  done: "celebrating",
  idle: "idle",
};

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

export interface AgentAvatarProps extends Omit<React.ComponentProps<"span">, "children"> {
  name: string;
  look?: BotLook;
  src?: string;
  size?: AgentAvatarSize;
  status?: Status;
  mood?: BotMood;
  animate?: "hover" | "always" | "never";
  seed?: number;
  colors?: Partial<BotColors>;
  /** The status words for screen readers. */
  statusLabels?: Partial<Record<Status, string>>;
}

function AgentAvatar({
  name,
  look,
  src,
  size = "default",
  status,
  mood,
  animate = "hover",
  seed,
  colors,
  statusLabels,
  className,
  onPointerEnter,
  onPointerLeave,
  ...props
}: AgentAvatarProps) {
  const [hover, setHover] = React.useState(false);
  const px = PX[size];
  const moving = animate === "always" || (animate === "hover" && hover);
  return (
    <span
      data-slot="agent-avatar"
      data-size={size}
      data-status={status}
      className={cn("relative inline-flex shrink-0", className)}
      onPointerEnter={(event) => {
        setHover(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setHover(false);
        onPointerLeave?.(event);
      }}
      {...props}
    >
      <Avatar
        size={size === "xl" ? "lg" : size}
        className={cn("bg-muted", size === "xl" && "data-[size=lg]:size-14")}
        role="img"
        aria-label={name}
      >
        {look ? (
          <span data-slot="agent-avatar-mascot" className="grid size-full place-items-center">
            <AgentMascot
              look={look}
              mood={mood ?? (status ? MOOD_OF_STATUS[status] : "idle")}
              framing="head"
              size={Math.round(px / 1.45)}
              frozen={moving ? undefined : true}
              seed={seed ?? name.length}
              {...(colors ? { colors } : {})}
            />
          </span>
        ) : (
          <>
            {src ? <AvatarImage src={src} alt="" /> : null}
            <AvatarFallback
              className={cn("font-medium", size === "sm" && "text-[0.625rem]", size === "xl" && "text-base")}
            >
              {initialsOf(name)}
            </AvatarFallback>
          </>
        )}
      </Avatar>
      {status ? (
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
    </span>
  );
}

export { AgentAvatar };
