"use client";

/**
 * Button — interactive action control with eight variants, eight sizes, material effects, and inline loading state.
 * Props: `variant`, `size`, `effect`, `loading`, `loadingText`, `asChild`, plus native `<button>` props.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-(--button-radius) text-sm font-medium tracking-[-0.005em] whitespace-nowrap press transition-[translate,scale,box-shadow,background-color,border-color,color] duration-fast ease-standard active:duration-instant outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-loading:cursor-progress data-loading:[--motion-press-scale:1] aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // The filled variants carry the style's control relief; the quiet ones
        // (ghost, link, soft) keep a lighter presence.
        default:
          "bg-primary text-primary-foreground shadow-(--button-shadow) hover:bg-primary/92 active:shadow-(--button-shadow-active)",
        soft: "border border-primary/15 bg-primary/10 text-primary shadow-control-quiet hover:border-primary/25 hover:bg-primary/15 active:bg-primary/20",
        elevated:
          "border border-line bg-surface-raised text-foreground shadow-(--card-shadow) hover:-translate-y-px hover:border-line-strong hover:shadow-raised active:translate-y-0 active:shadow-(--button-shadow-active) motion-reduced:hover:translate-y-0",
        destructive:
          "bg-destructive-fill text-destructive-foreground shadow-(--button-shadow) hover:bg-destructive-fill/92 focus-visible:ring-destructive/20 active:shadow-(--button-shadow-active) dark:focus-visible:ring-destructive/40",
        outline:
          "border border-input bg-control-outline shadow-(--button-shadow) hover:border-line-strong hover:bg-control-outline-hover hover:text-accent-foreground active:shadow-(--button-shadow-active)",
        secondary:
          "bg-secondary text-secondary-foreground shadow-(--button-shadow) hover:bg-secondary/82 active:shadow-(--button-shadow-active)",
        ghost: "shadow-control-quiet hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 shadow-control-quiet hover:underline [--motion-press-scale:1]",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3 has-[>[data-slot=button-label]>svg]:px-3",
        xs: "h-6 gap-1 rounded-(--button-radius) px-2 text-xs has-[>svg]:px-1.5 has-[>[data-slot=button-label]>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-(--button-radius) px-3 has-[>svg]:px-2.5 has-[>[data-slot=button-label]>svg]:px-2.5",
        lg: "h-10 rounded-(--button-radius) px-6 has-[>svg]:px-4 has-[>[data-slot=button-label]>svg]:px-4",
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

type ButtonEffect = "glass" | "afterglow" | "shimmer";

const BUTTON_EFFECT_POLISH: Record<ButtonEffect, string> = {
  glass: "border text-foreground hover:text-foreground",
  afterglow:
    "relative overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-base before:ease-standard hover:before:opacity-100 motion-reduced:before:hidden before:bg-[radial-gradient(110px_circle_at_var(--fx-x,50%)_var(--fx-y,50%),color-mix(in_oklab,var(--primary)_18%,transparent),transparent_72%)]",
  shimmer:
    "after:bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,currentColor_16%,transparent)_50%,transparent)]!",
};

function isButtonEffect(effect?: EffectProp): effect is ButtonEffect {
  return effect === "glass" || effect === "afterglow" || effect === "shimmer";
}

export interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Interaction & material effect modifier tailored for buttons (`glass`, `afterglow`, `shimmer`, etc.). */
  effect?: EffectProp;
  /** Work in flight: a ring replaces the label without changing the width, presses do nothing, the focus stays. */
  loading?: boolean;
  /** Optional label displayed beside the spinner while `loading` is true. */
  loadingText?: React.ReactNode;
}

/** Also stops the submit an Enter in the form would send while the first one is in flight, and the row around it. */
const stop = (event: React.SyntheticEvent) => {
  event.preventDefault();
  event.stopPropagation();
};

/** While loading, the keys that press the button or open its menu do nothing; Tab and the others still move the focus. */
function guardKey(
  event: React.KeyboardEvent<HTMLButtonElement>,
  onKeyDown: React.KeyboardEventHandler<HTMLButtonElement> | undefined,
) {
  if (event.key === "Enter" || event.key === " ") stop(event);
  else if (event.key !== "ArrowDown" && event.key !== "ArrowUp") onKeyDown?.(event);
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
  onPointerDown,
  onMouseDown,
  onKeyDown,
  onClick,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  const activeEffect = isButtonEffect(effect) ? effect : undefined;

  const handlePointerMove: React.PointerEventHandler<HTMLButtonElement> | undefined =
    activeEffect === "afterglow"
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
      className="inline-block size-[1.125em] shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduced:animate-none"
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
          <span data-slot="button-label" className="inline-flex items-center justify-center gap-[inherit] opacity-0">
            {children}
          </span>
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
      aria-disabled={loading || (asChild && disabled) || undefined}
      disabled={asChild ? undefined : disabled}
      // A ghost or a link has no surface for a style-wide effect to finish.
      {...((variant === "ghost" || variant === "link") && !activeEffect ? {} : effectProps(effect))}
      onPointerMove={handlePointerMove}
      onPointerDown={loading ? undefined : onPointerDown}
      onMouseDown={loading ? undefined : onMouseDown}
      onKeyDown={loading ? (event) => guardKey(event, onKeyDown) : onKeyDown}
      onClick={loading ? stop : onClick}
      className={cn(
        activeEffect === "afterglow" && "border border-transparent",
        buttonVariants({ variant, size }),
        loading && !asChild && "relative",
        activeEffect && BUTTON_EFFECT_POLISH[activeEffect],
        effectClass(activeEffect),
        className,
      )}
      {...props}
    >
      {content}
    </Comp>
  );
}

export { Button, buttonVariants };
