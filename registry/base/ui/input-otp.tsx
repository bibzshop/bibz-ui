"use client";

/**
 * InputOTP — a one-time code split into boxes (input-otp).
 * Props: `maxLength`, `value`, `onChange`, `pattern`, `animated` (default true),
 * `status` (`default` | `success` | `error`).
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
  status = "default",
  effect,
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
        "relative flex h-9 w-9 items-center justify-center border-y border-r border-input bg-field text-sm shadow-(--field-shadow) transition-all duration-fast ease-standard outline-none first:rounded-l-(--field-radius) first:border-l last:rounded-r-(--field-radius) aria-invalid:border-destructive data-[active=true]:z-10 data-[active=true]:border-ring data-[active=true]:ring-[3px] data-[active=true]:ring-ring/50 data-[active=true]:aria-invalid:border-destructive data-[active=true]:aria-invalid:ring-destructive/20 dark:data-[active=true]:aria-invalid:ring-destructive/40",
        "data-[status=error]:border-destructive data-[status=error]:data-[active=true]:border-destructive data-[status=error]:data-[active=true]:ring-destructive/20 dark:data-[status=error]:data-[active=true]:ring-destructive/40",
        "data-[status=success]:border-success data-[status=success]:bg-success/5 data-[status=success]:data-[active=true]:border-success data-[status=success]:data-[active=true]:ring-success/25",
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
          <div className="h-4 w-px animate-caret-blink bg-foreground duration-1000" />
        </div>
      )}
    </div>
  );
}

function InputOTPSeparator({ ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="input-otp-separator" role="separator" {...props}>
      <MinusIcon />
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
