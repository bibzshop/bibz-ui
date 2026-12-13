"use client";

/**
 * Checkbox — a tick box with animated SVG path-draw checkmark, spring scale pop, and optional material effects.
 * Props: Radix Checkbox's (`checked`, `defaultChecked`, `onCheckedChange`, `disabled`) plus `effect`.
 *
 * Base UI twin of `checkbox.tsx` (docs/primitives.md): same props, parts and classes; Radix's
 * `checked: boolean | "indeterminate"`, `data-state` and the hidden form input (`name`, `value`) are kept.
 */
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { renderPart } from "@/registry/core/lib/render-part";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

const CHECKBOX_EFFECT_POLISH: Record<ComponentEffect, string> = {
  none: "",
  glass: "data-[state=checked]:!bg-primary/75 data-[state=checked]:!border-primary/60",
  dither: "",
  afterglow: "data-[state=checked]:shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--primary)_70%,transparent)]",
  grainient: "",
  shimmer: "",
  dot: "",
};

type CheckedState = boolean | "indeterminate";

/** Radix's `data-state` from the library's `checked` / `indeterminate` state. */
const checkedState = (state: { checked: boolean; indeterminate: boolean }) => ({
  "data-state": state.indeterminate ? "indeterminate" : state.checked ? "checked" : "unchecked",
});

export interface CheckboxProps extends Omit<React.ComponentProps<"button">, "value" | "defaultChecked" | "onChange"> {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
  required?: boolean;
  name?: string;
  value?: string;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
}

function Checkbox({ className, effect, checked, defaultChecked, onCheckedChange, ...props }: CheckboxProps) {
  const m = useMotionPreset();
  const [innerChecked, setInnerChecked] = React.useState<CheckedState>(defaultChecked ?? false);
  const currentChecked = checked !== undefined ? checked : innerChecked;

  const handleCheckedChange = (next: CheckedState) => {
    if (checked === undefined) setInnerChecked(next);
    onCheckedChange?.(next);
  };

  const popTransition = m.reduced ? { duration: 0 } : m.spring.snappy;
  const drawTransition = m.reduced ? { duration: 0 } : { duration: m.duration.base, ease: m.ease.enter };

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={currentChecked === true}
      indeterminate={currentChecked === "indeterminate"}
      onCheckedChange={(next) => handleCheckedChange(next)}
      nativeButton
      render={renderPart("button", {}, checkedState)}
      {...effectProps(effect)}
      className={cn(
        "peer size-4 shrink-0 cursor-pointer rounded-sm border border-input bg-field shadow-(--field-shadow) transition-[border-color,background-color,box-shadow,transform] duration-fast ease-standard outline-none active:scale-[0.94] motion-reduced:active:scale-100 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground dark:aria-invalid:ring-destructive/40 dark:data-[state=checked]:bg-primary",
        effect && CHECKBOX_EFFECT_POLISH[effect],
        effectClass(effect),
        className,
      )}
      {...(props as CheckboxPrimitive.Root.Props)}
    >
      <CheckboxPrimitive.Indicator
        keepMounted
        data-slot="checkbox-indicator"
        className="pointer-events-none grid place-content-center text-current"
        render={renderPart("span", {}, checkedState)}
      >
        <AnimatePresence initial={false} mode="wait">
          {currentChecked === true ? (
            <motion.svg
              key="checked"
              viewBox="0 0 14 14"
              aria-hidden="true"
              className="size-3.5"
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.72 }}
              transition={popTransition}
            >
              <motion.path
                d="M 3 7.3 L 5.8 10.1 L 11.2 4.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: m.reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                exit={{ pathLength: m.reduced ? 1 : 0 }}
                transition={drawTransition}
              />
            </motion.svg>
          ) : currentChecked === "indeterminate" ? (
            <motion.svg
              key="indeterminate"
              viewBox="0 0 14 14"
              aria-hidden="true"
              className="size-3.5"
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.72 }}
              transition={popTransition}
            >
              <motion.path
                d="M 3.2 7 L 10.8 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                initial={{ pathLength: m.reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                exit={{ pathLength: m.reduced ? 1 : 0 }}
                transition={drawTransition}
              />
            </motion.svg>
          ) : null}
        </AnimatePresence>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
