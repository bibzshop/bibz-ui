/**
 * Card — a panel made of parts, on one of five grounds.
 *
 *   default   the style's own card: its line, its sheen, its depth
 *   elevated  one level up: no outline, the shadow of what floats (in dark, a lighter plane)
 *   outline   a line and nothing else, the page shows through
 *   sunken    a well: a card inside a card, a quiet aside
 *   ghost     no ground at rest, one under the pointer when interactive
 *
 * Parts: Card, CardHeader, CardTitle, CardDescription, CardAction, CardMedia, CardContent, CardFooter.
 * Props on Card: `variant`, `padding`, `interactive` (lifts under the pointer), `effect`, `asChild`.
 * CardMedia takes any child, or an image by `src` and `alt`, drawn in the page's render; `inset` sets it
 * inside the card, its corners nested in the card's. A `border-t` on the footer or a `border-b` on the
 * header draws a rule with the same air on both sides.
 *
 *   ┌──────────────────────┐
 *   │▓▓▓▓▓▓▓ media ▓▓▓▓▓▓▓▓│
 *   │ Title          action│
 *   │ description          │
 *   │ content              │
 *   │ footer               │
 *   └──────────────────────┘
 */

import type * as React from "react";
import { Picture, type PictureProps } from "@/registry/base/ui/picture";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type CardVariant = "default" | "elevated" | "outline" | "sunken" | "ghost" | "interactive";
export type CardPadding = "none" | "sm" | "md" | "lg";

const CARD_VARIANT_CLASS: Record<CardVariant, string> = {
  default: "border bg-card text-card-foreground shadow-(--card-shadow) surface-card",
  elevated: "border border-transparent bg-surface-overlay text-card-foreground shadow-overlay surface-overlay",
  outline: "border border-line bg-transparent text-card-foreground shadow-none",
  sunken: "border border-line-subtle bg-surface-sunken text-card-foreground shadow-sunken surface-sunken",
  ghost: "border border-transparent bg-transparent text-card-foreground shadow-none",
  interactive: "border bg-card text-card-foreground shadow-(--card-shadow) surface-card",
};

/** One air for every part: `--card-px` and `--card-py` are read by the header, the content, the footer and the media. */
const CARD_PADDING_CLASS: Record<CardPadding, string> = {
  none: "gap-0 py-0 [--card-px:0px] [--card-py:0px]",
  sm: "gap-3 py-4 [--card-px:--spacing(4)] [--card-py:--spacing(4)]",
  md: "gap-6 py-6 [--card-px:--spacing(6)] [--card-py:--spacing(6)]",
  lg: "gap-7 py-8 [--card-px:--spacing(8)] [--card-py:--spacing(8)]",
};

/** Up by the style's lift. The deeper shadow is a layer that fades in: a blur is never animated. */
const INTERACTIVE_CLASS =
  "relative isolate cursor-pointer outline-none transition-[translate,border-color,background-color] duration-base ease-enter after:pointer-events-none after:absolute after:inset-0 after:-z-1 after:rounded-[inherit] after:opacity-0 after:shadow-overlay after:transition-opacity after:duration-base hover:-translate-y-(--motion-lift) hover:after:opacity-100 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:translate-y-0 active:duration-(--nerve-press) active:after:opacity-0 motion-reduced:hover:translate-y-0";

export interface CardProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
  /** Visual surface treatment (`default` | `elevated` | `outline` | `sunken` | `ghost`; `interactive` = default, interactive). */
  variant?: CardVariant;
  /** Internal spacing scale (`none` | `sm` | `md` | `lg`). Defaults to `md`. */
  padding?: CardPadding;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: EffectProp;
  /** Adds tactile hover lift, border emphasis, and focus-visible ring for clickable cards. */
  interactive?: boolean;
}

function Card({
  className,
  asChild = false,
  variant = "default",
  padding = "md",
  effect,
  interactive = false,
  ...props
}: CardProps) {
  const Comp = asChild ? Slot : "div";
  const isInteractive = interactive || variant === "interactive";
  return (
    <Comp
      data-slot="card"
      data-variant={variant}
      data-padding={padding}
      data-interactive={isInteractive ? "" : undefined}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "flex flex-col rounded-(--card-radius)",
        CARD_VARIANT_CLASS[variant],
        CARD_PADDING_CLASS[padding],
        isInteractive && INTERACTIVE_CLASS,
        isInteractive && (variant === "ghost" ? "after:hidden hover:bg-accent/60" : "hover:border-line-strong"),
        isInteractive && variant === "outline" && "hover:bg-card",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-(--card-px,--spacing(6)) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-action]:gap-x-4 [.border-b]:pb-(--card-py,--spacing(6))",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("type-display leading-tight font-heading text-balance", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm leading-normal text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        // Centred on the title whatever its height; the margins keep a button from growing the row.
        "col-start-2 row-start-1 -my-[min(--spacing(2.5),calc(var(--card-py,--spacing(6))/2))] self-center justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

export interface CardMediaProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** An image instead of children, drawn in the page's render (`picture`). */
  src?: string;
  alt?: string;
  /** With `src`: width over height. Default 16 / 9. */
  ratio?: number | string;
  /** With `src`: the theme's two inks, or the photo's own colours. */
  tone?: PictureProps["tone"];
  /** With `src`: the photo itself comes back when the card is hovered. */
  reveal?: boolean;
  /** Set inside the card, with corners nested in its own, instead of reaching its edges. */
  inset?: boolean;
}

function CardMedia({
  className,
  src,
  alt = "",
  ratio = 16 / 9,
  tone,
  reveal,
  inset = false,
  children,
  ...props
}: CardMediaProps) {
  return (
    <div
      data-slot="card-media"
      data-inset={inset || undefined}
      className={cn(
        "relative overflow-hidden [&_img]:block [&_img]:w-full [&_img]:object-cover",
        inset
          ? "mx-(--media-gap) rounded-[max(2px,calc(var(--card-radius)-var(--media-gap)-1px))] [--media-gap:--spacing(1.5)] first:-mt-[calc(var(--card-py,0px)-var(--media-gap))] last:-mb-[calc(var(--card-py,0px)-var(--media-gap))]"
          : "first:-mt-(--card-py) first:rounded-t-[max(0px,calc(var(--card-radius)-1px))] last:-mb-(--card-py) last:rounded-b-[max(0px,calc(var(--card-radius)-1px))]",
        className,
      )}
      {...props}
    >
      {src ? <Picture src={src} alt={alt} ratio={ratio} tone={tone} reveal={reveal} radius="inherit" /> : null}
      {children}
    </div>
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-(--card-px,--spacing(6))", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center gap-2 px-(--card-px,--spacing(6)) [.border-t]:pt-(--card-py,--spacing(6))",
        className,
      )}
      {...props}
    />
  );
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardMedia, CardTitle };
