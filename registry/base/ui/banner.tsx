"use client";

/**
 * Banner — a page-level announcement strip, above the content or the app frame.
 * Unlike `alert` (an inline message in the flow), it spans its container and can stick to the top.
 * Props: `tone` (neutral | info | success | warning | danger), `variant` (soft | solid),
 * `icon` (a node, `false` for none; each tone has a default), `sticky`, `dismissible`,
 * `open` / `defaultOpen` / `onOpenChange`, `asChild`.
 * Parts: Banner, BannerContent, BannerTitle, BannerDescription, BannerActions, BannerClose.
 */
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

// The status inks are the ones `status-indicator` uses; the solid fills pair each
// status colour with its `-foreground`.
const bannerVariants = cva(
  "relative flex w-full items-center gap-3 border-b px-4 py-2.5 text-sm transition-[border-color,box-shadow,background-color] duration-base ease-standard [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "",
        info: "",
        success: "",
        warning: "",
        danger: "",
      },
      variant: {
        soft: "text-foreground",
        subtle: "text-foreground",
        outline: "border bg-card surface-card text-foreground shadow-(--card-shadow)",
        solid: "border-transparent",
      },
    },
    compoundVariants: [
      {
        variant: "soft",
        tone: "neutral",
        className: "border-line bg-surface-raised surface-raised [&>svg]:text-muted-foreground",
      },
      {
        variant: "soft",
        tone: "info",
        className: "border-info/25 bg-[color-mix(in_oklab,var(--card)_88%,var(--info))] [&>svg]:text-info",
      },
      {
        variant: "soft",
        tone: "success",
        className: "border-success/25 bg-[color-mix(in_oklab,var(--card)_88%,var(--success))] [&>svg]:text-success",
      },
      {
        variant: "soft",
        tone: "warning",
        className:
          "border-warning/30 bg-[color-mix(in_oklab,var(--card)_83%,var(--warning))] [&>svg]:text-warning-ink dark:[&>svg]:text-warning",
      },
      {
        variant: "soft",
        tone: "danger",
        className:
          "border-destructive/25 bg-[color-mix(in_oklab,var(--card)_88%,var(--destructive))] [&>svg]:text-destructive",
      },
      {
        variant: "subtle",
        tone: "neutral",
        className: "border-line-subtle bg-surface-sunken/70 surface-sunken [&>svg]:text-muted-foreground",
      },
      {
        variant: "subtle",
        tone: "info",
        className: "border-info/20 bg-[color-mix(in_oklab,var(--card)_92%,var(--info))] [&>svg]:text-info",
      },
      {
        variant: "subtle",
        tone: "success",
        className: "border-success/20 bg-[color-mix(in_oklab,var(--card)_92%,var(--success))] [&>svg]:text-success",
      },
      {
        variant: "subtle",
        tone: "warning",
        className:
          "border-warning/25 bg-[color-mix(in_oklab,var(--card)_88%,var(--warning))] [&>svg]:text-warning-ink dark:[&>svg]:text-warning",
      },
      {
        variant: "subtle",
        tone: "danger",
        className:
          "border-destructive/20 bg-[color-mix(in_oklab,var(--card)_92%,var(--destructive))] [&>svg]:text-destructive",
      },
      { variant: "outline", tone: "neutral", className: "border-line [&>svg]:text-muted-foreground" },
      { variant: "outline", tone: "info", className: "border-info/40 [&>svg]:text-info" },
      { variant: "outline", tone: "success", className: "border-success/40 [&>svg]:text-success" },
      {
        variant: "outline",
        tone: "warning",
        className: "border-warning/50 [&>svg]:text-warning-ink dark:[&>svg]:text-warning",
      },
      { variant: "outline", tone: "danger", className: "border-destructive/40 [&>svg]:text-destructive" },
      { variant: "solid", tone: "neutral", className: "bg-inverse text-inverse-foreground" },
      { variant: "solid", tone: "info", className: "bg-info text-info-foreground" },
      { variant: "solid", tone: "success", className: "bg-success text-success-foreground" },
      { variant: "solid", tone: "warning", className: "bg-warning text-warning-foreground" },
      { variant: "solid", tone: "danger", className: "bg-destructive-fill text-destructive-foreground" },
    ],
    defaultVariants: { tone: "neutral", variant: "soft" },
  },
);

type BannerTone = NonNullable<VariantProps<typeof bannerVariants>["tone"]>;

const TONE_ICON: Record<BannerTone, React.ComponentType<{ "aria-hidden"?: boolean }> | null> = {
  neutral: null,
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleAlertIcon,
};

const BannerContext = React.createContext<{ dismiss: () => void } | null>(null);

export interface BannerProps
  extends Omit<React.ComponentProps<"div">, "children">,
    VariantProps<typeof bannerVariants> {
  children?: React.ReactNode;
  /** A leading icon; `false` hides the tone's default one. */
  icon?: React.ReactNode | false;
  /** Stick to the top of the scrolling container. */
  sticky?: boolean;
  /** Add a close button at the end. */
  dismissible?: boolean;
  /** Label of the close button. */
  dismissLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  asChild?: boolean;
}

function Banner({
  className,
  tone,
  variant,
  icon,
  sticky = false,
  dismissible = false,
  dismissLabel = "Dismiss",
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  effect,
  asChild = false,
  role,
  children,
  ...props
}: BannerProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const dismiss = React.useCallback(() => {
    if (openProp === undefined) setUncontrolled(false);
    onOpenChange?.(false);
  }, [openProp, onOpenChange]);

  const DefaultIcon = TONE_ICON[tone ?? "neutral"];
  const leading = icon === false ? null : (icon ?? (DefaultIcon ? <DefaultIcon aria-hidden /> : null));
  const Comp = asChild ? Slot : "div";
  const urgent = tone === "warning" || tone === "danger";

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="banner"
          data-slot="banner-presence"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={m.transition.base}
          className={cn("w-full overflow-hidden", sticky && "sticky top-0 z-40")}
        >
          <BannerContext.Provider value={{ dismiss }}>
            <Comp
              data-slot="banner"
              data-tone={tone ?? "neutral"}
              data-variant={variant ?? "soft"}
              data-fx-surface=""
              role={role ?? (urgent ? "alert" : "status")}
              {...effectProps(effect)}
              className={cn(bannerVariants({ tone, variant }), effectClass(effect), className)}
              {...props}
            >
              {leading}
              {children}
              {dismissible ? <BannerClose label={dismissLabel} /> : null}
            </Comp>
          </BannerContext.Provider>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** The text column: a title and a description, side by side when there is room. */
function BannerContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="banner-content"
      className={cn("flex min-w-0 flex-1 flex-col gap-x-2 gap-y-0.5 sm:flex-row sm:items-baseline", className)}
      {...props}
    />
  );
}

function BannerTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="banner-title" className={cn("font-medium sm:max-w-1/2 sm:shrink-0", className)} {...props} />;
}

function BannerDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="banner-description"
      className={cn(
        "min-w-0 opacity-80 [[data-variant=outline]_&]:text-muted-foreground [[data-variant=outline]_&]:opacity-100 [[data-variant=soft]_&]:text-muted-foreground [[data-variant=soft]_&]:opacity-100 [[data-variant=subtle]_&]:text-muted-foreground [[data-variant=subtle]_&]:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

function BannerActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="banner-actions" className={cn("flex shrink-0 items-center gap-2", className)} {...props} />;
}

/** Closes the banner; placed for you by `dismissible`, or put it where you want. */
function BannerClose({
  className,
  label = "Dismiss",
  onClick,
  children,
  ...props
}: React.ComponentProps<"button"> & { label?: string }) {
  const ctx = React.useContext(BannerContext);
  return (
    <button
      type="button"
      data-slot="banner-close"
      aria-label={label}
      title={label}
      className={cn(
        "-my-1 -mr-1.5 inline-flex size-7 shrink-0 items-center justify-center rounded-(--button-radius) opacity-70 outline-none transition-opacity hover:bg-current/10 hover:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx?.dismiss();
      }}
      {...props}
    >
      {children ?? <XIcon aria-hidden />}
    </button>
  );
}

export { Banner, BannerActions, BannerClose, BannerContent, BannerDescription, BannerTitle, bannerVariants };
