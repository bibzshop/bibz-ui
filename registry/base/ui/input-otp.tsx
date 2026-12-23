"use client";

/**
 * InputOTP — a one-time code split into boxes (input-otp).
 * Props: `maxLength`, `value`, `onChange`, `pattern`, `animated` (default true),
 * `status` (`default` | `success` | `error`; `aria-invalid` shows the error look too).
 * Parts: InputOTP, InputOTPGroup, InputOTPSlot (`index`), InputOTPSeparator.
 */
import { OTPInput, OTPInputContext } from "input-otp";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { MinusIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type InputOTPStatus = "default" | "success" | "error";

interface InputOTPVisualContextValue {
  animated: boolean;
  status: InputOTPStatus;
  effect?: EffectProp;
}

const InputOTPVisualContext = React.createContext<InputOTPVisualContextValue>({
  animated: true,
  status: "default",
});

function InputOTP({
  className,
  containerClassName,
  animated = true,
  status: statusProp = "default",
  effect,
  "aria-invalid": invalid,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string;
  /** Spring character pop, error shake, and success highlight. */
  animated?: boolean;
  status?: InputOTPStatus;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const m = useMotionPreset();
  const status = statusProp === "default" && (invalid === true || invalid === "true") ? "error" : statusProp;
  const visual = React.useMemo(() => ({ animated, status, effect }), [animated, status, effect]);
  const shouldShake = animated && !m.reduced && status === "error";

  return (
    <InputOTPVisualContext.Provider value={visual}>
      <motion.div
        data-slot="input-otp-frame"
        data-status={status}
        animate={shouldShake ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
        transition={shouldShake ? { duration: Math.max(0.32, m.duration.slow), ease: "easeOut" } : { duration: 0 }}
      >
        <OTPInput
          data-slot="input-otp"
          containerClassName={cn("flex items-center gap-2 has-disabled:opacity-50", containerClassName)}
          className={cn("disabled:cursor-not-allowed", className)}
          aria-invalid={status === "error" || invalid}
          {...props}
        />
      </motion.div>
    </InputOTPVisualContext.Provider>
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="input-otp-group" className={cn("flex items-center", className)} {...props} />;
}

function InputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  index: number;
}) {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { animated, status, effect } = React.useContext(InputOTPVisualContext);
  const m = useMotionPreset();
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {};
  const motionEnabled = animated && !m.reduced;

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      data-status={status}
      data-filled={Boolean(char) || undefined}
      {...effectProps(effect)}
      className={cn(
        "relative -ml-px flex h-11 w-10 items-center justify-center border border-input bg-field text-lg font-medium tabular-nums shadow-(--field-shadow) transition-[border-color,box-shadow,background-color] duration-fast ease-standard outline-none first:ml-0 first:rounded-l-(--field-radius) last:rounded-r-(--field-radius) data-[active=true]:z-10 data-[active=true]:border-ring data-[active=true]:ring-[3px] data-[active=true]:ring-ring/50",
        "data-[status=error]:z-1 data-[status=error]:border-destructive data-[status=error]:bg-[color-mix(in_oklab,var(--field-fill),var(--destructive)_5%)] data-[status=error]:data-[active=true]:border-destructive data-[status=error]:data-[active=true]:ring-destructive/20 dark:data-[status=error]:data-[active=true]:ring-destructive/40",
        "data-[status=success]:z-1 data-[status=success]:border-success data-[status=success]:bg-[color-mix(in_oklab,var(--field-fill),var(--success)_8%)] data-[status=success]:data-[active=true]:border-success data-[status=success]:data-[active=true]:ring-success/25",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {motionEnabled ? (
        <AnimatePresence mode="popLayout" initial={false}>
          {char ? (
            <motion.span
              key={char}
              initial={{ opacity: 0, scale: 0.65, y: 4 }}
              animate={
                status === "success" ? { opacity: 1, scale: [1, 1.12, 1], y: 0 } : { opacity: 1, scale: 1, y: 0 }
              }
              exit={{ opacity: 0, scale: 0.7, y: -3 }}
              transition={
                status === "success"
                  ? { duration: m.duration.slow, delay: index * 0.035, ease: m.ease.enter }
                  : m.spring.snappy
              }
              className="inline-block tabular-nums"
            >
              {char}
            </motion.span>
          ) : null}
        </AnimatePresence>
      ) : (
        char
      )}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-5 w-[1.5px] animate-caret-blink rounded-full bg-[var(--primary-ink)] duration-1000 motion-reduced:animate-none" />
        </div>
      )}
    </div>
  );
}

/** A dash between two groups: decoration, the code is one field. */
function InputOTPSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="input-otp-separator" aria-hidden className={cn("text-muted-foreground", className)} {...props}>
      <MinusIcon className="size-3" />
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
