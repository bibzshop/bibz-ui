"use client";

/**
 * Whiteboard collaborators — who is on the board, as an avatar stack, from
 * props: no server, no socket. With `cursors`, each collaborator's `pointer`
 * (scene coordinates) is drawn on the canvas with their name. Excalidraw picks
 * each person's colour from their `id`; the avatar's ring wears the same one.
 * Parts: WhiteboardCollaborators (`collaborators`, `max`, `size`, `cursors`),
 * WhiteboardCollaborator (one avatar ringed with its colour, with a tooltip).
 *
 *   <WhiteboardCanvas topRight={<WhiteboardCollaborators collaborators={people} />} />
 */
import type { Collaborator, SocketId } from "@excalidraw/excalidraw/types";
import * as React from "react";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  type AvatarSize,
} from "@/registry/base/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { cn } from "@/registry/core/lib/utils";
import { useWhiteboard } from "@/registry/whiteboard/ui/whiteboard/whiteboard";

export interface WhiteboardPresence {
  id: string;
  name: string;
  avatarUrl?: string;
  /** Pointer in scene coordinates; drawn when `cursors` is on. */
  pointer?: { x: number; y: number };
  /** Away: dimmed avatar, idle cursor. */
  idle?: boolean;
}

/** Excalidraw's colour for a collaborator id (its `getClientColor`), so ring and cursor match. */
function collaboratorColor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash << 5) - hash + id.charCodeAt(i);
  return `hsl(${(Math.abs(hash) % 37) * 10}, 100%, 83%)`;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

export interface WhiteboardCollaboratorProps extends Omit<React.ComponentProps<typeof Avatar>, "children"> {
  person: WhiteboardPresence;
  tooltip?: boolean;
}

function WhiteboardCollaborator({ person, tooltip = true, className, style, ...props }: WhiteboardCollaboratorProps) {
  const avatar = (
    <Avatar
      data-slot="avatar"
      data-idle={person.idle || undefined}
      role="img"
      aria-label={person.idle ? `${person.name} (away)` : person.name}
      tabIndex={tooltip ? 0 : undefined}
      className={cn(
        "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-idle:opacity-50",
        "ring-offset-1 ring-offset-background ring-(--collaborator-color)!",
        className,
      )}
      style={{ "--collaborator-color": collaboratorColor(person.id), ...style } as React.CSSProperties}
      {...props}
    >
      {person.avatarUrl ? <AvatarImage src={person.avatarUrl} alt="" /> : null}
      <AvatarFallback>{initials(person.name)}</AvatarFallback>
    </Avatar>
  );
  if (!tooltip) return avatar;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{avatar}</TooltipTrigger>
      <TooltipContent>{person.idle ? `${person.name} · away` : person.name}</TooltipContent>
    </Tooltip>
  );
}

export interface WhiteboardCollaboratorsProps extends Omit<React.ComponentProps<typeof AvatarGroup>, "children"> {
  collaborators: readonly WhiteboardPresence[];
  /** Avatars before the "+N". */
  max?: number;
  size?: AvatarSize;
  /** Draw each collaborator's pointer on the canvas. Default true. */
  cursors?: boolean;
}

function WhiteboardCollaborators({
  collaborators,
  max = 4,
  size = "sm",
  cursors = true,
  className,
  ...props
}: WhiteboardCollaboratorsProps) {
  const { api } = useWhiteboard();

  React.useEffect(() => {
    if (!api) return;
    const map = new Map<SocketId, Collaborator>();
    if (cursors) {
      for (const person of collaborators) {
        map.set(person.id as SocketId, {
          id: person.id,
          username: person.name,
          avatarUrl: person.avatarUrl,
          pointer: person.pointer ? { ...person.pointer, tool: "pointer" } : undefined,
          userState: person.idle ? ("idle" as Collaborator["userState"]) : undefined,
        });
      }
    }
    api.updateScene({ collaborators: map });
    // Excalidraw resets the collaborators when it (re)initialises the scene: put them back.
    return api.onChange((_elements, appState) => {
      if (appState.collaborators !== map) api.updateScene({ collaborators: map });
    });
  }, [api, collaborators, cursors]);

  const shown = collaborators.length > max + 1 ? collaborators.slice(0, max) : collaborators;
  const hidden = collaborators.slice(shown.length);
  return (
    <TooltipProvider>
      <AvatarGroup
        size={size}
        data-slot="whiteboard-collaborators"
        aria-label={`${collaborators.length} on this board`}
        className={cn("items-center space-x-1! data-[size=xs]:space-x-1!", className)}
        {...props}
      >
        {shown.map((person) => (
          <WhiteboardCollaborator key={person.id} person={person} />
        ))}
        {hidden.length ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <AvatarGroupCount
                role="img"
                tabIndex={0}
                aria-label={`${hidden.length} more`}
                className="text-xs font-medium outline-none focus-visible:ring-ring/50"
              >
                +{hidden.length}
              </AvatarGroupCount>
            </TooltipTrigger>
            <TooltipContent className="max-w-56">{hidden.map((p) => p.name).join(", ")}</TooltipContent>
          </Tooltip>
        ) : null}
      </AvatarGroup>
    </TooltipProvider>
  );
}

export { collaboratorColor, WhiteboardCollaborator, WhiteboardCollaborators };
