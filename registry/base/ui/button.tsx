"use client";

/**
 * Button — interactive action control with eight variants, eight sizes, material effects, and inline loading state.
 * Props: `variant`, `size`, `effect`, `loading`, `loadingText`, `asChild`, plus native `<button>` props.
 */
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";

import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-(--button-radius) text-sm font-medium whitespace-nowrap press transition-[transform,scale,box-shadow,background-color,border-color,color] duration-fast ease-standard active:scale-[0.97] active:duration-instant motion-reduced:active:scale-100 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&>svg]:transition-transform [&>svg]:duration-fast hover:[&>svg]:scale-[1.06] motion-reduced:hover:[&>svg]:scale-100",
  {
    variants: {
      variant: {
        // The filled variants carry the style's control relief; the quiet ones
        // (ghost, link, soft) keep a lighter presence.
        default:
          "bg-primary text-primary-foreground shadow-(--button-shadow) hover:bg-primary/90 active:shadow-(--button-shadow-active)",
        soft: "border border-primary/15 bg-primary/12 text-primary shadow-control-quiet hover:bg-primary/18 active:bg-primary/24",
        elevated:
          "border border-line bg-surface-raised text-foreground shadow-(--card-shadow) hover:-translate-y-px hover:border-line-strong active:translate-y-0 active:shadow-(--button-shadow-active) motion-reduced:hover:translate-y-0",
        destructive:
          "bg-destructive-fill text-destructive-foreground shadow-(--button-shadow) hover:bg-destructive-fill/90 focus-visible:ring-destructive/20 active:shadow-(--button-shadow-active) dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-control-outline shadow-(--button-shadow) hover:bg-control-outline-hover hover:text-accent-foreground active:shadow-(--button-shadow-active) dark:border-input",
        secondary:
          "bg-secondary text-secondary-foreground shadow-(--button-shadow) hover:bg-secondary/80 active:shadow-(--button-shadow-active)",
        ghost: "shadow-control-quiet hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 shadow-control-quiet hover:underline active:scale-100",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-(--button-radius) px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-(--button-radius) px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-(--button-radius) px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-(--button-radius) [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const BUTTON_EFFECT_POLISH: Record<ComponentEffect, string> = {
  none: "",
  glass: "border text-foreground hover:text-foreground",
  dither: "border",
  afterglow:
    "border overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-base before:ease-standard hover:before:opacity-100 before:bg-[radial-gradient(120px_circle_at_var(--fx-x,50%)_var(--fx-y,50%),color-mix(in_oklab,var(--primary)_28%,transparent),transparent_70%)]",
  grainient: "border",
  shimmer: "",
  dot: "border",
};

export interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
  /** Disables interaction and displays a spinning ring inline. */
  loading?: boolean;
  /** Optional label displayed beside the spinner while `loading` is true. */
  loadingText?: React.ReactNode;
}

function Button({
  className,
  variant = "default",
  size = "default",
  effect,
  loading = false,
  loadingText,
  asChild = false,
  disabled,
  children,
  onPointerMove,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const isDisabled = Boolean(disabled || loading);

  const handlePointerMove: React.PointerEventHandler<HTMLButtonElement> | undefined =
    effect === "afterglow"
      ? (event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty("--fx-x", `${event.clientX - rect.left}px`);
          event.currentTarget.style.setProperty("--fx-y", `${event.clientY - rect.top}px`);
          onPointerMove?.(event);
        }
      : onPointerMove;

  const spinner = (
    <span
      aria-hidden="true"
      data-slot="button-spinner"
      className="inline-block size-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduced:animate-none"
    />
  );

  let content: React.ReactNode = children;
  if (loading && !asChild) {
    content =
      loadingText !== undefined ? (
        <>
          {spinner}
          <span>{loadingText}</span>
        </>
      ) : (
        <>
          <span className="inline-flex items-center justify-center gap-2 opacity-0">{children}</span>
          <span className="pointer-events-none absolute inset-0 inline-flex items-center justify-center">
            {spinner}
          </span>
        </>
      );
  }

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      {...(asChild ? { "aria-disabled": isDisabled || undefined } : { disabled: isDisabled })}
      {...effectProps(effect)}
      onPointerMove={handlePointerMove}
      className={cn(
        buttonVariants({ variant, size }),
        loading && !asChild && "relative",
        effect && BUTTON_EFFECT_POLISH[effect],
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {content}
    </Comp>
  );
}

export { Button, buttonVariants };
