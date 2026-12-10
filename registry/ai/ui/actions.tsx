/**
 * Actions — the row of small buttons under a message (copy, retry, like…), shown on
 * hover or focus of the message. Parts: `Actions`, `Action` (`label`), `CopyAction`
 * (`text`, `label`, `copiedLabel`, `showLabel`).
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */

import { type ComponentProps, useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** A message's actions: shown on hover or focus of the message (`group/message`), always on touch screens. */
export function Actions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="actions"
      className={cn(
        "flex flex-wrap items-center gap-0.5 opacity-0 transition-opacity duration-fast ease-standard group-hover/message:opacity-100 group-focus-within/message:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

export function Action({
  className,
  label,
  effect = "inherit",
  children,
  ...props
}: Omit<ComponentProps<"button">, "children"> & { label: string; effect?: EffectProp; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      data-slot="action"
      aria-label={label}
      title={label}
      {...effectProps(effect)}
      className={cn(
        "inline-flex h-6 min-w-6 items-center justify-center gap-1.5 rounded-sm px-1 text-[11px] text-muted-foreground outline-none pointer-coarse:h-11 pointer-coarse:min-w-11",
        "transition-colors duration-fast ease-standard hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Copy: the clipboard may refuse, in which case "copied" is not shown. */
export function CopyAction(props: {
  text: string;
  label?: string;
  copiedLabel?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback(() => {
    navigator.clipboard
      ?.writeText(props.text)
      .then(() => {
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), COPIED_MS);
      })
      .catch(() => {});
  }, [props.text]);
  const shown = copied ? (props.copiedLabel ?? "Copied") : (props.label ?? "Copy");
  return (
    <Action label={shown} onClick={copy} className={props.className} data-copied={copied ? "" : undefined}>
      {copied ? (
        <Check aria-hidden className="size-3 animate-in zoom-in-50 text-success duration-fast" />
      ) : (
        <Copy aria-hidden className="size-3" />
      )}
      {props.showLabel === true && <span>{shown}</span>}
    </Action>
  );
}

const COPIED_MS = 1500;
