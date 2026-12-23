/**
 * Poster card — a card led by a tall image: a film, a book, an album, a game.
 *
 * A pattern, not a primitive: it is the base `Card` composed with an
 * `AspectRatio`, and adds only what a poster needs (the media frame, a corner
 * slot, an overlay revealed on hover). Every part takes `className`; the root
 * takes `asChild` to become a link.
 *
 *   <PosterCard asChild>
 *     <a href="/films/42">
 *       <PosterCardMedia src={poster} />
 *       <PosterCardContent>
 *         <PosterCardTitle>Arrival</PosterCardTitle>
 *         <PosterCardMeta>2016 · Sci-fi</PosterCardMeta>
 *       </PosterCardContent>
 *     </a>
 *   </PosterCard>
 *
 * The media is an image by `src` (a `picture`: drawn in the page's render, itself again on hover) or
 * any child.
 *
 * Parts: PosterCard, PosterCardMedia (`src`, `alt`, `ratio`, default 2/3, `tone`, `reveal`), PosterCardCorner
 * (`side`), PosterCardOverlay, PosterCardContent, PosterCardTitle, PosterCardMeta.
 */
import type * as React from "react";

import { AspectRatio } from "@/registry/base/ui/aspect-ratio";
import { Card, type CardProps } from "@/registry/base/ui/card";
import { Picture, type PictureProps } from "@/registry/base/ui/picture";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export type PosterCardHoverStyle = "zoom" | "lift" | "none";
export type PosterCardRatio = number | "poster" | "square" | "video" | "portrait";

const RATIO_PRESETS: Record<Exclude<PosterCardRatio, number>, number> = {
  poster: 2 / 3,
  portrait: 3 / 4,
  square: 1,
  video: 16 / 9,
};

export interface PosterCardProps extends CardProps {
  /** Hover feedback style (`zoom` | `lift` | `none`). Defaults to `zoom`. */
  hoverStyle?: PosterCardHoverStyle;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function PosterCard({
  className,
  hoverStyle = "zoom",
  padding = "none",
  interactive,
  effect,
  ...props
}: PosterCardProps) {
  return (
    <Card
      data-slot="poster-card"
      data-hover-style={hoverStyle}
      effect={effect}
      padding={padding}
      interactive={interactive ?? hoverStyle === "lift"}
      className={cn(
        "group/poster relative outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    />
  );
}

/** The image frame. Children fill it (`img`, `video`, a gradient, an effect) and zoom slightly on hover. */
function PosterCardMedia({
  className,
  ratio = 2 / 3,
  src,
  alt = "",
  tone,
  reveal = true,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  ratio?: PosterCardRatio;
  /** An image, drawn in the page's render. Children then go over it. */
  src?: string;
  alt?: string;
  tone?: PictureProps["tone"];
  /** With `src`: the picture itself comes back under the pointer. Default true. */
  reveal?: boolean;
}) {
  const numericRatio = typeof ratio === "number" ? ratio : RATIO_PRESETS[ratio];
  return (
    <div
      data-slot="poster-card-media"
      className={cn(
        // Rounded here, not on the card: the card stays free to lift its shadow.
        "relative overflow-hidden bg-muted first:rounded-t-[max(0px,calc(var(--card-radius)-1px))] last:rounded-b-[max(0px,calc(var(--card-radius)-1px))]",
        className,
      )}
      {...props}
    >
      <AspectRatio
        ratio={numericRatio}
        className="transition-transform duration-slow ease-enter group-data-[hover-style=zoom]/poster:group-hover/poster:scale-[1.04] motion-reduced:transition-none [&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover"
      >
        {src ? (
          <Picture
            src={src}
            alt={alt}
            tone={tone}
            reveal={reveal}
            radius="none"
            className="size-full"
            imageClassName="h-full"
          />
        ) : null}
        {src ? null : children}
      </AspectRatio>
      {src ? children : null}
    </div>
  );
}

/** A slot pinned to a corner of the media: a rating, a "New" badge, a bookmark button. */
function PosterCardCorner({
  className,
  side = "top-end",
  ...props
}: React.ComponentProps<"div"> & { side?: "top-start" | "top-end" | "bottom-start" | "bottom-end" }) {
  return (
    <div
      data-slot="poster-card-corner"
      data-side={side}
      className={cn(
        "absolute z-10 flex items-center gap-1.5 data-[side=bottom-end]:end-2 data-[side=bottom-end]:bottom-2 data-[side=bottom-start]:start-2 data-[side=bottom-start]:bottom-2 data-[side=top-end]:end-2 data-[side=top-end]:top-2 data-[side=top-start]:start-2 data-[side=top-start]:top-2",
        className,
      )}
      {...props}
    />
  );
}

/** Content laid over the bottom of the media, on a themed backdrop; shown on hover or focus (`always` keeps it visible, and so does a touch screen). */
function PosterCardOverlay({
  className,
  always = false,
  ...props
}: React.ComponentProps<"div"> & { always?: boolean }) {
  return (
    <div
      data-slot="poster-card-overlay"
      data-always={always || undefined}
      className={cn(
        "absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 bg-linear-to-t from-background/95 via-background/80 to-transparent p-3 pt-12 text-foreground opacity-0 transition-opacity duration-base ease-enter group-focus-within/poster:opacity-100 group-hover/poster:opacity-100 data-always:opacity-100 pointer-coarse:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

function PosterCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="poster-card-content" className={cn("flex flex-col gap-0.5 px-3.5 py-3", className)} {...props} />
  );
}

function PosterCardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="poster-card-title"
      className={cn("type-display truncate text-sm leading-5 font-heading", className)}
      {...props}
    />
  );
}

function PosterCardMeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="poster-card-meta" className={cn("truncate text-xs text-muted-foreground", className)} {...props} />
  );
}

export {
  PosterCard,
  PosterCardContent,
  PosterCardCorner,
  PosterCardMedia,
  PosterCardMeta,
  PosterCardOverlay,
  PosterCardTitle,
};
