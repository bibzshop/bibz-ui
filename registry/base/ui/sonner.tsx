"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
/**
 * Toaster — the host of toast notifications (Sonner); call `toast()` from "sonner".
 * Toasts stack, spread on hover or focus, and leave with a swipe. They come from the edge at the style's
 * own pop (`--nerve-pop`, `--nerve-ease-pop`): crisp in one style, a small bounce in another.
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
      gap={12}
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast:
            // The way in is longer than a menu's, so the style's pop gets half as much again. Out is quick.
            "surface-floating items-start! gap-2.5! px-3.5! py-3! text-sm! shadow-floating! duration-[min(450ms,calc(var(--nerve-pop)*1.6))]! ease-(--nerve-ease-pop)! data-[removed=true]:duration-[calc(var(--nerve-pop-out)*1.5)]! data-[removed=true]:ease-exit! data-[mounted=false]:[transform:translateY(calc(var(--lift)*-110%))_scale(var(--nerve-pop-scale))]! data-[swiping=true]:transition-none! focus-visible:ring-[3px]! focus-visible:ring-ring/50! motion-reduced:transition-none!",
          // On the first line of the text, whether or not a description follows.
          icon: "mt-0.5!",
          title: "leading-5! font-medium!",
          actionButton:
            "press h-7! self-center! rounded-(--button-radius)! border! border-(--button-line)! bg-primary! px-2.5! text-xs! [font-weight:var(--button-weight)]! tracking-(--button-tracking)! [text-transform:var(--button-case)]! text-primary-foreground! shadow-(--button-shadow)! hover:bg-primary/90! focus-visible:ring-[3px]! focus-visible:ring-ring/50!",
          cancelButton:
            "press h-7! self-center! rounded-(--button-radius)! border! border-(--button-line)! bg-secondary! px-2.5! text-xs! [font-weight:var(--button-weight)]! tracking-(--button-tracking)! [text-transform:var(--button-case)]! text-secondary-foreground! hover:bg-secondary/80! focus-visible:ring-[3px]! focus-visible:ring-ring/50!",
          closeButton:
            "border-line! bg-popover! text-muted-foreground! after:absolute after:-inset-2 hover:text-foreground! focus-visible:ring-[3px]! focus-visible:ring-ring/50!",
          // Sonner tints the description from the OS theme; the surface follows ours.
          description: "leading-5! text-pretty text-muted-foreground!",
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
