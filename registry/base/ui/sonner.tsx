"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
/**
 * Toaster — the host of toast notifications (Sonner); call `toast()` from "sonner".
 * Toasts stack, spread on hover or focus, and leave with a swipe.
 * Props: Sonner's Toaster props (`theme`, `position`, `richColors`, `closeButton`, `visibleToasts`…).
 */
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

const TYPE_ICON_TONES =
  "[&_[data-type=success]_[data-icon]]:text-success [&_[data-type=error]_[data-icon]]:text-destructive [&_[data-type=warning]_[data-icon]]:text-warning [&_[data-type=info]_[data-icon]]:text-info [&_[data-icon]]:mx-0!";

const TONES = { success: "success", info: "info", warning: "warning", error: "destructive" } as const;

/** `richColors` in the theme's own status colours, whatever the OS theme says. */
const RICH_COLORS = Object.fromEntries(
  Object.entries(TONES).flatMap(([type, token]) => [
    [`--${type}-bg`, `color-mix(in oklab, var(--popover) 90%, var(--${token}))`],
    [`--${type}-border`, `color-mix(in oklab, var(--popover) 70%, var(--${token}))`],
    [`--${type}-text`, "var(--popover-foreground)"],
  ]),
);

const Toaster = ({ theme = "system", toastOptions, style, className, ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      className={cn("toaster group font-sans!", TYPE_ICON_TONES, className)}
      gap={10}
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast:
            "surface-floating gap-2.5! px-3.5! py-3! text-sm! shadow-floating! duration-slow! ease-enter! focus-visible:ring-[3px]! focus-visible:ring-ring/50!",
          actionButton:
            "h-7! rounded-(--button-radius)! bg-primary! px-2.5! text-xs! text-primary-foreground! hover:opacity-90 focus-visible:ring-[3px]! focus-visible:ring-ring/50!",
          cancelButton:
            "h-7! rounded-(--button-radius)! bg-secondary! px-2.5! text-xs! text-secondary-foreground! focus-visible:ring-[3px]! focus-visible:ring-ring/50!",
          closeButton: "border-line! bg-popover! text-muted-foreground! hover:text-foreground!",
          // Sonner tints the description from the OS theme; the surface follows ours.
          description: "text-muted-foreground!",
          ...toastOptions?.classNames,
        },
      }}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin text-muted-foreground motion-reduced:animate-none" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--width": "min(356px, calc(100vw - 2rem))",
          "--border-radius": "var(--overlay-radius)",
          ...RICH_COLORS,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
