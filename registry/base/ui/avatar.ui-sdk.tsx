"use client";

/**
 * Avatar — a user picture with a fallback, size scale, live presence status dot, ring, and material effects.
 * The photo is drawn in the page's render from 32px up (`picture`); smaller, it stays a photo.
 * Parts: Avatar (`size`, `status`, `ring`, `effect`), AvatarImage, AvatarFallback, AvatarBadge, AvatarGroup (`size`),
 * AvatarGroupCount. A data-driven stack with "+N" and tooltips: `avatar-group`.
 *
 * UI SDK twin of `avatar.tsx` (docs/primitives.md): same parts, props and classes;
 * `AvatarImage onLoadingStatusChange` and `AvatarFallback delayMs` keep Radix's names. Until it loads,
 * UI SDK keeps the image in the page, out of sight (Radix renders nothing).
 */
import {
  AvatarFallback as AvatarFallbackPrimitive,
  AvatarImage as AvatarImagePrimitive,
  Avatar as AvatarPrimitive,
} from "@ui-sdk/react/avatar";
import * as React from "react";
import { PICTURE_IMAGE_CLASS, PictureMarks } from "@/registry/base/ui/picture";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type AvatarSize = "xs" | "sm" | "md" | "default" | "lg" | "xl";
export type AvatarStatus = "online" | "offline" | "busy" | "away";

const AVATAR_SIZE_CLASS: Record<AvatarSize, string> = {
  xs: "size-5",
  sm: "size-6",
  md: "size-8",
  default: "size-8",
  lg: "size-10",
  xl: "size-12",
};

const AVATAR_STATUS_COLOR: Record<AvatarStatus, string> = {
  online: "bg-success",
  // Hollow: absence is a shape, not only a colour.
  offline: "bg-(--avatar-ground,var(--background)) inset-ring-2 inset-ring-muted-foreground",
  busy: "bg-destructive",
  away: "bg-warning",
};

const AVATAR_STATUS_LABEL: Record<AvatarStatus, string> = {
  online: "Online",
  offline: "Offline",
  busy: "Busy",
  away: "Away",
};

/** The size an AvatarGroup gives the avatars it holds. */
const AvatarSizeContext = React.createContext<AvatarSize | undefined>(undefined);

type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";

/** UI SDK reports the loading status on the root; Radix on the image, which registers its callback here. */
const LoadingStatusContext = React.createContext<React.RefObject<
  ((status: ImageLoadingStatus) => void) | undefined
> | null>(null);

export interface AvatarProps extends React.ComponentProps<"span"> {
  asChild?: boolean;
  size?: AvatarSize;
  /** Optional presence indicator dot (`online` | `offline` | `busy` | `away`). */
  status?: AvatarStatus;
  /** Renders a crisp ring around the avatar. */
  ring?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Avatar({ className, size: sizeProp, status, ring = false, effect, asChild, children, ...props }: AvatarProps) {
  const groupSize = React.useContext(AvatarSizeContext);
  const onLoadingStatusChange = React.useRef<(status: ImageLoadingStatus) => void>(undefined);
  const size = sizeProp ?? groupSize ?? "default";
  return (
    <LoadingStatusContext.Provider value={onLoadingStatusChange}>
      <AvatarPrimitive
        data-slot="avatar"
        data-size={size}
        data-status={status}
        data-fx-no-clip={status ? "" : undefined}
        onLoadingStatusChange={(next) => onLoadingStatusChange.current?.(next)}
        render={renderPart("span", { asChild, children })}
        {...effectProps(effect)}
        className={cn(
          "group/avatar relative flex shrink-0 rounded-full select-none in-data-[slot=card]:[--avatar-ground:var(--card)]",
          status ? "overflow-visible" : "overflow-hidden",
          AVATAR_SIZE_CLASS[size],
          ring && "ring-2 ring-primary ring-offset-2 ring-offset-(--avatar-ground,var(--background))",
          effectClass(effect),
          className,
        )}
        {...props}
      >
        {asChild ? undefined : children}
        {!asChild && status ? (
          <span
            data-slot="avatar-status"
            data-status={status}
            role="img"
            aria-label={AVATAR_STATUS_LABEL[status]}
            className={cn(
              "absolute right-0 bottom-0 z-10 block rounded-full ring-2 ring-(--avatar-ground,var(--background))",
              AVATAR_STATUS_COLOR[status],
              size === "xs" && "size-1.5",
              size === "sm" && "size-2",
              (size === "md" || size === "default") && "size-2.5",
              size === "lg" && "size-3",
              size === "xl" && "size-3.5",
            )}
          />
        ) : null}
      </AvatarPrimitive>
    </LoadingStatusContext.Provider>
  );
}

function AvatarImage({
  className,
  onLoadingStatusChange,
  asChild,
  children,
  ...props
}: React.ComponentProps<"img"> & {
  asChild?: boolean;
  onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
}) {
  const statusRef = React.useContext(LoadingStatusContext);
  React.useEffect(() => {
    if (!statusRef) return;
    statusRef.current = onLoadingStatusChange;
    return () => {
      statusRef.current = undefined;
    };
  }, [statusRef, onLoadingStatusChange]);
  return (
    <>
      <AvatarImagePrimitive
        data-slot="avatar-image"
        render={asChild ? renderPart("img", { asChild, children }) : undefined}
        className={cn(
          "aspect-square size-full rounded-full object-cover outline outline-1 -outline-offset-1 outline-foreground/10",
          PICTURE_IMAGE_CLASS,
          className,
        )}
        {...props}
      />
      <PictureMarks className="rounded-full" />
    </>
  );
}

function AvatarFallback({
  className,
  delayMs,
  asChild,
  children,
  ...props
}: React.ComponentProps<"span"> & { delayMs?: number; asChild?: boolean }) {
  return (
    <AvatarFallbackPrimitive
      data-slot="avatar-fallback"
      delay={delayMs}
      render={renderPart("span", { asChild, children })}
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-xs font-medium tracking-wide text-muted-foreground outline outline-1 -outline-offset-1 outline-(--badge-line) group-data-[size=xs]/avatar:text-2xs group-data-[size=sm]/avatar:text-2xs group-data-[size=lg]/avatar:text-sm group-data-[size=xl]/avatar:text-base",
        className,
      )}
      {...props}
    >
      {asChild ? undefined : children}
    </AvatarFallbackPrimitive>
  );
}

function AvatarBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-(--avatar-ground,var(--background)) select-none",
        "group-data-[size=xs]/avatar:size-1.5 group-data-[size=xs]/avatar:[&>svg]:hidden",
        "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=md]/avatar:size-2.5 group-data-[size=md]/avatar:[&>svg]:size-2",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        "group-data-[size=xl]/avatar:size-3.5 group-data-[size=xl]/avatar:[&>svg]:size-2.5",
        className,
      )}
      {...props}
    />
  );
}

function AvatarGroup({ className, size, ...props }: React.ComponentProps<"div"> & { size?: AvatarSize }) {
  return (
    <AvatarSizeContext.Provider value={size}>
      <div
        data-slot="avatar-group"
        data-size={size}
        className={cn(
          "group/avatar-group flex -space-x-1.5 data-[size=xs]:-space-x-0.5 data-[size=sm]:-space-x-0.5 data-[size=lg]:-space-x-2 data-[size=xl]:-space-x-2.5 *:transition-[translate] *:duration-(--nerve-release) *:ease-(--nerve-ease-release) *:hover:z-10 *:hover:-translate-y-0.5 *:focus-visible:z-10 motion-reduced:*:hover:translate-y-0 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-(--avatar-ground,var(--background))",
          className,
        )}
        {...props}
      />
    </AvatarSizeContext.Provider>
  );
}

function AvatarGroupCount({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground tabular-nums outline outline-1 -outline-offset-1 outline-(--badge-line) ring-2 ring-(--avatar-ground,var(--background)) group-has-data-[size=xs]/avatar-group:size-5 group-has-data-[size=xs]/avatar-group:text-2xs group-has-data-[size=sm]/avatar-group:size-6 group-has-data-[size=sm]/avatar-group:text-2xs group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=xl]/avatar-group:size-12 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className,
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, type AvatarSize };
