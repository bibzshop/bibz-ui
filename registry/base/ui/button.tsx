"use client";

/**
 * Button — an action: twelve variants, eight sizes, three shapes, material effects and an inline loading state.
 * Props: `variant`, `size`, `shape`, `effect`, `loading`, `loadingText`, `asChild`, plus native `<button>` props.
 *
 * Its shape, weight, sheen, line and press come from the style (`roles.form.css`), how it gives under
 * the finger from its nerves. An icon marked `data-nudge` moves a little on hover, the way it points:
 * `<Button>Continue <ArrowRight data-nudge="right" /></Button>`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const buttonVariants = cva(
  [
    "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-(--button-radius) text-sm [font-weight:var(--button-weight)] tracking-(--button-tracking) whitespace-nowrap [text-transform:var(--button-case)] press outline-none select-none",
    "active:not-disabled:not-data-loading:[transform:translate(var(--button-press-x),var(--button-press-y))]",
    "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-loading:cursor-progress aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg[data-nudge]]:transition-[translate] [&_svg[data-nudge]]:duration-base [&_svg[data-nudge]]:ease-spring motion-reduced:[&_svg[data-nudge]]:transition-none hover:[&_svg[data-nudge=down]]:translate-y-0.5 hover:[&_svg[data-nudge=left]]:-translate-x-0.5 hover:[&_svg[data-nudge=right]]:translate-x-0.5 hover:[&_svg[data-nudge=up]]:-translate-y-0.5",
  ],
  {
    variants: {
      variant: {
        // The filled variants carry the style's sheen, line and relief; the quiet ones
        // (ghost, link, soft) keep a lighter presence.
        default:
          "border border-(--button-line) bg-primary bg-[image:var(--button-sheen)] text-primary-foreground shadow-(--button-shadow) hover:bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_12%)] active:shadow-(--button-shadow-active)",
        gradient:
          "border border-(--button-line) bg-primary bg-[image:var(--button-sheen),linear-gradient(120deg_in_oklab,color-mix(in_oklab,var(--primary),var(--chart-2)_12%),var(--primary)_42%,color-mix(in_oklab,var(--primary),var(--chart-4)_65%))] bg-size-[100%_100%,180%_100%] text-primary-foreground shadow-[0_1px_2px_color-mix(in_oklab,var(--shade)_18%,transparent),0_8px_20px_-8px_color-mix(in_oklab,var(--primary)_60%,transparent),inset_0_1px_0_color-mix(in_oklab,var(--primary-foreground)_22%,transparent)] transition-[background-position,box-shadow,scale,transform,filter] duration-slow hover:[background-position:0_0,100%_0]",
        soft: "border border-transparent bg-[color-mix(in_oklab,var(--primary)_11%,transparent)] text-primary shadow-control-quiet hover:bg-[color-mix(in_oklab,var(--primary)_17%,transparent)] active:bg-[color-mix(in_oklab,var(--primary)_21%,transparent)]",
        elevated:
          "border border-line bg-surface-raised text-foreground shadow-[0_1px_2px_color-mix(in_oklab,var(--shade)_9%,transparent),0_4px_10px_-4px_color-mix(in_oklab,var(--shade)_16%,transparent)] hover:border-line-strong hover:shadow-[0_2px_4px_color-mix(in_oklab,var(--shade)_9%,transparent),0_10px_20px_-8px_color-mix(in_oklab,var(--shade)_24%,transparent)] active:shadow-(--button-shadow-active)",
        inverse:
          "border border-(--button-line) bg-inverse bg-[image:var(--button-sheen)] text-inverse-foreground shadow-(--button-shadow) hover:bg-[color-mix(in_oklab,var(--surface-inverse),var(--text-inverse)_13%)] active:shadow-(--button-shadow-active)",
        glass:
          "border border-[color-mix(in_oklab,var(--text)_12%,transparent)] bg-[color-mix(in_oklab,var(--surface-raised)_52%,transparent)] text-foreground shadow-[inset_0_1px_0_color-mix(in_oklab,white_55%,transparent),0_1px_2px_color-mix(in_oklab,var(--shade)_10%,transparent),0_6px_16px_-6px_color-mix(in_oklab,var(--shade)_22%,transparent)] backdrop-blur-md backdrop-saturate-150 hover:bg-[color-mix(in_oklab,var(--surface-raised)_70%,transparent)] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,white_14%,transparent),0_6px_16px_-6px_color-mix(in_oklab,var(--shade)_70%,transparent)]",
        keycap:
          "border border-line-strong bg-surface-raised bg-[linear-gradient(to_bottom,transparent,color-mix(in_oklab,var(--text)_5%,transparent))] text-foreground shadow-[inset_0_1px_0_color-mix(in_oklab,white_45%,transparent),0_2px_0_0_var(--line-strong),0_3px_5px_-1px_color-mix(in_oklab,var(--shade)_22%,transparent)] [--button-press-x:0px] [--button-press-y:2px] [--motion-press-scale:1] active:shadow-[inset_0_1px_2px_color-mix(in_oklab,var(--shade)_16%,transparent),0_0_0_0_var(--line-strong)] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,white_10%,transparent),0_2px_0_0_var(--line-strong),0_3px_5px_-1px_color-mix(in_oklab,var(--shade)_60%,transparent)]",
        destructive:
          "border border-(--button-line) bg-destructive-fill bg-[image:var(--button-sheen)] text-destructive-foreground shadow-(--button-shadow) hover:bg-[color-mix(in_oklab,var(--fill-destructive),var(--destructive-foreground)_12%)] focus-visible:ring-destructive/20 active:shadow-(--button-shadow-active) dark:focus-visible:ring-destructive/40",
        outline:
          "border border-input bg-control-outline shadow-(--button-shadow) hover:border-line-strong hover:bg-control-outline-hover hover:text-accent-foreground active:shadow-(--button-shadow-active)",
        secondary:
          "border border-transparent bg-secondary text-secondary-foreground shadow-(--button-shadow) hover:bg-[color-mix(in_oklab,var(--fill-secondary),var(--text)_6%)] active:shadow-(--button-shadow-active)",
        ghost:
          "border border-transparent shadow-control-quiet hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "border border-transparent text-primary underline decoration-[color-mix(in_oklab,currentColor_30%,transparent)] decoration-1 underline-offset-4 shadow-control-quiet transition-[text-decoration-color] hover:decoration-current [--motion-press-scale:1]",
      },
      size: {
        default:
          "h-9 px-[calc(var(--button-px)*1rem)] has-[>svg]:px-[calc(var(--button-px)*0.8125rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*0.8125rem)]",
        xs: "h-6 gap-1 text-xs px-[calc(var(--button-px)*0.5rem)] has-[>svg]:px-[calc(var(--button-px)*0.4375rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*0.4375rem)] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 text-[0.8125rem] px-[calc(var(--button-px)*0.75rem)] has-[>svg]:px-[calc(var(--button-px)*0.625rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*0.625rem)] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 text-[0.9375rem] px-[calc(var(--button-px)*1.5rem)] has-[>svg]:px-[calc(var(--button-px)*1.25rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*1.25rem)] [&_svg:not([class*='size-'])]:size-[1.125rem]",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10 [&_svg:not([class*='size-'])]:size-[1.125rem]",
      },
      /** `auto` is the style's own corner. */
      shape: {
        auto: "",
        pill: "rounded-pill",
        square: "rounded-none",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "auto",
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
  shape,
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
        buttonVariants({ variant, size, shape }),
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
