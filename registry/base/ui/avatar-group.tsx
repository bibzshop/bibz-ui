"use client";

/**
 * Avatar group — overlapping avatars with a "+N" overflow and a tooltip per person.
 * Built on `avatar`'s AvatarGroup and AvatarGroupCount.
 * Parts: AvatarStack (data-driven: `people`, `max`, `size`, `tooltip`), AvatarGroupItem (one avatar
 * with its tooltip), AvatarGroupOverflow (the "+N", listing the hidden names in its tooltip).
 */
import type * as React from "react";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  type AvatarSize,
} from "@/registry/base/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export interface AvatarPerson {
  /** Unique key; defaults to `name`. */
  id?: string;
  name: string;
  src?: string;
  /** Initials by default. */
  fallback?: React.ReactNode;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

const FOCUS = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** One person: the avatar, named for screen readers, with a tooltip unless `tooltip` is false. */
function AvatarGroupItem({
  name,
  src,
  fallback,
  tooltip = true,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Avatar>, "children"> & AvatarPerson & { tooltip?: boolean }) {
  const avatar = (
    <Avatar
      // Set here, not left to Avatar: a TooltipTrigger `asChild` would pass its own `data-slot` down.
      data-slot="avatar"
      role="img"
      aria-label={name}
      tabIndex={tooltip ? 0 : undefined}
      className={cn(FOCUS, className)}
      {...props}
    >
      {src ? <AvatarImage src={src} alt="" /> : null}
      <AvatarFallback>{fallback ?? initials(name)}</AvatarFallback>
    </Avatar>
  );
  if (!tooltip) return avatar;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{avatar}</TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
}

/** The "+N" chip; with `names`, a tooltip lists who is hidden. */
function AvatarGroupOverflow({
  count,
  names,
  className,
  ...props
}: React.ComponentProps<typeof AvatarGroupCount> & { count: number; names?: readonly string[] }) {
  const chip = (
    <AvatarGroupCount
      data-slot="avatar-group-count"
      role="img"
      aria-label={`${count} more`}
      tabIndex={names?.length ? 0 : undefined}
      className={cn("text-xs font-medium", FOCUS, className)}
      {...props}
    >
      +{count}
    </AvatarGroupCount>
  );
  if (!names?.length) return chip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{chip}</TooltipTrigger>
      <TooltipContent className="max-w-56">{names.join(", ")}</TooltipContent>
    </Tooltip>
  );
}

export interface AvatarStackProps extends Omit<React.ComponentProps<typeof AvatarGroup>, "children"> {
  people: readonly AvatarPerson[];
  /** Avatars shown before the "+N". */
  max?: number;
  size?: AvatarSize;
  /** A tooltip with each name, and the hidden names on the "+N". */
  tooltip?: boolean;
  /** Material surface effect modifier applied to each avatar. */
  effect?: EffectProp;
}

function AvatarStack({ people, max = 4, size, tooltip = true, effect, className, ...props }: AvatarStackProps) {
  // "+1" would take the place of the one avatar it hides: show it instead.
  const shown = people.length > max + 1 ? people.slice(0, max) : people;
  const hidden = people.slice(shown.length);
  return (
    <TooltipProvider>
      <AvatarGroup size={size} className={className} {...props}>
        {shown.map((person) => (
          <AvatarGroupItem
            key={person.id ?? person.name}
            name={person.name}
            src={person.src}
            fallback={person.fallback}
            tooltip={tooltip}
            effect={effect}
          />
        ))}
        {hidden.length > 0 ? (
          <AvatarGroupOverflow count={hidden.length} names={tooltip ? hidden.map((p) => p.name) : undefined} />
        ) : null}
      </AvatarGroup>
    </TooltipProvider>
  );
}

export { AvatarStack, AvatarGroupItem, AvatarGroupOverflow };
