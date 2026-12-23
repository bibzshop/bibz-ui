"use client";

/**
 * Whiteboard collaborators — who is on the board, as an avatar stack, from
 * props: no server, no socket. With `cursors`, each collaborator's `pointer`
 * (scene coordinates) is drawn over the canvas with their name, and glides from
 * one position to the next. A person has one colour, from their `id`: the disc
 * behind their initials and their cursor wear the same one.
 * Parts: WhiteboardCollaborators (`collaborators`, `max`, `size`, `cursors`),
 * WhiteboardCollaborator (one avatar in its colour, with a tooltip),
 * WhiteboardCursors (the cursors alone, `collaborators`).
 *
 *   <WhiteboardCanvas topRight={<WhiteboardCollaborators collaborators={people} />} />
 */
import * as React from "react";
import { createPortal } from "react-dom";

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
  /** Away: quiet avatar, quiet cursor. */
  idle?: boolean;
}

/** One colour per collaborator id: Excalidraw's own hue for it (its `getClientColor`). */
function collaboratorColor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash << 5) - hash + id.charCodeAt(i);
  return `hsl(${(Math.abs(hash) % 37) * 10}, 100%, 83%)`;
}

/**
 * The hue at one depth for everyone, with a paper white on it: a name reads the same on a yellow
 * person and on a blue one, on a light board and on a dark one.
 */
const personInk =
  "bg-[oklch(from_var(--collaborator-color)_0.54_0.17_h)] text-[oklch(from_var(--collaborator-color)_0.99_0.01_h)]";
const personQuiet = "bg-[color-mix(in_oklab,var(--collaborator-color)_22%,var(--muted))] text-muted-foreground";

const personColor = (id: string, style?: React.CSSProperties) =>
  ({ "--collaborator-color": collaboratorColor(id), ...style }) as React.CSSProperties;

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
      className={cn("outline-none focus-visible:ring-ring!", className)}
      style={personColor(person.id, style)}
      {...props}
    >
      {person.avatarUrl ? (
        <AvatarImage src={person.avatarUrl} alt="" className={person.idle ? "opacity-55 grayscale" : undefined} />
      ) : null}
      <AvatarFallback className={person.idle ? personQuiet : personInk}>{initials(person.name)}</AvatarFallback>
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

export interface WhiteboardCursorsProps extends React.ComponentProps<"div"> {
  collaborators: readonly WhiteboardPresence[];
}

/**
 * The pointers over the canvas, under Excalidraw's own bars. The layer carries the pan and the
 * zoom, written straight on the element: a pan moves everyone at once, without a render and
 * without a glide. Only a pointer that moved in the scene glides.
 */
function WhiteboardCursors({ collaborators, className, style, ...props }: WhiteboardCursorsProps) {
  const { api } = useWhiteboard();
  const anchor = React.useRef<HTMLSpanElement>(null);
  const layer = React.useRef<HTMLDivElement>(null);
  const [host, setHost] = React.useState<Element | null>(null);

  // The canvas is a stacking context of its own: inside it, the layer sits between the drawing and the bars.
  React.useEffect(() => {
    const board = anchor.current?.closest('[data-slot="whiteboard"]');
    setHost(board?.querySelector('[data-slot="whiteboard-canvas"]') ?? null);
  }, []);

  React.useLayoutEffect(() => {
    if (!api || !host) return;
    const place = (x: number, y: number, zoom: { value: number }) => {
      const el = layer.current;
      if (!el) return;
      el.style.transform = `translate(${x * zoom.value}px, ${y * zoom.value}px) scale(${zoom.value})`;
      el.style.setProperty("--unzoom", String(1 / zoom.value));
    };
    const { scrollX, scrollY, zoom } = api.getAppState();
    place(scrollX, scrollY, zoom);
    return api.onScrollChange(place);
  }, [api, host]);

  return (
    <>
      <span ref={anchor} hidden />
      {host
        ? createPortal(
            <div aria-hidden className="pointer-events-none absolute inset-0 z-3 overflow-hidden">
              <div
                ref={layer}
                data-slot="whiteboard-cursors"
                className={cn("absolute top-0 left-0 size-0 origin-top-left", className)}
                style={style}
                {...props}
              >
                {collaborators.map((person) =>
                  person.pointer ? (
                    <div
                      key={person.id}
                      data-slot="whiteboard-cursor"
                      data-idle={person.idle || undefined}
                      className="group/cursor absolute top-0 left-0 transition-[translate] duration-150 ease-out will-change-[translate] motion-reduced:transition-none"
                      style={personColor(person.id, { translate: `${person.pointer.x}px ${person.pointer.y}px` })}
                    >
                      <div className="flex origin-top-left scale-(--unzoom) items-start">
                        <svg
                          viewBox="0 0 16 18"
                          className="h-5 w-[1.125rem] shrink-0 fill-[oklch(from_var(--collaborator-color)_0.54_0.17_h)] stroke-background [stroke-width:1.5] group-data-idle/cursor:fill-[color-mix(in_oklab,var(--collaborator-color)_30%,var(--muted-foreground))]"
                        >
                          <path
                            d="M1.2 1.9c-.2-.7.5-1.3 1.1-1L14 6.7c.7.3.6 1.4-.1 1.6L9 9.6c-.2.1-.4.2-.5.4l-2.4 4.7c-.4.7-1.4.6-1.6-.2z"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span
                          className={cn(
                            "mt-4 -ml-1 rounded-(--badge-radius) px-1.5 py-0.5 text-2xs font-medium whitespace-nowrap",
                            person.idle ? personQuiet : personInk,
                          )}
                        >
                          {person.name}
                        </span>
                      </div>
                    </div>
                  ) : null,
                )}
              </div>
            </div>,
            host,
          )
        : null}
    </>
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
  const shown = collaborators.length > max + 1 ? collaborators.slice(0, max) : collaborators;
  const hidden = collaborators.slice(shown.length);
  return (
    <TooltipProvider>
      {cursors ? <WhiteboardCursors collaborators={collaborators} /> : null}
      <AvatarGroup
        size={size}
        data-slot="whiteboard-collaborators"
        aria-label={`${collaborators.length} on this board`}
        className={cn("items-center", className)}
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
                className="outline-none focus-visible:ring-ring!"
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

export { collaboratorColor, WhiteboardCollaborator, WhiteboardCollaborators, WhiteboardCursors };
