"use client";

import { cva, type VariantProps } from "class-variance-authority";
/**
 * Alert — a message in the flow of a page. The icon and the line carry the tone; the words stay in the
 * text colour, so they read the same in every style.
 * Props: `variant` (default | destructive | info | success | warning), `dismissible`, `onDismiss`, `effect`.
 * Parts: Alert, AlertTitle, AlertDescription, AlertActions.
 */
import * as React from "react";

import { XIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-1 rounded-(--card-radius) border px-4 py-3.5 text-sm text-card-foreground shadow-(--card-shadow) surface-card has-[>svg]:grid-cols-[--spacing(4)_1fr] has-[>svg]:gap-x-3 [&>svg]:mt-0.5 [&>svg]:size-4",
  {
    variants: {
      variant: {
        default: "bg-card [&>svg]:text-muted-foreground",
        destructive:
          "border-destructive/35 bg-[color-mix(in_oklab,var(--card)_94%,var(--destructive))] [&>svg]:text-destructive",
        info: "border-info/35 bg-[color-mix(in_oklab,var(--card)_94%,var(--info))] [&>svg]:text-info",
        success: "border-success/35 bg-[color-mix(in_oklab,var(--card)_94%,var(--success))] [&>svg]:text-success",
        warning: "border-warning/45 bg-[color-mix(in_oklab,var(--card)_92%,var(--warning))] [&>svg]:text-warning",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface AlertProps extends React.ComponentProps<"div">, VariantProps<typeof alertVariants> {
  /** Renders a dismiss button at the top-right corner. */
  dismissible?: boolean;
  /** Callback invoked when the alert is dismissed. */
  onDismiss?: () => void;
  /** Accessible label for the dismiss button. */
  dismissLabel?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Alert({
  className,
  variant = "default",
  dismissible = false,
  onDismiss,
  dismissLabel = "Dismiss alert",
  effect,
  children,
  ...props
}: AlertProps) {
  const [dismissed, setDismissed] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const leaving = React.useRef(false);

  const dismiss = () => {
    // A second click during the fade is the same dismissal.
    if (leaving.current) return;
    leaving.current = true;
    const done = () => {
      setDismissed(true);
      onDismiss?.();
    };
    const el = root.current;
    if (typeof el?.animate !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    // Fade, then give the space back, so what sits below does not jump.
    const animation = el.animate(
      [
        { height: `${el.offsetHeight}px`, opacity: 1, overflow: "hidden" },
        { opacity: 0, offset: 0.5 },
        { height: "0px", opacity: 0, paddingBlock: "0px", borderBlockWidth: "0px", overflow: "hidden" },
      ],
      { duration: 200, easing: "ease-out", fill: "forwards" },
    );
    animation.onfinish = done;
  };

  if (dismissed) return null;

  return (
    <div
      ref={root}
      data-slot="alert"
      data-variant={variant}
      data-fx-surface=""
      role="alert"
      {...effectProps(effect)}
      className={cn(alertVariants({ variant }), dismissible && "pr-11", effectClass(effect), className)}
      {...props}
    >
      {children}
      {dismissible ? (
        <button
          type="button"
          data-slot="alert-dismiss"
          aria-label={dismissLabel}
          onClick={dismiss}
          className="press absolute top-3 right-3 inline-flex size-6 cursor-pointer items-center justify-center rounded-(--button-radius) text-muted-foreground outline-none transition-[background-color] duration-fast ease-standard after:absolute after:-inset-2 hover:bg-foreground/8 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <XIcon aria-hidden className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn("col-start-2 leading-5 font-medium text-pretty", className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-sm text-pretty text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

/** What to do about it, under the words. */
function AlertActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-actions"
      className={cn("col-start-2 mt-2 flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  );
}

export { Alert, AlertActions, AlertDescription, AlertTitle, alertVariants };
