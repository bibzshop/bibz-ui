"use client";

/**
 * CopyButton — an icon button that copies a value and confirms with a check.
 * Props: `value` (a string, or a function read at click time), `label` / `copiedLabel`,
 * `tooltip` (show the label in a tooltip), `timeout` (ms the check stays), `onCopy`, `onError`,
 * and IconButton's `variant` and `size`.
 * Also exports `useCopy({ timeout, onCopy, onError })` → `{ copied, copy(text) }` for custom triggers.
 */
import * as React from "react";

import { IconButton, type IconButtonProps } from "@/registry/base/ui/icon-button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { CheckIcon, CopyIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface UseCopyOptions {
  /** How long `copied` stays true, in ms. */
  timeout?: number;
  onCopy?: (text: string) => void;
  onError?: (error: Error) => void;
}

/** Writes text to the clipboard and keeps `copied` true for `timeout` ms. */
function useCopy({ timeout = 2000, onCopy, onError }: UseCopyOptions = {}) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<number | undefined>(undefined);

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = React.useCallback(
    async (text: string) => {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        onError?.(new Error("Clipboard API not available"));
        return false;
      }
      try {
        await navigator.clipboard.writeText(text);
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
        return false;
      }
      setCopied(true);
      onCopy?.(text);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), timeout);
      return true;
    },
    [timeout, onCopy, onError],
  );

  return { copied, copy };
}

export interface CopyButtonProps extends Omit<IconButtonProps, "label" | "value" | "onCopy" | "onError"> {
  /** What to copy; a function is read when the button is pressed. */
  value: string | (() => string);
  /** Accessible name and tooltip before copying. */
  label?: string;
  /** Announced and shown once copied. */
  copiedLabel?: string;
  /** Show the label in a tooltip instead of the native title. */
  tooltip?: boolean;
  timeout?: number;
  onCopy?: (text: string) => void;
  onError?: (error: Error) => void;
}

function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  tooltip = false,
  timeout,
  onCopy,
  onError,
  onClick,
  className,
  children,
  ...props
}: CopyButtonProps) {
  const { copied, copy } = useCopy({ timeout, onCopy, onError });
  // A click closes a Radix tooltip; the confirmation keeps it open until `copied` ends.
  const [hovered, setHovered] = React.useState(false);
  const Icon = copied ? CheckIcon : CopyIcon;
  // The icon pops when it changes, not when the page loads.
  const changed = React.useRef(false);
  if (copied) changed.current = true;

  const button = (
    <IconButton
      data-slot="copy-button"
      data-copied={copied || undefined}
      label={copied ? copiedLabel : label}
      title={tooltip ? undefined : copied ? copiedLabel : label}
      className={cn("data-copied:text-success", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void copy(typeof value === "function" ? value() : value);
      }}
      {...props}
    >
      {children ?? (
        <Icon
          key={copied ? "check" : "copy"}
          className={cn(changed.current && "animate-in duration-fast ease-enter zoom-in-75 fade-in-0")}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? copiedLabel : ""}
      </span>
    </IconButton>
  );

  if (!tooltip) return button;
  return (
    <TooltipProvider>
      <Tooltip open={hovered || copied} onOpenChange={setHovered}>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>{copied ? copiedLabel : label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export { CopyButton, useCopy };
