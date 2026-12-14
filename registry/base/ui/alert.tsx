"use client";

import { cva, type VariantProps } from "class-variance-authority";
/**
 * Alert — a callout with an icon, a title, a description, semantic variants, optional dismiss action, and effects.
 * Props: `variant` (default | destructive | info | success | warning), `dismissible`, `onDismiss`, `effect`.
 * Parts: Alert, AlertTitle, AlertDescription.
 */
import * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-(--card-radius) border px-4 py-3 text-sm shadow-(--card-shadow) surface-card transition-[border-color,box-shadow,background-color] duration-base ease-standard has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "border-destructive/30 bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 [&>svg]:text-current",
        info: "border-info/30 bg-[color-mix(in_oklab,var(--card)_90%,var(--info))] text-info *:data-[slot=alert-description]:text-foreground/80 [&>svg]:text-info",
        success:
          "border-success/30 bg-[color-mix(in_oklab,var(--card)_90%,var(--success))] text-success *:data-[slot=alert-description]:text-foreground/80 [&>svg]:text-success",
        warning:
          "border-warning/35 bg-[color-mix(in_oklab,var(--card)_88%,var(--warning))] text-warning-ink dark:text-warning *:data-[slot=alert-description]:text-foreground/80 [&>svg]:text-warning-ink dark:[&>svg]:text-warning",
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

  if (dismissed) return null;

  return (
    <div
      data-slot="alert"
      data-variant={variant}
      data-fx-surface=""
      role="alert"
      {...effectProps(effect)}
      className={cn(alertVariants({ variant }), dismissible && "pr-10", effectClass(effect), className)}
      {...props}
    >
      {children}
      {dismissible ? (
        <button
          type="button"
          data-slot="alert-dismiss"
          aria-label={dismissLabel}
          onClick={() => {
            setDismissed(true);
            onDismiss?.();
          }}
          className="absolute top-2.5 right-2.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-(--button-radius) text-current/70 outline-none transition-[color,background-color] duration-fast ease-standard hover:bg-current/10 hover:text-current focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn("col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight", className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-sm text-muted-foreground [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertDescription, AlertTitle, alertVariants };
