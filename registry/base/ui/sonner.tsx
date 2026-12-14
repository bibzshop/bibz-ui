"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
/**
 * Toaster — the host of toast notifications (Sonner); call `toast()` from "sonner".
 * Props: Sonner's Toaster props (`theme`, `position`, `richColors`…).
 */
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "@/registry/core/lib/icons";

const TYPE_ICON_TONES =
  "[&_[data-type=success]_[data-icon]]:text-success [&_[data-type=error]_[data-icon]]:text-destructive [&_[data-type=warning]_[data-icon]]:text-warning [&_[data-type=info]_[data-icon]]:text-info";

const Toaster = ({ theme = "system", toastOptions, ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      className={`toaster group ${TYPE_ICON_TONES}`}
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast: "surface-floating",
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
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--width": "min(356px, calc(100vw - 2rem))",
          "--border-radius": "var(--overlay-radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
