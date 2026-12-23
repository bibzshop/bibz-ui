"use client";

/**
 * Button — an action: twelve variants, nine sizes, three shapes, material effects and an inline loading state.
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

/*
 * The gradient turns the accent's hue, so every palette gives a rich pair that belongs to it:
 * warm hues turn towards red, cool ones towards violet. An accent with no colour of its own
 * (c < 0.04) opens on a fixed indigo and orchid instead. Lightness is held to the middle, where
 * both show and the label stays readable; chroma is capped near cyan, which has little to give.
 */
const GRADIENT_STOPS =
  "[--gradient-mid:oklch(from_var(--primary)_clamp(0.43,l,0.79)_min(max(c,0.14),0.17-0.06*cos((h-160)*1deg))_calc((h+22*clamp(-1,(h-110)/20,1))*(1-clamp(0,(0.04-c)*200,1))+272*clamp(0,(0.04-c)*200,1)))] [--gradient-end:oklch(from_var(--primary)_clamp(0.46,l,0.8)_min(max(c,0.16),0.17-0.06*cos((h-150)*1deg))_calc((h+50*clamp(-1,(h-110)/20,1))*(1-clamp(0,(0.04-c)*200,1))+318*clamp(0,(0.04-c)*200,1)))]";

const buttonVariants = cva(
  [
    "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-(--button-radius) text-sm [font-weight:var(--button-weight)] tracking-(--button-tracking) whitespace-nowrap [text-transform:var(--button-case)] press outline-none select-none",
    "active:not-disabled:not-data-loading:[transform:translate(var(--button-press-x),var(--button-press-y))]",
    "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none data-loading:cursor-progress aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg[data-nudge]]:transition-[translate] [&_svg[data-nudge]]:duration-base [&_svg[data-nudge]]:ease-spring motion-reduced:[&_svg[data-nudge]]:transition-none hover:[&_svg[data-nudge=down]]:translate-y-0.5 hover:[&_svg[data-nudge=left]]:-translate-x-0.5 hover:[&_svg[data-nudge=right]]:translate-x-0.5 hover:[&_svg[data-nudge=up]]:-translate-y-0.5",
  ],
  {
    variants: {
      variant: {
        // The filled variants carry the style's sheen, line and relief; the quiet ones
        // (ghost, link, soft) keep a lighter presence.
        // Under the pointer a fill steps AWAY from its label, never towards it, so the words gain
        // contrast: a mid fill under white words deepens, one under dark words brightens. The two
        // ends of the scale (near black, near white) have nowhere to go and come back instead.
        default:
          "border border-(--button-line) bg-primary bg-[image:var(--button-sheen)] bg-origin-border text-primary-foreground shadow-(--button-shadow) hover:bg-[oklch(from_var(--primary)_calc(l-0.07+0.11*clamp(0,(0.88-l)*99,1)-0.085*clamp(0,(0.61-l)*99,1)+0.135*clamp(0,(0.35-l)*99,1))_c_h)] active:shadow-(--button-shadow-active)",
        // Hover cross-fades to the far end of the same gradient (`::after`, one opacity), it never slides.
        gradient: cn(
          GRADIENT_STOPS,
          "relative isolate border border-(--button-line) bg-primary bg-[image:var(--button-sheen),linear-gradient(100deg_in_oklab,var(--primary)_4%,var(--gradient-mid)_42%,var(--gradient-end)_78%)] bg-size-[100%_100%,150%_100%] bg-origin-border text-primary-foreground shadow-[inset_0_1px_0_color-mix(in_oklab,white_18%,transparent),0_1px_2px_color-mix(in_oklab,var(--shade)_22%,transparent),0_6px_16px_-6px_color-mix(in_oklab,var(--gradient-mid)_55%,transparent)] active:shadow-(--button-shadow-active)",
          "after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:bg-[image:inherit] after:bg-size-[100%_100%,150%_100%] after:bg-position-[0_0,100%_0] after:opacity-0 after:transition-opacity after:duration-base after:ease-standard hover:after:opacity-100",
        ),
        // Tint and hairline of the accent: with no colour to speak of, the line is what sets it apart from `secondary`.
        soft: "border border-[color-mix(in_oklab,var(--primary)_18%,transparent)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] text-primary shadow-control-quiet hover:bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] active:bg-[color-mix(in_oklab,var(--primary)_19%,transparent)]",
        elevated:
          "border border-[color-mix(in_oklab,var(--text)_9%,transparent)] bg-surface-raised bg-clip-padding text-foreground shadow-[0_1px_2px_color-mix(in_oklab,var(--shade)_10%,transparent),0_3px_6px_-2px_color-mix(in_oklab,var(--shade)_10%,transparent),0_8px_16px_-6px_color-mix(in_oklab,var(--shade)_16%,transparent)] hover:border-line-strong hover:bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_2%)] active:shadow-(--button-shadow-active) dark:bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_6%)] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,white_8%,transparent),0_1px_2px_color-mix(in_oklab,var(--shade)_60%,transparent),0_4px_10px_-4px_color-mix(in_oklab,var(--shade)_70%,transparent)] dark:hover:bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_10%)]",
        inverse:
          "border border-(--button-line) bg-inverse bg-[image:var(--button-sheen)] bg-origin-border text-inverse-foreground shadow-(--button-shadow) hover:bg-[oklch(from_var(--surface-inverse)_calc(l-0.07+0.11*clamp(0,(0.88-l)*99,1)-0.085*clamp(0,(0.61-l)*99,1)+0.135*clamp(0,(0.35-l)*99,1))_c_h)] active:shadow-(--button-shadow-active)",
        // A pane: lit along its top edge, clearer at its foot. The hairline is what holds it on a white page.
        glass:
          "border border-[color-mix(in_oklab,var(--text)_11%,transparent)] bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--surface-raised)_82%,transparent),color-mix(in_oklab,var(--surface-raised)_54%,transparent))] bg-origin-border text-foreground shadow-[inset_0_1px_0_color-mix(in_oklab,white_80%,transparent),inset_0_-1px_1px_color-mix(in_oklab,white_35%,transparent),0_1px_2px_color-mix(in_oklab,var(--shade)_9%,transparent),0_6px_16px_-6px_color-mix(in_oklab,var(--shade)_20%,transparent)] backdrop-blur-md backdrop-saturate-150 hover:bg-[color-mix(in_oklab,var(--surface-raised)_45%,transparent)] dark:backdrop-brightness-[0.55] dark:backdrop-saturate-200 dark:border-[color-mix(in_oklab,white_16%,transparent)] dark:bg-[linear-gradient(to_bottom,color-mix(in_oklab,white_15%,transparent),color-mix(in_oklab,white_6%,transparent)),linear-gradient(color-mix(in_oklab,var(--surface-page)_24%,transparent),color-mix(in_oklab,var(--surface-page)_24%,transparent))] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,white_20%,transparent),0_6px_16px_-6px_color-mix(in_oklab,var(--shade)_70%,transparent)] dark:hover:bg-[color-mix(in_oklab,white_9%,transparent)]",
        // A key: a lit cap on a side of its own tone. Pressed, the cap goes down and the side is gone.
        keycap:
          "border border-[color-mix(in_oklab,var(--surface-raised),var(--text)_24%)] bg-surface-raised bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--text)_5%,transparent),transparent_55%)] bg-origin-border text-foreground shadow-[inset_0_1px_0_color-mix(in_oklab,white_85%,transparent),inset_0_-1px_0_color-mix(in_oklab,white_50%,transparent),0_2px_0_0_color-mix(in_oklab,var(--surface-raised),var(--text)_16%),0_3px_0_0_color-mix(in_oklab,var(--surface-raised),var(--text)_34%),0_5px_6px_-2px_color-mix(in_oklab,var(--shade)_28%,transparent)] [--button-press-x:0px] [--button-press-y:2px] [--motion-press-scale:1] hover:bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_3%)] active:shadow-[inset_0_1px_2px_color-mix(in_oklab,var(--shade)_12%,transparent),0_1px_0_0_color-mix(in_oklab,var(--surface-raised),var(--text)_34%)] dark:border-[color-mix(in_oklab,var(--surface-raised),var(--text)_20%)] dark:bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_10%)] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,white_14%,transparent),0_2px_0_0_color-mix(in_oklab,var(--surface-raised),var(--text)_3%),0_3px_0_0_color-mix(in_oklab,var(--surface-raised),var(--text)_17%),0_6px_8px_-1px_color-mix(in_oklab,var(--shade)_85%,transparent)] dark:hover:bg-[color-mix(in_oklab,var(--surface-raised),var(--text)_14%)] dark:active:shadow-[inset_0_1px_2px_color-mix(in_oklab,var(--shade)_50%,transparent),0_1px_0_0_color-mix(in_oklab,var(--surface-raised),var(--text)_17%)]",
        destructive:
          "border border-(--button-line) bg-destructive-fill bg-[image:var(--button-sheen)] bg-origin-border text-destructive-foreground shadow-(--button-shadow) hover:bg-[color-mix(in_oklab,var(--fill-destructive),var(--shade)_12%)] focus-visible:ring-destructive/20 active:shadow-(--button-shadow-active) dark:focus-visible:ring-destructive/40",
        outline:
          "border border-input bg-control-outline shadow-(--button-shadow) hover:border-line-strong hover:bg-control-outline-hover hover:text-accent-foreground active:shadow-(--button-shadow-active)",
        secondary:
          "border border-transparent bg-[color-mix(in_oklab,var(--fill-secondary),var(--text)_3%)] text-secondary-foreground shadow-(--button-shadow) hover:bg-[color-mix(in_oklab,var(--fill-secondary),var(--text)_9%)] active:shadow-(--button-shadow-active)",
        ghost:
          "border border-transparent shadow-control-quiet hover:bg-accent hover:text-accent-foreground active:bg-[color-mix(in_oklab,var(--fill-hover),var(--text)_6%)] dark:hover:bg-accent/50",
        link: "border border-transparent text-primary underline decoration-[color-mix(in_oklab,currentColor_30%,transparent)] decoration-1 underline-offset-4 transition-[text-decoration-color] duration-fast hover:decoration-current [--motion-press-scale:1]",
      },
      size: {
        default:
          "h-9 px-[calc(var(--button-px)*1rem)] has-[>svg]:px-[calc(var(--button-px)*0.8125rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*0.8125rem)]",
        xs: "h-6 gap-1 text-xs px-[calc(var(--button-px)*0.5rem)] has-[>svg]:px-[calc(var(--button-px)*0.4375rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*0.4375rem)] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 text-[0.8125rem] px-[calc(var(--button-px)*0.75rem)] has-[>svg]:px-[calc(var(--button-px)*0.625rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*0.625rem)] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 text-[0.9375rem] px-[calc(var(--button-px)*1.5rem)] has-[>svg]:px-[calc(var(--button-px)*1.25rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*1.25rem)] [&_svg:not([class*='size-'])]:size-[1.125rem]",
        // The one action of a landing page.
        xl: "h-12 gap-2.5 text-base px-[calc(var(--button-px)*1.75rem)] has-[>svg]:px-[calc(var(--button-px)*1.5rem)] has-[>[data-slot=button-label]>svg]:px-[calc(var(--button-px)*1.5rem)] [&_svg:not([class*='size-'])]:size-5",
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
      className="inline-flex size-[1.125em] shrink-0 animate-in duration-base ease-enter fade-in-0 zoom-in-50 motion-reduced:animate-none"
    >
      {/* A faint track and a bright quarter: it reads as turning even in a still picture. */}
      <span className="size-full animate-spin rounded-full border-[0.125em] border-[color-mix(in_oklab,currentColor_26%,transparent)] border-t-current [animation-duration:700ms] motion-reduced:animate-none" />
    </span>
  );

  let content: React.ReactNode = children;
  if (loading && !asChild) {
    content =
      loadingText !== undefined ? (
        <>
          {spinner}
          <span className="animate-in duration-base ease-enter fade-in-0 motion-reduced:animate-none">
            {loadingText}
          </span>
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
