/**
 * Suggestions — follow-up prompts as a list of buttons; a click hands the text to
 * you. Parts: `Suggestions` (a list; its items arrive one after the other),
 * `Suggestion` (`title`, `description`, `effect` — its material, inherits the global effect;
 * an arrow slides in on hover, in the accent).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type { ComponentProps } from "react";

import { ArrowRight } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/** The first items wait their turn; past six they arrive with the sixth. */
const STAGGER =
  "[&>li]:animate-enter [&>li:nth-child(2)]:[--stagger:1] [&>li:nth-child(3)]:[--stagger:2] [&>li:nth-child(4)]:[--stagger:3] [&>li:nth-child(5)]:[--stagger:4] [&>li:nth-child(n+6)]:[--stagger:5]";

/** A follow-up: a click hands it to the caller, who decides what to do with it. */
export function Suggestions({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      data-slot="suggestions"
      className={cn("m-0 flex list-none flex-col gap-1.5 p-0", STAGGER, className)}
      {...props}
    />
  );
}

export function Suggestion({
  className,
  title,
  description,
  effect,
  ...props
}: Omit<ComponentProps<"button">, "title"> & {
  title: string;
  description?: string | undefined;
  /** Surface material; inherits the global effect. */
  effect?: EffectProp;
}) {
  const fx = useActiveEffect(effect);
  return (
    <li className="min-w-0">
      <button
        type="button"
        data-slot="suggestion"
        {...effectProps(effect)}
        className={cn(
          "group/suggestion flex min-h-9 w-full items-center gap-3 rounded-(--card-radius) border border-transparent bg-surface-raised surface-raised px-3 py-2 text-left leading-snug shadow-[0_0_0_1px_var(--color-line)] outline-none pointer-coarse:min-h-11",
          "transition-[background-color,box-shadow,scale] duration-fast ease-standard enabled:hover:bg-accent enabled:hover:shadow-[0_0_0_1px_var(--color-line-strong)] enabled:active:scale-[0.99]",
          "focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
          effectClass(fx),
          className,
        )}
        {...props}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="break-words text-foreground text-sm">{title}</span>
          {description !== undefined && <span className="text-muted-foreground text-xs">{description}</span>}
        </span>
        <ArrowRight
          aria-hidden
          className="size-3.5 shrink-0 -translate-x-1 text-primary opacity-0 transition-[opacity,translate] duration-fast group-hover/suggestion:translate-x-0 group-hover/suggestion:opacity-100 group-focus-visible/suggestion:translate-x-0 group-focus-visible/suggestion:opacity-100 [@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100"
        />
      </button>
    </li>
  );
}
